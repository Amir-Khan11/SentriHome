import os
import json
import logging
from typing import List, Tuple, Optional, Dict, Any
import numpy as np
import cv2

from app.ml.model_loader import get_yunet_path, get_sface_path
from app.config import settings

logger = logging.getLogger("sentrihome.face_engine")

class FaceEngine:
    def __init__(self):
        self.detector: Optional[cv2.FaceDetectorYN] = None
        self.recognizer: Optional[cv2.FaceRecognizerSF] = None
        self._is_initialized = False

    def initialize(self):
        """Initializes OpenCV YuNet and SFace models."""
        if self._is_initialized:
            return

        yunet_path = get_yunet_path()
        sface_path = get_sface_path()

        if not os.path.exists(yunet_path) or not os.path.exists(sface_path):
            logger.warning("[FACE_ENGINE] Model files missing. Will initialize on first availability.")
            return

        try:
            # YuNet Face Detector
            self.detector = cv2.FaceDetectorYN.create(
                model=yunet_path,
                config="",
                input_size=(320, 320),
                score_threshold=0.6,
                nms_threshold=0.3,
                top_k=5000,
                backend_id=cv2.dnn.DNN_BACKEND_OPENCV,
                target_id=cv2.dnn.DNN_TARGET_CPU
            )
            # SFace Face Recognizer
            self.recognizer = cv2.FaceRecognizerSF.create(
                model=sface_path,
                config="",
                backend_id=cv2.dnn.DNN_BACKEND_OPENCV,
                target_id=cv2.dnn.DNN_TARGET_CPU
            )
            self._is_initialized = True
            logger.info("[FACE_ENGINE] OpenCV YuNet & SFace initialized successfully on CPU.")
        except Exception as e:
            logger.error(f"[FACE_ENGINE] Error initializing models: {e}")

    def detect_faces(self, image: np.ndarray, score_threshold: float = 0.55) -> List[Dict[str, Any]]:
        """
        Detects faces in a BGR image.
        Returns a list of dicts with bbox, landmarks, confidence, cropped_face, and raw face array.
        """
        if not self._is_initialized:
            self.initialize()
            if not self._is_initialized:
                return []

        h, w = image.shape[:2]
        self.detector.setInputSize((w, h))
        self.detector.setScoreThreshold(score_threshold)

        retval, faces = self.detector.detect(image)
        if faces is None or len(faces) == 0:
            return []

        results = []
        for face in faces:
            # face format: [x, y, w, h, x_re, y_re, x_le, y_le, x_nt, y_nt, x_rcm, y_rcm, x_lcm, y_lcm, score]
            bbox = [int(max(0, face[0])), int(max(0, face[1])), int(face[2]), int(face[3])]
            landmarks = face[4:14].reshape((5, 2))
            conf = float(face[14])

            # Ensure bounding box is within image bounds
            x, y, bw, bh = bbox
            x2 = min(w, x + bw)
            y2 = min(h, y + bh)
            cropped = image[y:y2, x:x2]

            results.append({
                "bbox": [x, y, x2 - x, y2 - y],
                "landmarks": landmarks,
                "confidence": round(conf, 3),
                "cropped_face": cropped,
                "raw_face": face
            })

        return results

    def extract_embedding(self, image: np.ndarray, raw_face: np.ndarray) -> Optional[np.ndarray]:
        """Aligns and extracts a 128D normalized feature vector for a detected face."""
        if not self._is_initialized:
            self.initialize()
            if not self._is_initialized:
                return None

        try:
            aligned_face = self.recognizer.alignCrop(image, raw_face)
            feature = self.recognizer.feature(aligned_face)
            # Normalize embedding
            feature = feature / np.linalg.norm(feature)
            return feature.astype(np.float32)
        except Exception as e:
            logger.error(f"[FACE_ENGINE] Error extracting embedding: {e}")
            return None

    def compute_similarity(self, feat1: np.ndarray, feat2: np.ndarray) -> float:
        """
        Computes cosine similarity between two 128D embeddings.
        Returns cosine score in range [-1.0, 1.0].
        """
        if feat1 is None or feat2 is None:
            return -1.0

        if self.recognizer:
            try:
                # OpenCV SFace built-in cosine match
                score = float(self.recognizer.match(feat1, feat2, cv2.FaceRecognizerSF_FR_COSINE))
                return round(score, 4)
            except Exception:
                pass

        # Fallback to pure numpy cosine similarity
        f1 = feat1.flatten()
        f2 = feat2.flatten()
        dot = np.dot(f1, f2)
        norm1 = np.linalg.norm(f1)
        norm2 = np.linalg.norm(f2)
        if norm1 == 0 or norm2 == 0:
            return 0.0
        return round(float(dot / (norm1 * norm2)), 4)

    def match_face(
        self,
        query_embedding: np.ndarray,
        enrolled_database: List[Dict[str, Any]],
        threshold: float
    ) -> Dict[str, Any]:
        """
        Compares query embedding against all enrolled person samples.
        enrolled_database: list of dicts:
            [{"person_id": int, "name": str, "is_authorized": bool, "embedding": np.ndarray}]
        
        Returns:
            {
                "person_id": Optional[int],
                "name": str,
                "is_authorized": bool,
                "similarity_score": float,
                "is_recognized": bool,
                "status": "AUTHORIZED" | "UNAUTHORIZED" | "UNKNOWN"
            }
        """
        best_score = -1.0
        best_match = None

        for record in enrolled_database:
            emb = record.get("embedding")
            if emb is None:
                continue
            score = self.compute_similarity(query_embedding, emb)
            if score > best_score:
                best_score = score
                best_match = record

        # Conservative threshold check: weak matches never authorize
        if best_match and best_score >= threshold:
            is_auth = bool(best_match.get("is_authorized", False))
            status = "AUTHORIZED" if is_auth else "UNAUTHORIZED"
            return {
                "person_id": best_match["person_id"],
                "name": best_match["name"],
                "is_authorized": is_auth,
                "similarity_score": round(best_score, 4),
                "is_recognized": True,
                "status": status
            }
        else:
            return {
                "person_id": None,
                "name": "Unknown Visitor",
                "is_authorized": False,
                "similarity_score": max(0.0, round(best_score, 4)),
                "is_recognized": False,
                "status": "UNKNOWN"
            }

face_engine = FaceEngine()
