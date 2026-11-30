from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.system_setting import SystemSetting
from app.schemas.settings import SystemSettingsOut, SystemSettingsUpdate
from app.core.auth import get_current_admin
from app.core.gate_controller import gate_controller
from app.config import settings

router = APIRouter(prefix="/api/settings", tags=["settings"])

DEFAULTS = {
    "similarity_threshold": str(settings.DEFAULT_SIMILARITY_THRESHOLD),
    "gate_duration_sec": str(settings.DEFAULT_GATE_DURATION_SEC),
    "visitor_expiration_sec": str(settings.VISITOR_EXPIRATION_SEC),
    "cooldown_seconds": str(settings.COOLDOWN_SECONDS),
    "camera_device_index": "0",
    "liveness_enabled": "true",
    "browser_notifications_enabled": "true",
    "telegram_notifications_enabled": "false",
    "telegram_bot_token": settings.TELEGRAM_BOT_TOKEN,
    "telegram_chat_id": settings.TELEGRAM_CHAT_ID,
    "data_retention_days": str(settings.LOG_RETENTION_DAYS)
}

def get_or_create_setting(db: Session, key: str, default: str) -> str:
    row = db.query(SystemSetting).filter(SystemSetting.key == key).first()
    if not row:
        row = SystemSetting(key=key, value=default)
        db.add(row)
        db.commit()
        db.refresh(row)
    return row.value

def set_setting(db: Session, key: str, value: str):
    row = db.query(SystemSetting).filter(SystemSetting.key == key).first()
    if not row:
        row = SystemSetting(key=key, value=value)
        db.add(row)
    else:
        row.value = value
        row.updated_at = datetime.now(timezone.utc)
    db.commit()

@router.get("", response_model=SystemSettingsOut)
def get_settings(
    db: Session = Depends(get_db),
    admin = Depends(get_current_admin)
):
    sim_th = float(get_or_create_setting(db, "similarity_threshold", DEFAULTS["similarity_threshold"]))
    gate_dur = int(get_or_create_setting(db, "gate_duration_sec", DEFAULTS["gate_duration_sec"]))
    vis_exp = int(get_or_create_setting(db, "visitor_expiration_sec", DEFAULTS["visitor_expiration_sec"]))
    cd_sec = int(get_or_create_setting(db, "cooldown_seconds", DEFAULTS["cooldown_seconds"]))
    cam_idx = int(get_or_create_setting(db, "camera_device_index", DEFAULTS["camera_device_index"]))
    live_en = get_or_create_setting(db, "liveness_enabled", DEFAULTS["liveness_enabled"]).lower() == "true"
    b_notif = get_or_create_setting(db, "browser_notifications_enabled", DEFAULTS["browser_notifications_enabled"]).lower() == "true"
    tg_en = get_or_create_setting(db, "telegram_notifications_enabled", DEFAULTS["telegram_notifications_enabled"]).lower() == "true"
    tg_tok = get_or_create_setting(db, "telegram_bot_token", DEFAULTS["telegram_bot_token"])
    tg_chat = get_or_create_setting(db, "telegram_chat_id", DEFAULTS["telegram_chat_id"])
    ret_days = int(get_or_create_setting(db, "data_retention_days", DEFAULTS["data_retention_days"]))

    return SystemSettingsOut(
        similarity_threshold=sim_th,
        gate_duration_sec=gate_dur,
        visitor_expiration_sec=vis_exp,
        cooldown_seconds=cd_sec,
        camera_device_index=cam_idx,
        liveness_enabled=live_en,
        browser_notifications_enabled=b_notif,
        telegram_notifications_enabled=tg_en,
        telegram_bot_token=tg_tok,
        telegram_chat_id=tg_chat,
        data_retention_days=ret_days
    )

@router.put("", response_model=SystemSettingsOut)
def update_settings(
    payload: SystemSettingsUpdate,
    db: Session = Depends(get_db),
    admin = Depends(get_current_admin)
):
    if payload.similarity_threshold is not None:
        set_setting(db, "similarity_threshold", str(payload.similarity_threshold))
    if payload.gate_duration_sec is not None:
        set_setting(db, "gate_duration_sec", str(payload.gate_duration_sec))
        gate_controller.set_duration(payload.gate_duration_sec)
    if payload.visitor_expiration_sec is not None:
        set_setting(db, "visitor_expiration_sec", str(payload.visitor_expiration_sec))
    if payload.cooldown_seconds is not None:
        set_setting(db, "cooldown_seconds", str(payload.cooldown_seconds))
    if payload.camera_device_index is not None:
        set_setting(db, "camera_device_index", str(payload.camera_device_index))
    if payload.liveness_enabled is not None:
        set_setting(db, "liveness_enabled", "true" if payload.liveness_enabled else "false")
    if payload.browser_notifications_enabled is not None:
        set_setting(db, "browser_notifications_enabled", "true" if payload.browser_notifications_enabled else "false")
    if payload.telegram_notifications_enabled is not None:
        set_setting(db, "telegram_notifications_enabled", "true" if payload.telegram_notifications_enabled else "false")
    if payload.telegram_bot_token is not None:
        set_setting(db, "telegram_bot_token", payload.telegram_bot_token.strip())
    if payload.telegram_chat_id is not None:
        set_setting(db, "telegram_chat_id", payload.telegram_chat_id.strip())
    if payload.data_retention_days is not None:
        set_setting(db, "data_retention_days", str(payload.data_retention_days))

    return get_settings(db, admin)
