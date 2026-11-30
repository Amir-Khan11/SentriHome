from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from app.database import Base

class AccessLog(Base):
    __tablename__ = "access_logs"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True, nullable=False)
    event_type = Column(String(50), index=True, nullable=False)
    # Types: RECOGNITION, MANUAL_GATE, VISITOR_APPROVAL, VISITOR_REJECTION, SUSPICIOUS_ATTEMPT
    
    person_id = Column(Integer, ForeignKey("persons.id", ondelete="SET NULL"), nullable=True)
    person_name = Column(String(100), nullable=False)
    
    outcome = Column(String(50), index=True, nullable=False)
    # Outcomes: AUTHORIZED, UNAUTHORIZED, UNKNOWN, DENIED, MANUAL_OPEN, MANUAL_LOCK
    
    similarity_score = Column(Float, nullable=True)  # Cosine similarity (raw score, not percentage)
    liveness_passed = Column(Boolean, nullable=True)
    liveness_score = Column(Float, nullable=True)
    
    gate_action = Column(String(30), nullable=False)
    # GATE_OPEN, GATE_LOCKED, GATE_PENDING
    
    photo_path = Column(String(255), nullable=True)
    admin_user = Column(String(50), nullable=True)
    details = Column(Text, nullable=True)
