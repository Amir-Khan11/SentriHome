import json
import time
from datetime import datetime, timedelta, timezone
from typing import List, Optional
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import numpy as np

from app.database import get_db
from app.models.person import Person
from app.models.face_sample import FaceSample
from app.models.visitor_event import VisitorEvent
from app.models.access_log import AccessLog
from app.models.system_setting import SystemSetting
from app.ml.face_engine import face_engine
from app.ml.liveness import liveness_detector
from app.core.gate_controller import gate_controller
from app.core.cooldown import cooldown_manager
from app.core.notifications import notifier
from app.utils.file_storage import base64_to_cv2, save_visitor_image
from app.config import settings

router = APIRouter(prefix="/api/recognition", tags=["recognition"])

class FrameAnalysisRequest(BaseModel):
    image_base64: str

class FaceDetectionResult(BaseModel):
    bbox: List[int]
    confidence: float
    name: str
    person_id: Optional[int] = None
    is_authorized: bool = False
    similarity_score: float = 0.0
    status: str  # AUTHORIZED, UNAUTHORIZED, UNKNOWN
    is_live: bool = True
    liveness_score: float = 1.0
    liveness_reason: str = "Live"

class FrameAnalysisResponse(BaseModel):
    faces: List[FaceDetectionResult]
    gate_state: str
    processed_count: int

def get_setting_value(db: Session, key: str, default: str) -> str:
    row = db.query(SystemSetting).filter(SystemSetting.key == key).first()
    return row.value if row else default

