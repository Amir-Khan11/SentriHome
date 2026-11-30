import pytest
import numpy as np
from app.ml.face_engine import FaceEngine

def test_cosine_similarity_identical_vectors():
    engine = FaceEngine()
    v1 = np.random.randn(128).astype(np.float32)
    v1 /= np.linalg.norm(v1)
    
    score = engine.compute_similarity(v1, v1)
    assert pytest.approx(score, 0.001) == 1.0

def test_cosine_similarity_orthogonal_and_opposite():
    engine = FaceEngine()
    v1 = np.zeros(128, dtype=np.float32)
    v1[0] = 1.0
    v2 = np.zeros(128, dtype=np.float32)
    v2[1] = 1.0
    v3 = -v1

    score_ortho = engine.compute_similarity(v1, v2)
    assert pytest.approx(score_ortho, 0.001) == 0.0

    score_opp = engine.compute_similarity(v1, v3)
    assert pytest.approx(score_opp, 0.001) == -1.0

def test_match_face_authorized():
    engine = FaceEngine()
    v_target = np.random.randn(128).astype(np.float32)
    v_target /= np.linalg.norm(v_target)

    # Slight perturbation of the target embedding (similarity ~0.95)
    noise = np.random.randn(128).astype(np.float32)
    noise /= np.linalg.norm(noise)
    v_query = v_target + 0.1 * noise
    v_query /= np.linalg.norm(v_query)

    enrolled = [
        {"person_id": 1, "name": "Alice", "is_authorized": True, "embedding": v_target},
        {"person_id": 2, "name": "Bob", "is_authorized": False, "embedding": np.random.randn(128).astype(np.float32)}
    ]

    res = engine.match_face(v_query, enrolled, threshold=0.40)
    assert res["is_recognized"] is True
    assert res["status"] == "AUTHORIZED"
    assert res["person_id"] == 1
    assert res["name"] == "Alice"
    assert res["similarity_score"] > 0.80

def test_match_face_registered_but_unauthorized():
    engine = FaceEngine()
    v_target = np.random.randn(128).astype(np.float32)
    v_target /= np.linalg.norm(v_target)

    enrolled = [
        {"person_id": 5, "name": "Revoked Resident", "is_authorized": False, "embedding": v_target}
    ]

    res = engine.match_face(v_target, enrolled, threshold=0.40)
    assert res["is_recognized"] is True
    assert res["status"] == "UNAUTHORIZED"
    assert res["is_authorized"] is False
    assert res["name"] == "Revoked Resident"

def test_match_face_unknown_visitor():
    engine = FaceEngine()
    v_enrolled = np.random.randn(128).astype(np.float32)
    v_enrolled /= np.linalg.norm(v_enrolled)

    # Completely different orthogonal query vector
    v_unknown = np.random.randn(128).astype(np.float32)
    v_unknown /= np.linalg.norm(v_unknown)

    enrolled = [
        {"person_id": 10, "name": "Charlie", "is_authorized": True, "embedding": v_enrolled}
    ]

    # Force threshold higher than random dot product
    res = engine.match_face(v_unknown, enrolled, threshold=0.60)
    assert res["is_recognized"] is False
    assert res["status"] == "UNKNOWN"
    assert res["person_id"] is None
