from datetime import datetime
from typing import Optional
from pydantic import BaseModel

class VisitorEventOut(BaseModel):
    id: int
    photo_path: str
    timestamp: datetime
    status: str
    similarity_score: Optional[float] = None
    handled_by: Optional[str] = None
    handled_at: Optional[datetime] = None
    expires_at: datetime
    notes: Optional[str] = None

    class Config:
        from_attributes = True

class VisitorActionRequest(BaseModel):
    notes: Optional[str] = None
