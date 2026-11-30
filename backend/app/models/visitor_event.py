from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, DateTime, Text
from app.database import Base

class VisitorEvent(Base):
    __tablename__ = "visitor_events"

    id = Column(Integer, primary_key=True, index=True)
    photo_path = Column(String(255), nullable=False)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True, nullable=False)
    status = Column(String(20), default="PENDING", index=True, nullable=False)  # PENDING, APPROVED, REJECTED, EXPIRED
    similarity_score = Column(Float, nullable=True)
    handled_by = Column(String(50), nullable=True)  # Admin username
    handled_at = Column(DateTime, nullable=True)
    expires_at = Column(DateTime, nullable=False)
    notes = Column(Text, nullable=True)
