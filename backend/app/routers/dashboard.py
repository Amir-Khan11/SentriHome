from datetime import datetime, time, timezone
from typing import Dict, Any, List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.person import Person
from app.models.visitor_event import VisitorEvent
from app.models.access_log import AccessLog
from app.core.gate_controller import gate_controller
from app.core.auth import get_current_admin
from app.schemas.log import AccessLogOut
from app.schemas.visitor import VisitorEventOut

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])

@router.get("/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    admin = Depends(get_current_admin)
) -> Dict[str, Any]:
    # 1. Total Registered and Authorized Persons
    total_registered = db.query(Person).count()
    total_authorized = db.query(Person).filter(Person.is_authorized == True).count()

    # 2. Today's Activity (UTC start of day)
    now_utc = datetime.now(timezone.utc)
    today_start = datetime.combine(now_utc.date(), time.min).replace(tzinfo=timezone.utc)

    today_logs = db.query(AccessLog).filter(AccessLog.timestamp >= today_start).all()
    today_attempts = len(today_logs)
    today_entries = sum(1 for log in today_logs if log.gate_action == "GATE_OPEN")
    today_denials = sum(1 for log in today_logs if log.outcome in ("UNAUTHORIZED", "DENIED"))
    today_unknown = sum(1 for log in today_logs if log.outcome == "UNKNOWN")

    # 3. Pending Visitor Requests
    pending_visitors = db.query(VisitorEvent).filter(
        VisitorEvent.status == "PENDING",
        VisitorEvent.expires_at >= now_utc
    ).order_by(VisitorEvent.timestamp.desc()).all()

    # 4. Recent Activity (last 10 events)
    recent_logs = db.query(AccessLog).order_by(AccessLog.timestamp.desc()).limit(10).all()

    return {
        "summary": {
            "total_registered": total_registered,
            "total_authorized": total_authorized,
            "total_unauthorized": total_registered - total_authorized,
            "today_attempts": today_attempts,
            "today_entries": today_entries,
            "today_denials": today_denials,
            "today_unknown": today_unknown,
            "pending_visitors_count": len(pending_visitors)
        },
        "gate": gate_controller.get_status(),
        "pending_visitors": [VisitorEventOut.model_validate(v) for v in pending_visitors],
        "recent_activity": [AccessLogOut.model_validate(l) for l in recent_logs]
    }
