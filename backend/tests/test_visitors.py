from datetime import datetime, timedelta, timezone
from app.models.visitor_event import VisitorEvent
from app.models.person import Person
from app.core.gate_controller import gate_controller, GateState

def test_visitor_flow_approve(client, db, admin_token_headers):
    # 1. Create a simulated pending unknown visitor
    now = datetime.now(timezone.utc)
    ev = VisitorEvent(
        photo_path="/media/visitors/test_visitor_1.jpg",
        timestamp=now,
        status="PENDING",
        similarity_score=0.15,
        expires_at=now + timedelta(seconds=120),
        notes="Simulated unknown visitor"
    )
    db.add(ev)
    db.commit()
    db.refresh(ev)

    # 2. Check pending list
    res_list = client.get("/api/visitors/pending", headers=admin_token_headers)
    assert res_list.status_code == 200
    pending_items = res_list.json()
    assert any(item["id"] == ev.id for item in pending_items)

    # 3. Approve visitor
    res_approve = client.post(
        f"/api/visitors/{ev.id}/approve",
        json={"notes": "Approved delivery agent"},
        headers=admin_token_headers
    )
    assert res_approve.status_code == 200
    approved_data = res_approve.json()
    assert approved_data["status"] == "APPROVED"
    assert approved_data["handled_by"] == "testadmin"

    # Gate should now be OPEN
    assert gate_controller.state == GateState.OPEN

    # Verify that approving NEVER permanently registers the visitor as an authorized person
    person_match = db.query(Person).filter(Person.name.ilike(f"%Visitor #{ev.id}%")).first()
    assert person_match is None

def test_visitor_flow_reject(client, db, admin_token_headers):
    now = datetime.now(timezone.utc)
    ev = VisitorEvent(
        photo_path="/media/visitors/test_visitor_2.jpg",
        timestamp=now,
        status="PENDING",
        similarity_score=0.20,
        expires_at=now + timedelta(seconds=120),
        notes="Simulated unwanted visitor"
    )
    db.add(ev)
    db.commit()
    db.refresh(ev)

    res_reject = client.post(
        f"/api/visitors/{ev.id}/reject",
        json={"notes": "Denial reason: Unrecognized person"},
        headers=admin_token_headers
    )
    assert res_reject.status_code == 200
    assert res_reject.json()["status"] == "REJECTED"
    assert res_reject.json()["handled_by"] == "testadmin"
    assert gate_controller.state == GateState.LOCKED

def test_visitor_auto_expiration(client, db, admin_token_headers):
    # Visitor that expired 10 seconds ago
    past = datetime.now(timezone.utc) - timedelta(seconds=10)
    ev = VisitorEvent(
        photo_path="/media/visitors/test_visitor_3.jpg",
        timestamp=past - timedelta(seconds=120),
        status="PENDING",
        similarity_score=0.10,
        expires_at=past,
        notes="Old visitor event"
    )
    db.add(ev)
    db.commit()
    db.refresh(ev)

    # Getting pending visitors triggers expiration check
    client.get("/api/visitors/pending", headers=admin_token_headers)
    
    db.refresh(ev)
    assert ev.status == "EXPIRED"
