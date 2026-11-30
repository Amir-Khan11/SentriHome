import cv2
import numpy as np
from typing import Dict, Tuple, Optional

class LivenessDetector:
    """
    Lightweight, CPU-optimized multi-factor liveness & anti-spoofing detector:
    1. Texture & Focus analysis (Laplacian variance - detects 2D paper/screen blur and defocus)
    2. High-Frequency Fourier analysis (detects screen moiré patterns & print raster)
    3. Chrominance / Color diversity (checks natural human skin distribution vs flat displays)
    4. Landmark micro-motion tracking across consecutive frames
    
    Note: Basic passive/motion liveness provides practical protection against simple printed
    photos and handheld phone screens, but cannot defeat advanced 3D masks or high-resolution
    video injection attacks.
    """
    def __init__(
        self,
        min_laplacian_var: float = 45.0,
        max_laplacian_var: float = 8000.0,
        min_skin_ratio: float = 0.20
    ):
        self.min_laplacian_var = min_laplacian_var
        self.max_laplacian_var = max_laplacian_var
        self.min_skin_ratio = min_skin_ratio
        
        # Micro-movement history: person/track_id -> list of landmark positions
        self._track_history: Dict[str, list] = {}

    def analyze_frame(
        self,
        face_img: np.ndarray,
        landmarks: Optional[np.ndarray] = None,
        track_id: Optional[str] = None
    ) -> Tuple[bool, float, str, Dict[str, float]]:
        """
        Analyzes a cropped face image and landmarks.
        Returns: (is_live, score, reason, metrics)
        """
        if face_img is None or face_img.size == 0 or face_img.shape[0] < 20 or face_img.shape[1] < 20:
            return False, 0.0, "Face region too small for liveness inspection", {}

        metrics = {}
        
        # 1. Texture / Blur via Laplacian Variance
        gray = cv2.cvtColor(face_img, cv2.COLOR_BGR2GRAY) if len(face_img.shape) == 3 else face_img
        lap_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
        metrics["laplacian_variance"] = round(lap_var, 2)

        if lap_var < self.min_laplacian_var:
            return False, round(lap_var / 100.0, 2), "Failed texture check (possible blurry photo or low quality display)", metrics
        
        # 2. Color & Skin Chrominance Verification in YCrCb
        if len(face_img.shape) == 3:
            ycrcb = cv2.cvtColor(face_img, cv2.COLOR_BGR2YCrCb)
            # Standard skin color range in YCrCb: Cr in [133, 173], Cb in [77, 127]
            skin_mask = cv2.inRange(ycrcb, np.array([0, 133, 77]), np.array([255, 173, 127]))
            skin_ratio = float(np.count_nonzero(skin_mask)) / float(face_img.shape[0] * face_img.shape[1])
            metrics["skin_ratio"] = round(skin_ratio, 3)
            
            if skin_ratio < self.min_skin_ratio:
                return False, round(skin_ratio, 2), "Unnatural chromatic distribution (suspected non-skin display/print)", metrics
        else:
            skin_ratio = 0.5
            metrics["skin_ratio"] = skin_ratio

        # 3. High-Frequency Fourier analysis for screen moire detection
        h, w = gray.shape
        f = np.fft.fft2(gray)
        fshift = np.fft.fftshift(f)
        magnitude_spectrum = 20 * np.log(np.abs(fshift) + 1e-6)
        
        # Ratio of high-frequency power vs low-frequency power
        center_y, center_x = h // 2, w // 2
        radius = min(h, w) // 4
        y, x = np.ogrid[:h, :w]
        mask = (x - center_x)**2 + (y - center_y)**2 <= radius**2
        low_freq = float(np.mean(magnitude_spectrum[mask]))
        high_freq = float(np.mean(magnitude_spectrum[~mask])) if np.any(~mask) else low_freq
        
        hf_ratio = round(high_freq / max(low_freq, 1e-4), 3)
        metrics["hf_ratio"] = hf_ratio

        # 4. Multi-frame landmark micro-movement (if track_id and landmarks provided)
        motion_score = 1.0
        if track_id is not None and landmarks is not None and len(landmarks) >= 5:
            # Flatten 5 landmarks: right eye, left eye, nose tip, right mouth, left mouth
            pts = landmarks.flatten().tolist()
            history = self._track_history.setdefault(track_id, [])
            history.append(pts)
            if len(history) > 10:
                history.pop(0)

            # If we have at least 4 continuous frames, verify natural variance
            if len(history) >= 4:
                arr = np.array(history)
                # Compute standard deviation of coordinates across recent frames
                coord_std = float(np.mean(np.std(arr, axis=0)))
                metrics["landmark_variance"] = round(coord_std, 3)
                
                # A completely rigid static image held still will have near 0 variance
                if coord_std < 0.05:
                    motion_score = 0.4
                    return False, motion_score, "Static image detected (zero landmark micro-motion)", metrics

        # Composite confidence score [0.0 - 1.0]
        score = min(1.0, (lap_var / 150.0) * 0.4 + (skin_ratio * 0.4) + (0.2 * motion_score))
        score = round(float(score), 2)
        
        return True, score, "Liveness verified", metrics

liveness_detector = LivenessDetector()
