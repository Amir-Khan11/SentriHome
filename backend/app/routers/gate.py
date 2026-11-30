from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.access_log import AccessLog
from app.schemas.gate import GateStatus, GateActionRequest
from app.core.gate_controller import gate_controller, GateState
from app.core.auth import get_current_admin
from app.core.notifications import notifier

router = APIRouter(prefix="/api/gate", tags=["gate"])

@router.get("/status", response_model=GateStatus)
def get_gate_status():
    return gate_controller.get_status()

@router.post("/action", response_model=GateStatus)
async def perform_gate_action(
    payload: GateActionRequest,
    db: Session = Depends(get_db),
    admin = Depends(get_current_admin)
):
    action = payload.action.upper()
    now_utc = datetime.now(timezone.utc)

    if action == "OPEN":
        await gate_controller.open_gate(
            triggered_by=f"Admin ({admin.username})",
            reason=payload.reason or "Manual admin override",
            duration=gate_controller.duration
        )
        # Log manual action
        log = AccessLog(
            timestamp=now_utc,
            event_type="MANUAL_GATE",
            person_name=f"Admin ({admin.username})",
            outcome="MANUAL_OPEN",
            gate_action="GATE_OPEN",
            admin_user=admin.username,
            details=f"Manual gate OPEN command executed. Reason: {payload.reason}"
        )
        db.add(log)
        db.commit()

        await notifier.send_alert(
            event_type="MANUAL_GATE",
            title="Gate Manually Opened",
            message=f"Operator '{admin.username}' unlocked the gate.",
            severity="info"
        )

    elif action == "LOCK":
        await gate_controller.lock_gate(
            triggered_by=f"Admin ({admin.username})",
            reason=payload.reason or "Manual admin lock"
        )
        # Log manual action
        log = AccessLog(
            timestamp=now_utc,
            event_type="MANUAL_GATE",
            person_name=f"Admin ({admin.username})",
            outcome="MANUAL_LOCK",
            gate_action="GATE_LOCKED",
            admin_user=admin.username,
            details=f"Manual gate LOCK command executed. Reason: {payload.reason}"
        )
        db.add(log)
        db.commit()

        await notifier.send_alert(
            event_type="MANUAL_GATE",
            title="Gate Manually Locked",
            message=f"Operator '{admin.username}' locked the gate.",
            severity="info"
        )
    else:
        raise HTTPException(status_code=400, detail="Invalid gate action. Must be OPEN or LOCK.")

    return gate_controller.get_status()
