from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field

class FaceSampleOut(BaseModel):
    id: int
    image_path: str
    quality_score: float
    created_at: datetime

    class Config:
        from_attributes = True

class PersonCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    role_notes: Optional[str] = "Resident"
    is_authorized: bool = True
    consent_given: bool = Field(..., description="Consent must be explicitly given for biometric enrollment")
    images_base64: List[str] = Field(..., min_length=1, description="List of base64 encoded face images for enrollment")

class PersonUpdate(BaseModel):
    name: Optional[str] = None
    role_notes: Optional[str] = None
    is_authorized: Optional[bool] = None

class PersonOut(BaseModel):
    id: int
    name: str
    role_notes: Optional[str]
    is_authorized: bool
    consent_given: bool
    created_at: datetime
    updated_at: datetime
    samples_count: int = 0
    thumbnail_path: Optional[str] = None

    class Config:
        from_attributes = True
