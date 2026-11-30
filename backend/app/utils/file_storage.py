import os
import base64
import time
from pathlib import Path
from typing import Optional, Tuple
import numpy as np
import cv2

from app.config import FACES_DIR, VISITORS_DIR

def base64_to_cv2(b64_string: str) -> Optional[np.ndarray]:
    """Converts a base64 encoded image string (with or without data URI header) to cv2 BGR image."""
    try:
        if "," in b64_string:
            b64_string = b64_string.split(",", 1)[1]
        img_bytes = base64.b64decode(b64_string)
        nparr = np.frombuffer(img_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        return img
    except Exception as e:
        return None

def cv2_to_base64(img: np.ndarray, format: str = ".jpg") -> str:
    """Encodes a cv2 image to base64 jpeg data string."""
    success, buffer = cv2.imencode(format, img)
    if not success:
        return ""
    b64_str = base64.b64encode(buffer).decode("utf-8")
    return f"data:image/jpeg;base64,{b64_str}"

def save_face_sample_image(person_id: int, sample_idx: int, img: np.ndarray) -> str:
    """Saves an enrolled person's face sample image to disk and returns relative path."""
    FACES_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"person_{person_id}_sample_{sample_idx}_{int(time.time()*1000)}.jpg"
    full_path = FACES_DIR / filename
    cv2.imwrite(str(full_path), img)
    return f"/media/faces/{filename}"

def save_visitor_image(img: np.ndarray, event_id: Optional[int] = None) -> str:
    """Saves an unknown visitor photo to disk and returns relative path."""
    VISITORS_DIR.mkdir(parents=True, exist_ok=True)
    prefix = f"event_{event_id}_" if event_id else "unknown_"
    filename = f"{prefix}{int(time.time()*1000)}.jpg"
    full_path = VISITORS_DIR / filename
    cv2.imwrite(str(full_path), img)
    return f"/media/visitors/{filename}"

def delete_person_files(person_id: int):
    """Deletes all biometric image files associated with a registered person."""
    if not FACES_DIR.exists():
        return
    prefix = f"person_{person_id}_"
    for item in FACES_DIR.iterdir():
        if item.name.startswith(prefix):
            try:
                item.unlink(missing_ok=True)
            except Exception:
                pass

def cleanup_old_visitor_photos(retention_days: int = 30):
    """Prunes visitor images older than the retention period."""
    if not VISITORS_DIR.exists():
        return
    cutoff = time.time() - (retention_days * 86400)
    for item in VISITORS_DIR.iterdir():
        if item.is_file() and item.stat().st_mtime < cutoff:
            try:
                item.unlink(missing_ok=True)
            except Exception:
                pass
