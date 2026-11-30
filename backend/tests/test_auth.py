def test_admin_login_success(client):
    response = client.post(
        "/api/auth/login",
        data={"username": "testadmin", "password": "adminpass123"}
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["username"] == "testadmin"
    assert data["role"] == "admin"

def test_admin_login_invalid_password(client):
    response = client.post(
        "/api/auth/login",
        data={"username": "testadmin", "password": "wrongpassword"}
    )
    assert response.status_code == 401
    assert "Incorrect username or password" in response.json()["detail"]

def test_auth_me_protected(client, admin_token_headers):
    # Unauthenticated request fails
    res_unauth = client.get("/api/auth/me")
    assert res_unauth.status_code == 401

    # Authenticated request succeeds
    res_auth = client.get("/api/auth/me", headers=admin_token_headers)
    assert res_auth.status_code == 200
    user_data = res_auth.json()
    assert user_data["username"] == "testadmin"
    assert user_data["role"] == "admin"

def test_logout_endpoint(client, admin_token_headers):
    response = client.post("/api/auth/logout", headers=admin_token_headers)
    assert response.status_code == 200
    assert response.json()["message"] == "Successfully logged out"

def test_secret_key_required_without_env(monkeypatch):
    import sys
    import pytest
    from app.config import _get_secret_key
    
    # Simulate missing env var and running outside pytest
    monkeypatch.delenv("SENTRI_SECRET_KEY", raising=False)
    monkeypatch.delenv("PYTEST_CURRENT_TEST", raising=False)
    monkeypatch.setattr("sys.modules", {k: v for k, v in sys.modules.items() if k != "pytest"})
    
    with pytest.raises(RuntimeError) as exc_info:
        _get_secret_key()
    assert "SENTRI_SECRET_KEY" in str(exc_info.value)

def test_secret_key_uses_configured_env(monkeypatch):
    from app.config import _get_secret_key
    monkeypatch.setenv("SENTRI_SECRET_KEY", "custom-runtime-secret-key-12345")
    assert _get_secret_key() == "custom-runtime-secret-key-12345"

