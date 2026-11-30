from typing import Optional
from pydantic import BaseModel

class GateStatus(BaseModel):
    state: str  # OPEN, LOCKED, PENDING_APPROVAL
    reason: Optional[str] = None
    opened_at: Optional[float] = None
    remaining_seconds: int = 0
    auto_relock_in: int = 0
    last_trigger_by: Optional[str] = None

class GateActionRequest(BaseModel):
    action: str  # OPEN, LOCK
    reason: Optional[str] = "Manual operator action"