@router.post("/analyze-frame", response_model=FrameAnalysisResponse)
async def analyze_frame(
    payload: FrameAnalysisRequest,
    db: Session = Depends(get_db)
):
    cv_img = base64_to_cv2(payload.image_base64)
    if cv_img is None:
        raise HTTPException(status_code=400, detail="Invalid image encoding")

    # Load dynamic settings from DB or defaults
    sim_threshold = float(get_setting_value(db, "similarity_threshold", str(settings.DEFAULT_SIMILARITY_THRESHOLD)))
    liveness_enabled = get_setting_value(db, "liveness_enabled", "true").lower() == "true"
    gate_duration = int(get_setting_value(db, "gate_duration_sec", str(settings.DEFAULT_GATE_DURATION_SEC)))
    cooldown_sec = float(get_setting_value(db, "cooldown_seconds", str(settings.COOLDOWN_SECONDS)))
    visitor_timeout = int(get_setting_value(db, "visitor_expiration_sec", str(settings.VISITOR_EXPIRATION_SEC)))
    tg_token = get_setting_value(db, "telegram_bot_token", settings.TELEGRAM_BOT_TOKEN)
    tg_chat = get_setting_value(db, "telegram_chat_id", settings.TELEGRAM_CHAT_ID)

    # Detect faces in frame
    detections = face_engine.detect_faces(cv_img, score_threshold=0.50)
    if not detections:
        return FrameAnalysisResponse(
            faces=[],
            gate_state=gate_controller.state,
            processed_count=0
        )

    # Load enrolled embeddings from database
    samples = db.query(FaceSample).join(Person).all()
    enrolled_db = []
    for s in samples:
        try:
            emb = np.array(json.loads(s.embedding_json), dtype=np.float32)
            enrolled_db.append({
                "person_id": s.person_id,
                "name": s.person.name,
                "is_authorized": s.person.is_authorized,
                "embedding": emb
            })
        except Exception:
            continue

    face_results: List[FaceDetectionResult] = []

    # Evaluate each detected face INDEPENDENTLY
    for i, det in enumerate(detections):
        cropped = det["cropped_face"]
        landmarks = det["landmarks"]
        raw_face = det["raw_face"]
        bbox = det["bbox"]
        det_conf = det["confidence"]

        # 1. Liveness check
        is_live, l_score, l_reason, metrics = liveness_detector.analyze_frame(
            cropped, landmarks, track_id=f"det_{i}"
        )
        if not liveness_enabled:
            is_live = True
            l_score = 1.0
            l_reason = "Liveness check bypassed by settings"

        # 2. Extract embedding and match against enrolled DB
        embedding = face_engine.extract_embedding(cv_img, raw_face)
        if embedding is not None:
            match_res = face_engine.match_face(embedding, enrolled_db, sim_threshold)
        else:
            match_res = {
                "person_id": None,
                "name": "Unknown Visitor",
                "is_authorized": False,
                "similarity_score": 0.0,
                "is_recognized": False,
                "status": "UNKNOWN"
            }

        person_id = match_res["person_id"]
        person_name = match_res["name"]
        is_auth = match_res["is_authorized"]
        sim_score = match_res["similarity_score"]
        status_outcome = match_res["status"]

        # Rule: Uncertain liveness NEVER authorizes
        if not is_live and status_outcome == "AUTHORIZED":
            status_outcome = "UNAUTHORIZED"
            is_auth = False

        # Build UI result item
        face_results.append(FaceDetectionResult(
            bbox=bbox,
            confidence=det_conf,
            name=person_name,
            person_id=person_id,
            is_authorized=is_auth,
            similarity_score=sim_score,
            status=status_outcome,
            is_live=is_live,
            liveness_score=l_score,
            liveness_reason=l_reason
        ))

        # 3. Access Decision & Cooldown Management
        # Cooldown prevents spamming events when a face is continuously in frame
        cooldown_key = f"person_{person_id}" if person_id else f"unknown_slot_{i}"
        allow_event = cooldown_manager.check_and_mark("recognition", cooldown_key, cooldown_sec)

        if allow_event:
            now_utc = datetime.now(timezone.utc)
            photo_url = save_visitor_image(cv_img)

            if status_outcome == "AUTHORIZED" and is_live:
                # Open gate for configured duration
                await gate_controller.open_gate(
                    triggered_by=person_name,
                    reason=f"Authorized face recognition (Score: {sim_score:.3f})",
                    duration=gate_duration
                )
                
                # Log Access
                log_entry = AccessLog(
                    timestamp=now_utc,
                    event_type="RECOGNITION",
                    person_id=person_id,
                    person_name=person_name,
                    outcome="AUTHORIZED",
                    similarity_score=sim_score,
                    liveness_passed=True,
                    liveness_score=l_score,
                    gate_action="GATE_OPEN",
                    photo_path=photo_url,
                    details=f"Authorized resident verified. Cosine similarity: {sim_score:.4f}"
                )
                db.add(log_entry)
                db.commit()

                await notifier.send_alert(
                    event_type="ACCESS_GRANTED",
                    title="Access Granted",
                    message=f"Welcome {person_name}! Gate unlocked for {gate_duration}s.",
                    severity="success",
                    data={"person_name": person_name, "score": sim_score},
                    telegram_token=tg_token,
                    telegram_chat_id=tg_chat
                )

            elif status_outcome == "UNAUTHORIZED":
                # Stays LOCKED
                log_entry = AccessLog(
                    timestamp=now_utc,
                    event_type="RECOGNITION",
                    person_id=person_id,
                    person_name=person_name,
                    outcome="UNAUTHORIZED",
                    similarity_score=sim_score,
                    liveness_passed=is_live,
                    liveness_score=l_score,
                    gate_action="GATE_LOCKED",
                    photo_path=photo_url,
                    details=f"Access denied for registered person. Reason: {'Permission disabled' if is_live else 'Liveness failed ('+l_reason+')'}"
                )
                db.add(log_entry)
                db.commit()

                # Check for repeated suspicious attempts
                is_repeated = cooldown_manager.register_suspicious_attempt(cooldown_key)
                if is_repeated:
                    suspicious_log = AccessLog(
                        timestamp=now_utc,
                        event_type="SUSPICIOUS_ATTEMPT",
                        person_id=person_id,
                        person_name=person_name,
                        outcome="DENIED",
                        similarity_score=sim_score,
                        liveness_passed=is_live,
                        gate_action="GATE_LOCKED",
                        photo_path=photo_url,
                        details="Repeated unauthorized access attempts detected within 60 seconds!"
                    )
                    db.add(suspicious_log)
                    db.commit()
                    await notifier.send_alert(
                        event_type="SUSPICIOUS_ATTEMPT",
                        title="Security Alert: Repeated Attempts",
                        message=f"Repeated unauthorized attempts detected for {person_name}!",
                        severity="danger",
                        telegram_token=tg_token,
                        telegram_chat_id=tg_chat
                    )
                else:
                    await notifier.send_alert(
                        event_type="ACCESS_DENIED",
                        title="Access Denied",
                        message=f"Access prohibited for {person_name} ({'Access disabled' if is_live else 'Liveness check failed'}).",
                        severity="warning",
                        telegram_token=tg_token,
                        telegram_chat_id=tg_chat
                    )

            elif status_outcome == "UNKNOWN":
                # Create Pending Visitor Event
                expires_at = now_utc + timedelta(seconds=visitor_timeout)
                visitor_ev = VisitorEvent(
                    photo_path=photo_url,
                    timestamp=now_utc,
                    status="PENDING",
                    similarity_score=sim_score,
                    expires_at=expires_at,
                    notes=f"Unknown visitor detected at camera. Liveness: {l_reason}"
                )
                db.add(visitor_ev)
                db.commit()
                db.refresh(visitor_ev)

                # Set gate status to PENDING_APPROVAL
                await gate_controller.set_pending_approval(visitor_ev.id)

                # Log Access
                log_entry = AccessLog(
                    timestamp=now_utc,
                    event_type="UNKNOWN_VISITOR",
                    person_id=None,
                    person_name="Unknown Visitor",
                    outcome="UNKNOWN",
                    similarity_score=sim_score,
                    liveness_passed=is_live,
                    liveness_score=l_score,
                    gate_action="GATE_PENDING",
                    photo_path=photo_url,
                    details=f"Unknown visitor captured. Pending request #{visitor_ev.id} created."
                )
                db.add(log_entry)
                db.commit()

                await notifier.send_alert(
                    event_type="VISITOR_PENDING",
                    title="Unknown Visitor Detected",
                    message="An unknown visitor is waiting at the virtual gate. Pending approval.",
                    severity="warning",
                    data={"visitor_id": visitor_ev.id, "photo_url": photo_url},
                    telegram_token=tg_token,
                    telegram_chat_id=tg_chat
                )

    return FrameAnalysisResponse(
        faces=face_results,
        gate_state=gate_controller.state,
        processed_count=len(face_results)
    )

@router.post("/sample-check")
def check_enrollment_sample(payload: FrameAnalysisRequest):
    """Utility endpoint to test a webcam frame before submitting enrollment."""
    cv_img = base64_to_cv2(payload.image_base64)
    if cv_img is None:
        return {"has_face": False, "message": "Invalid image"}

    detections = face_engine.detect_faces(cv_img, score_threshold=0.50)
    if not detections:
        return {"has_face": False, "message": "No face detected in frame"}
    if len(detections) > 1:
        return {"has_face": False, "message": "Multiple faces detected. Only 1 person should be enrolled at a time."}

    det = detections[0]
    return {
        "has_face": True,
        "bbox": det["bbox"],
        "confidence": det["confidence"],
        "message": "Clear face detected"
    }
