import time
from typing import Dict, Tuple

class CooldownManager:
    def __init__(self, default_cooldown: float = 15.0):
        self.default_cooldown = default_cooldown
        # Key: (category, identifier) -> last_event_time
        self._last_event: Dict[Tuple[str, str], float] = {}
        # Key: identifier -> list of timestamps within 60 seconds
        self._suspicious_history: Dict[str, list] = {}

    def is_in_cooldown(self, category: str, identifier: str, cooldown_seconds: float = None) -> bool:
        cd = cooldown_seconds if cooldown_seconds is not None else self.default_cooldown
        now = time.time()
        key = (category, str(identifier))
        last_time = self._last_event.get(key)
        
        if last_time and (now - last_time) < cd:
            return True
        return False

    def mark_event(self, category: str, identifier: str):
        now = time.time()
        key = (category, str(identifier))
        self._last_event[key] = now

    def check_and_mark(self, category: str, identifier: str, cooldown_seconds: float = None) -> bool:
        """Returns True if the event is permitted (NOT in cooldown), False if suppressed."""
        if self.is_in_cooldown(category, identifier, cooldown_seconds):
            return False
        self.mark_event(category, identifier)
        return True

    def register_suspicious_attempt(self, identifier: str) -> bool:
        """Tracks unauthorized/suspicious attempts. Returns True if threshold exceeded (3+ in 60s)."""
        now = time.time()
        timestamps = self._suspicious_history.get(identifier, [])
        # Prune older than 60s
        timestamps = [t for t in timestamps if now - t < 60.0]
        timestamps.append(now)
        self._suspicious_history[identifier] = timestamps
        return len(timestamps) >= 3

cooldown_manager = CooldownManager()
