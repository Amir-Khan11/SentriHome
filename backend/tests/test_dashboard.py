from datetime import datetime, timezone
from app.models.person import Person
from app.models.access_log import AccessLog
from app.models.visitor_event import VisitorEvent
from app.core.gate_controller import gate_controller

def test_dashboard_stats_endpoint(client, db, admin_token_headers):
    # Setup test state
    p1 = Person(name="Registered Auth", is_authorized=True, consent_given=True)
    p2 = Person(name="Registered Unauth", is_authorized=False, consent_given=True)
    db.add_all([p1, p2])

    now = datetime.now(timezone.utc)
    log1 = AccessLog(
        timestamp=now,
        event_type="RECOGNITION",
        person_name="Registered Auth",
        outcome="AUTHORIZED",
        similarity_score=0.82,
        gate_action="GATE_OPEN"
    )
    log2 = AccessLog(
        timestamp=now,
        event_type="RECOGNITION",
        person_name="Intruder",
        outcome="UNAUTHORIZED",
        similarity_score=0.20,
        gate_action="GATE_LOCKED"
    )
    db.add_all([log1, log2])
    db.commit()

    res = client.get("/api/dashboard/stats", headers=admin_token_headers)
    assert res.status_code == 200
    data = res.json()

    assert "summary" in data
    assert data["summary"]["total_registered"] >= 2
    assert data["summary"]["total_authorized"] >= 1
    assert data["summary"]["today_attempts"] >= 2
    assert data["summary"]["today_entries"] >= 1
    assert data["summary"]["today_denials"] >= 1

    assert "gate" in data
    assert "state" in data["gate"]
    assert "recent_activity" in data
    assert len(data["recent_activity"]) >= 2
