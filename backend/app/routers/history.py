import csv
import io
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database import get_db
from app.models.access_log import AccessLog
from app.schemas.log import PaginatedAccessLogs, AccessLogOut
from app.core.auth import get_current_admin

router = APIRouter(prefix="/api/history", tags=["history"])

@router.get("", response_model=PaginatedAccessLogs)
def get_access_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: Optional[str] = None,
    event_type: Optional[str] = None,
    outcome: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    db: Session = Depends(get_db),
    admin = Depends(get_current_admin)
):
    query = db.query(AccessLog)

    if search:
        s = f"%{search.strip()}%"
        query = query.filter(or_(
            AccessLog.person_name.ilike(s),
            AccessLog.details.ilike(s),
            AccessLog.admin_user.ilike(s)
        ))

    if event_type:
        query = query.filter(AccessLog.event_type == event_type.strip())

    if outcome:
        query = query.filter(AccessLog.outcome == outcome.strip())

    if start_date:
        try:
            dt_start = datetime.fromisoformat(start_date)
            query = query.filter(AccessLog.timestamp >= dt_start)
        except Exception:
            pass

    if end_date:
        try:
            dt_end = datetime.fromisoformat(end_date)
            query = query.filter(AccessLog.timestamp <= dt_end)
        except Exception:
            pass

    total = query.count()
    items = query.order_by(AccessLog.timestamp.desc()).offset((page - 1) * page_size).limit(page_size).all()
    total_pages = max(1, (total + page_size - 1) // page_size)

    return PaginatedAccessLogs(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages
    )

@router.get("/export-csv")
def export_history_csv(
    search: Optional[str] = None,
    event_type: Optional[str] = None,
    outcome: Optional[str] = None,
    db: Session = Depends(get_db),
    admin = Depends(get_current_admin)
):
    query = db.query(AccessLog)

    if search:
        s = f"%{search.strip()}%"
        query = query.filter(or_(
            AccessLog.person_name.ilike(s),
            AccessLog.details.ilike(s),
            AccessLog.admin_user.ilike(s)
        ))
    if event_type:
        query = query.filter(AccessLog.event_type == event_type.strip())
    if outcome:
        query = query.filter(AccessLog.outcome == outcome.strip())

    logs = query.order_by(AccessLog.timestamp.desc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    # Header
    writer.writerow([
        "Log ID",
        "Timestamp (UTC)",
        "Event Type",
        "Subject Identity",
        "Decision Outcome",
        "Similarity Score",
        "Liveness Passed",
        "Liveness Score",
        "Gate Action",
        "Admin Operator",
        "Details",
        "Photo URL"
    ])

    for row in logs:
        writer.writerow([
            row.id,
            row.timestamp.isoformat() if row.timestamp else "",
            row.event_type,
            row.person_name,
            row.outcome,
            f"{row.similarity_score:.4f}" if row.similarity_score is not None else "N/A",
            "YES" if row.liveness_passed is True else ("NO" if row.liveness_passed is False else "N/A"),
            f"{row.liveness_score:.2f}" if row.liveness_score is not None else "N/A",
            row.gate_action,
            row.admin_user or "System",
            row.details or "",
            row.photo_path or ""
        ])

    csv_data = output.getvalue()
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename=sentrihome_access_logs_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}.csv"
        }
    )
