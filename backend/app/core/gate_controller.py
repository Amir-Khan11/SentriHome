import asyncio
import time
import logging
from typing import Optional
from app.config import settings
from app.core.notifications import notifier

logger = logging.getLogger("sentrihome.gate")

class GateState:
    LOCKED = "LOCKED"
    OPEN = "OPEN"
    PENDING_APPROVAL = "PENDING_APPROVAL"

class GateController:
    def __init__(self):
        self._state: str = GateState.LOCKED
        self._opened_at: Optional[float] = None
        self._duration: int = settings.DEFAULT_GATE_DURATION_SEC
        self._reason: str = "System startup"
        self._triggered_by: Optional[str] = None
        self._relock_task: Optional[asyncio.Task] = None

    @property
    def state(self) -> str:
        return self._state

    @property
    def duration(self) -> int:
        return self._duration

    def set_duration(self, seconds: int):
        self._duration = max(1, min(60, seconds))

    def get_status(self) -> dict:
        remaining = 0
        if self._state == GateState.OPEN and self._opened_at:
            elapsed = time.time() - self._opened_at
            remaining = max(0, int(self._duration - elapsed))

        return {
            "state": self._state,
            "reason": self._reason,
            "opened_at": self._opened_at,
            "remaining_seconds": remaining,
            "auto_relock_in": remaining,
            "last_trigger_by": self._triggered_by
        }

    async def open_gate(self, triggered_by: str, reason: str = "Authorized face access", duration: Optional[int] = None):
        """Opens the gate and schedules automatic relock."""
        dur = duration if duration is not None else self._duration
        if self._relock_task and not self._relock_task.done():
            self._relock_task.cancel()

        self._state = GateState.OPEN
        self._opened_at = time.time()
        self._duration = dur
        self._reason = reason
        self._triggered_by = triggered_by

        logger.info(f"[GATE] Opened by {triggered_by} ({reason}) for {dur}s")
        await self._broadcast_status()

        # Start auto-relock timer
        self._relock_task = asyncio.create_task(self._auto_relock_worker(dur))

    async def lock_gate(self, triggered_by: str = "System", reason: str = "Manual lock / Auto-relock"):
        """Locks the virtual gate."""
        if self._relock_task and not self._relock_task.done():
            self._relock_task.cancel()

        self._state = GateState.LOCKED
        self._opened_at = None
        self._reason = reason
        self._triggered_by = triggered_by

        logger.info(f"[GATE] Locked by {triggered_by} ({reason})")
        await self._broadcast_status()

    async def set_pending_approval(self, visitor_id: int):
        """Sets gate status to PENDING APPROVAL while unknown visitor awaits decision."""
        # Only switch to pending if not currently open
        if self._state != GateState.OPEN:
            self._state = GateState.PENDING_APPROVAL
            self._reason = f"Unknown visitor #{visitor_id} awaiting approval"
            self._triggered_by = f"Visitor #{visitor_id}"
            await self._broadcast_status()

    async def clear_pending_if_matches(self, visitor_id: int):
        if self._state == GateState.PENDING_APPROVAL and f"#{visitor_id}" in (self._reason or ""):
            self._state = GateState.LOCKED
            self._reason = f"Visitor #{visitor_id} handled/expired"
            await self._broadcast_status()

    async def _auto_relock_worker(self, duration: int):
        try:
            await asyncio.sleep(duration)
            await self.lock_gate(triggered_by="AutoRelock", reason=f"Timer expired after {duration}s")
        except asyncio.CancelledError:
            pass

    async def _broadcast_status(self):
        await notifier.broadcast("GATE_STATUS", self.get_status())

gate_controller = GateController()
