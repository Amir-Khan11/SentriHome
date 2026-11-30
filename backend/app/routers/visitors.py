from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.visitor_event import VisitorEvent
from app.models.access_log import AccessLog
from app.schemas.visitor import VisitorEventOut, VisitorActionRequest
from app.core.auth import get_current_admin
from app.core.gate_controller import gate_controller
from app.core.notifications import notifier

router = APIRouter(prefix="/api/visitors", tags=["visitors"])

def expire_stale_visitors(db: Session):
    """Marks any visitor events that have passed expires_at as EXPIRED."""
    now_utc = datetime.now(timezone.utc)
    expired = db.query(VisitorEvent).filter(
        VisitorEvent.status == "PENDING",
        VisitorEvent.expires_at < now_utc
    ).all()
    for ev in expired:
        ev.status = "EXPIRED"
        ev.handled_at = now_utc
        ev.handled_by = "System"
        ev.notes = (ev.notes or "") + " [Auto-expired after timeout]"
    if expired:
        db.commit()

@router.get("/pending", response_model=List[VisitorEventOut])
def get_pending_visitors(
    db: Session = Depends(get_db),
    admin = Depends(get_current_admin)
):
    expire_stale_visitors(db)
    pending = db.query(VisitorEvent).filter(
        VisitorEvent.status == "PENDING"
    ).order_by(VisitorEvent.timestamp.desc()).all()
    return pending

@router.post("/{visitor_id}/approve", response_model=VisitorEventOut)
async def approve_visitor(
    visitor_id: int,
    payload: VisitorActionRequest = None,
    db: Session = Depends(get_db),
    admin = Depends(get_current_admin)
):
    expire_stale_visitors(db)
    ev = db.query(VisitorEvent).filter(VisitorEvent.id == visitor_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Visitor event not found")
    if ev.status != "PENDING":
        raise HTTPException(status_code=400, detail=f"Visitor event is already {ev.status}")

    now_utc = datetime.now(timezone.utc)
    ev.status = "APPROVED"
    ev.handled_by = admin.username
    ev.handled_at = now_utc
    if payload and payload.notes:
        ev.notes = f"{ev.notes or ''} | Admin Note: {payload.notes}".strip()

    # Approve -> Virtual Gate OPENS for one-time admission
    await gate_controller.open_gate(
        triggered_by=f"Admin Approved Visitor #{ev.id}",
        reason=f"Visitor approved by admin {admin.username}"
    )

    # Log in Access History
    log_entry = AccessLog(
        timestamp=now_utc,
        event_type="VISITOR_APPROVAL",
        person_name=f"Visitor #{ev.id}",
        outcome="AUTHORIZED",
        similarity_score=ev.similarity_score,
        gate_action="GATE_OPEN",
        photo_path=ev.photo_path,
        admin_user=admin.username,
        details=f"Admin '{admin.username}' manually granted temporary access for visitor event #{ev.id}."
    )
    db.add(log_entry)
    db.commit()
    db.refresh(ev)

    await notifier.send_alert(
        event_type="VISITOR_APPROVED",
        title="Visitor Approved",
        message=f"Admin '{admin.username}' approved Visitor #{ev.id}. Gate unlocked.",
        severity="success"
    )

    return ev

@router.post("/{visitor_id}/reject", response_model=VisitorEventOut)
async def reject_visitor(
    visitor_id: int,
    payload: VisitorActionRequest = None,
    db: Session = Depends(get_db),
    admin = Depends(get_current_admin)
):
    expire_stale_visitors(db)
    ev = db.query(VisitorEvent).filter(VisitorEvent.id == visitor_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Visitor event not found")
    if ev.status != "PENDING":
        raise HTTPException(status_code=400, detail=f"Visitor event is already {ev.status}")

    now_utc = datetime.now(timezone.utc)
    ev.status = "REJECTED"
    ev.handled_by = admin.username
    ev.handled_at = now_utc
    if payload and payload.notes:
        ev.notes = f"{ev.notes or ''} | Admin Note: {payload.notes}".strip()

    # Reject -> Gate remains LOCKED
    await gate_controller.lock_gate(
        triggered_by=f"Admin ({admin.username})",
        reason=f"Visitor #{ev.id} rejected by operator"
    )

    # Log in Access History
    log_entry = AccessLog(
        timestamp=now_utc,
        event_type="VISITOR_REJECTION",
        person_name=f"Visitor #{ev.id}",
        outcome="DENIED",
        similarity_score=ev.similarity_score,
        gate_action="GATE_LOCKED",
        photo_path=ev.photo_path,
        admin_user=admin.username,
        details=f"Admin '{admin.username}' rejected entry for visitor event #{ev.id}."
    )
    db.add(log_entry)
    db.commit()
    db.refresh(ev)

    await notifier.send_alert(
        event_type="VISITOR_REJECTED",
        title="Visitor Entry Rejected",
        message=f"Admin '{admin.username}' denied entry for Visitor #{ev.id}.",
        severity="warning"
    )

    return ev
