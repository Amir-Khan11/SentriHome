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

def test_register_success_and_login(client):
    reg_payload = {
        "full_name": "New Security Officer",
        "email": "officer@sentrihome.local",
        "username": "newofficer",
        "password": "officerpass123"
    }
    # Register new user
    res_reg = client.post("/api/auth/register", json=reg_payload)
    assert res_reg.status_code == 201
    data = res_reg.json()
    assert data["username"] == "newofficer"
    assert data["email"] == "officer@sentrihome.local"
    assert data["full_name"] == "New Security Officer"
    assert data["role"] == "admin"
    assert data["is_active"] is True

    # Immediately sign in with new credentials
    res_login = client.post(
        "/api/auth/login",
        data={"username": "newofficer", "password": "officerpass123"}
    )
    assert res_login.status_code == 200
    token_data = res_login.json()
    assert "access_token" in token_data
    assert token_data["username"] == "newofficer"

    # Verify /me endpoint with new user's token
    token = token_data["access_token"]
    res_me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert res_me.status_code == 200
    me_data = res_me.json()
    assert me_data["username"] == "newofficer"
    assert me_data["email"] == "officer@sentrihome.local"

def test_register_duplicate_username(client):
    # 'testadmin' was already registered by conftest db fixture
    reg_payload = {
        "full_name": "Duplicate User",
        "email": "diff@sentrihome.local",
        "username": "testadmin",
        "password": "password123"
    }
    res = client.post("/api/auth/register", json=reg_payload)
    assert res.status_code == 400
    assert "already registered" in res.json()["detail"].lower()

def test_register_duplicate_email(client):
    payload1 = {
        "full_name": "User One",
        "email": "shared@sentrihome.local",
        "username": "userone",
        "password": "password123"
    }
    payload2 = {
        "full_name": "User Two",
        "email": "shared@sentrihome.local",
        "username": "usertwo",
        "password": "password123"
    }
    res1 = client.post("/api/auth/register", json=payload1)
    assert res1.status_code == 201

    res2 = client.post("/api/auth/register", json=payload2)
    assert res2.status_code == 400
    assert "email is already registered" in res2.json()["detail"].lower()

def test_register_validation_checks(client):
    # Short username
    res_user = client.post("/api/auth/register", json={
        "username": "ab",
        "password": "validpassword123"
    })
    assert res_user.status_code == 400
    assert "at least 3 characters" in res_user.json()["detail"]

    # Short password
    res_pass = client.post("/api/auth/register", json={
        "username": "validuser",
        "password": "123"
    })
    assert res_pass.status_code == 400
    assert "at least 6 characters" in res_pass.json()["detail"]


