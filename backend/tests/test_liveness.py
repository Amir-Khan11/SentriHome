import numpy as np
import cv2
from app.ml.liveness import liveness_detector

def test_liveness_blurry_image_rejection():
    # Generate an artificially blurred image (simulating poor photo reprint or flat defocus)
    flat_img = np.full((120, 120, 3), 150, dtype=np.uint8)
    blurred = cv2.GaussianBlur(flat_img, (25, 25), 0)
    
    is_live, score, reason, metrics = liveness_detector.analyze_frame(blurred)
    assert is_live is False
    assert "texture" in reason.lower() or "laplacian" in reason.lower()

def test_liveness_sharp_textured_face():
    # Generate an image with rich skin color and edge texture
    img = np.zeros((150, 150, 3), dtype=np.uint8)
    img[:] = (180, 200, 240)  # Skin tone
    cv2.circle(img, (50, 50), 10, (20, 20, 20), -1)
    cv2.circle(img, (100, 50), 10, (20, 20, 20), -1)
    cv2.line(img, (75, 70), (75, 95), (40, 40, 100), 3)
    cv2.ellipse(img, (75, 115), (25, 10), 0, 0, 180, (50, 50, 180), 3)
    # Texture noise
    noise = np.random.normal(0, 15, img.shape).astype(np.int16)
    img = np.clip(img.astype(np.int16) + noise, 0, 255).astype(np.uint8)

    is_live, score, reason, metrics = liveness_detector.analyze_frame(img)
    assert is_live is True
    assert score > 0.3
    assert "laplacian_variance" in metrics

def test_liveness_static_image_zero_motion():
    # Repeated identical landmark coordinates over 5 frames
    img = np.zeros((100, 100, 3), dtype=np.uint8)
    img[:] = (180, 200, 240)
    noise = np.random.normal(0, 15, img.shape).astype(np.int16)
    img = np.clip(img.astype(np.int16) + noise, 0, 255).astype(np.uint8)

    # Landmarks identical across 5 frames
    static_landmarks = np.array([
        [30.0, 30.0],
        [70.0, 30.0],
        [50.0, 50.0],
        [35.0, 75.0],
        [65.0, 75.0]
    ])
    track_id = "test_spoof_track_99"

    for _ in range(3):
        liveness_detector.analyze_frame(img, static_landmarks, track_id=track_id)

    # 4th and 5th frame with exactly 0.0 landmark variance
    is_live, score, reason, metrics = liveness_detector.analyze_frame(img, static_landmarks, track_id=track_id)
    assert is_live is False
    assert "static image" in reason.lower()
