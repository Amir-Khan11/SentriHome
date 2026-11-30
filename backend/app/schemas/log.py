from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel

class AccessLogOut(BaseModel):
    id: int
    timestamp: datetime
    event_type: str
    person_id: Optional[int] = None
    person_name: str
    outcome: str
    similarity_score: Optional[float] = None
    liveness_passed: Optional[bool] = None
    liveness_score: Optional[float] = None
    gate_action: str
    photo_path: Optional[str] = None
    admin_user: Optional[str] = None
    details: Optional[str] = None

    class Config:
        from_attributes = True

class PaginatedAccessLogs(BaseModel):
    items: List[AccessLogOut]
    total: int
    page: int
    page_size: int
    total_pages: int
