import pytest
from app.core.gate_controller import gate_controller, GateState

def test_gate_initial_state(client):
    res = client.get("/api/gate/status")
    assert res.status_code == 200
    data = res.json()
    assert "state" in data
    assert data["state"] in [GateState.LOCKED, GateState.OPEN, GateState.PENDING_APPROVAL]

def test_manual_gate_open_and_lock(client, admin_token_headers):
    # Unauthenticated request rejected
    res_unauth = client.post("/api/gate/action", json={"action": "OPEN"})
    assert res_unauth.status_code == 401

    # Authenticated manual OPEN
    res_open = client.post(
        "/api/gate/action",
        json={"action": "OPEN", "reason": "Operator test opening"},
        headers=admin_token_headers
    )
    assert res_open.status_code == 200
    open_data = res_open.json()
    assert open_data["state"] == GateState.OPEN
    assert "Operator test opening" in open_data["reason"]

    # Authenticated manual LOCK
    res_lock = client.post(
        "/api/gate/action",
        json={"action": "LOCK", "reason": "Operator test locking"},
        headers=admin_token_headers
    )
    assert res_lock.status_code == 200
    lock_data = res_lock.json()
    assert lock_data["state"] == GateState.LOCKED

def test_invalid_gate_action(client, admin_token_headers):
    res = client.post(
        "/api/gate/action",
        json={"action": "BLOW_UP"},
        headers=admin_token_headers
    )
    assert res.status_code == 400
