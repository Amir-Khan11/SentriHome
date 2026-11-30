from datetime import datetime, timezone
import csv
import io
from app.models.access_log import AccessLog

def test_history_logging_and_filtering(client, db, admin_token_headers):
    # Insert access logs
    log1 = AccessLog(
        timestamp=datetime.now(timezone.utc),
        event_type="RECOGNITION",
        person_name="Farhan Khan",
        outcome="AUTHORIZED",
        similarity_score=0.78,
        liveness_passed=True,
        gate_action="GATE_OPEN",
        details="Access granted for resident Farhan"
    )
    log2 = AccessLog(
        timestamp=datetime.now(timezone.utc),
        event_type="RECOGNITION",
        person_name="Intruder X",
        outcome="UNAUTHORIZED",
        similarity_score=0.25,
        liveness_passed=False,
        gate_action="GATE_LOCKED",
        details="Suspicious face attempt"
    )
    db.add_all([log1, log2])
    db.commit()

    # Query all history
    res = client.get("/api/history", headers=admin_token_headers)
    assert res.status_code == 200
    data = res.json()
    assert data["total"] >= 2
    assert len(data["items"]) >= 2

    # Filter by search
    res_search = client.get("/api/history?search=Farhan", headers=admin_token_headers)
    assert res_search.status_code == 200
    items_search = res_search.json()["items"]
    assert any("Farhan" in item["person_name"] for item in items_search)
    assert not any("Intruder" in item["person_name"] for item in items_search)

    # Filter by outcome
    res_outcome = client.get("/api/history?outcome=AUTHORIZED", headers=admin_token_headers)
    assert res_outcome.status_code == 200
    assert all(item["outcome"] == "AUTHORIZED" for item in res_outcome.json()["items"])

def test_history_csv_export(client, db, admin_token_headers):
    res_csv = client.get("/api/history/export-csv", headers=admin_token_headers)
    assert res_csv.status_code == 200
    assert "text/csv" in res_csv.headers["content-type"]
    assert "attachment; filename=" in res_csv.headers["content-disposition"]

    # Parse CSV content
    reader = csv.reader(io.StringIO(res_csv.text))
    header = next(reader)
    assert "Log ID" in header
    assert "Subject Identity" in header
    assert "Decision Outcome" in header
    assert "Similarity Score" in header
    assert "Gate Action" in header
