from typing import Optional
from pydantic import BaseModel, Field

class SystemSettingsOut(BaseModel):
    similarity_threshold: float = Field(..., description="Cosine similarity threshold for recognition (0.0 to 1.0, recommended 0.363 to 0.45)")
    gate_duration_sec: int = Field(..., description="Gate auto-relock duration in seconds")
    visitor_expiration_sec: int = Field(..., description="Pending visitor approval timeout in seconds")
    cooldown_seconds: int = Field(..., description="Duplicate face event debounce cooldown in seconds")
    camera_device_index: int = Field(..., description="Camera device index (0 = default)")
    liveness_enabled: bool = Field(..., description="Whether anti-spoofing/liveness verification is required")
    browser_notifications_enabled: bool = True
    telegram_notifications_enabled: bool = False
    telegram_bot_token: Optional[str] = ""
    telegram_chat_id: Optional[str] = ""
    data_retention_days: int = 30

class SystemSettingsUpdate(BaseModel):
    similarity_threshold: Optional[float] = Field(None, ge=0.1, le=0.9)
    gate_duration_sec: Optional[int] = Field(None, ge=1, le=60)
    visitor_expiration_sec: Optional[int] = Field(None, ge=10, le=600)
    cooldown_seconds: Optional[int] = Field(None, ge=1, le=120)
    camera_device_index: Optional[int] = Field(None, ge=0)
    liveness_enabled: Optional[bool] = None
    browser_notifications_enabled: Optional[bool] = None
    telegram_notifications_enabled: Optional[bool] = None
    telegram_bot_token: Optional[str] = None
    telegram_chat_id: Optional[str] = None
    data_retention_days: Optional[int] = Field(None, ge=1, le=365)
