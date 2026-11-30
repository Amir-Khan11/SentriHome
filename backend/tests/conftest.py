import os
import json
import pytest
import numpy as np
import cv2
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.config import settings
from app.database import Base, get_db
from app.main import app
from app.core.auth import get_password_hash, create_access_token
from app.models.user import User
from app.models.person import Person
from app.models.face_sample import FaceSample
from app.utils.file_storage import cv2_to_base64

# Use an in-memory SQLite database for isolated test execution
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False}
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def db():
    connection = engine.connect()
    transaction = connection.begin()
    session = TestingSessionLocal(bind=connection)

    # Initialize a test admin user
    test_admin = User(
        username="testadmin",
        hashed_password=get_password_hash("adminpass123"),
        full_name="Test Administrator",
        role="admin",
        is_active=True
    )
    session.add(test_admin)
    session.commit()

    yield session

    session.close()
    transaction.rollback()
    connection.close()

@pytest.fixture
def client(db):
    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()

@pytest.fixture
def admin_token_headers(db):
    token = create_access_token({"sub": "testadmin", "role": "admin"})
    return {"Authorization": f"Bearer {token}"}

@pytest.fixture
def synthetic_face_image() -> np.ndarray:
    """Generates a realistic synthetic face image with eyes, nose, mouth and natural skin tone."""
    img = np.zeros((300, 300, 3), dtype=np.uint8)
    # Background
    img[:] = (220, 220, 220)
    # Head ellipse with natural skin tone (Cr=145, Cb=105 in YCrCb)
    skin_bgr = (180, 200, 240)
    cv2.ellipse(img, (150, 150), (80, 110), 0, 0, 360, skin_bgr, -1)
    # Eyes
    cv2.circle(img, (120, 130), 12, (255, 255, 255), -1)
    cv2.circle(img, (180, 130), 12, (255, 255, 255), -1)
    cv2.circle(img, (120, 130), 5, (40, 40, 40), -1)
    cv2.circle(img, (180, 130), 5, (40, 40, 40), -1)
    # Nose
    cv2.line(img, (150, 135), (150, 165), (120, 140, 180), 3)
    cv2.line(img, (150, 165), (140, 175), (120, 140, 180), 3)
    cv2.line(img, (140, 175), (160, 175), (120, 140, 180), 3)
    # Mouth
    cv2.ellipse(img, (150, 205), (30, 12), 0, 0, 180, (60, 60, 180), 4)
    # Hair
    cv2.ellipse(img, (150, 80), (85, 45), 0, 180, 360, (30, 30, 30), -1)
    # Add subtle natural texture noise
    noise = np.random.normal(0, 8, img.shape).astype(np.int16)
    noisy_img = np.clip(img.astype(np.int16) + noise, 0, 255).astype(np.uint8)
    return noisy_img

@pytest.fixture
def synthetic_face_b64(synthetic_face_image) -> str:
    return cv2_to_base64(synthetic_face_image)
