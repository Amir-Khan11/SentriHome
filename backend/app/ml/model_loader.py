import os
import urllib.request
import logging
from pathlib import Path
from app.config import MODELS_DIR

logger = logging.getLogger("sentrihome.ml")

YUNET_FILENAME = "face_detection_yunet_2023mar.onnx"
SFACE_FILENAME = "face_recognition_sface_2021dec.onnx"

YUNET_URL = f"https://github.com/opencv/opencv_zoo/raw/main/models/face_detection_yunet/{YUNET_FILENAME}"
SFACE_URL = f"https://github.com/opencv/opencv_zoo/raw/main/models/face_recognition_sface/{SFACE_FILENAME}"

def ensure_models() -> dict:
    """Ensures YuNet and SFace ONNX models exist on disk."""
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    
    yunet_path = MODELS_DIR / YUNET_FILENAME
    sface_path = MODELS_DIR / SFACE_FILENAME
    
    # Download YuNet if missing
    if not yunet_path.exists() or yunet_path.stat().st_size < 100000:
        logger.info(f"Downloading YuNet model to {yunet_path}...")
        urllib.request.urlretrieve(YUNET_URL, str(yunet_path))
        logger.info("YuNet model downloaded successfully.")

    # Download SFace if missing
    if not sface_path.exists() or sface_path.stat().st_size < 10000000:
        logger.info(f"Downloading SFace model to {sface_path}...")
        urllib.request.urlretrieve(SFACE_URL, str(sface_path))
        logger.info("SFace model downloaded successfully.")

    return {
        "yunet": str(yunet_path),
        "sface": str(sface_path)
    }

def get_yunet_path() -> str:
    path = MODELS_DIR / YUNET_FILENAME
    if not path.exists():
        ensure_models()
    return str(path)

def get_sface_path() -> str:
    path = MODELS_DIR / SFACE_FILENAME
    if not path.exists():
        ensure_models()
    return str(path)
