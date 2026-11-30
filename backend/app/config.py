import os
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent
BACKEND_DIR = BASE_DIR / "backend"
DATA_DIR = BACKEND_DIR / "data"
FACES_DIR = DATA_DIR / "faces"
VISITORS_DIR = DATA_DIR / "visitors"
MODELS_DIR = BACKEND_DIR / "app" / "ml" / "models"

FACES_DIR.mkdir(parents=True, exist_ok=True)
VISITORS_DIR.mkdir(parents=True, exist_ok=True)
MODELS_DIR.mkdir(parents=True, exist_ok=True)

def _load_env_file(filepath: Path):
    """Loads key-value pairs from a .env file into os.environ if not already present."""
    if not filepath.is_file():
        return
    try:
        with open(filepath, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, _, val = line.partition("=")
                key = key.strip()
                val = val.strip().strip("'\"")
                if key and key not in os.environ:
                    os.environ[key] = val
    except Exception:
        pass

# Automatically load .env from project root or backend directory if present
_load_env_file(BASE_DIR / ".env")
_load_env_file(BACKEND_DIR / ".env")

def _get_secret_key() -> str:
    key = os.getenv("SENTRI_SECRET_KEY")
    if key and key.strip():
        return key.strip()
    
    # Safe fallback for automated testing environments (pytest)
    if "pytest" in sys.modules or os.getenv("PYTEST_CURRENT_TEST"):
        return "sentrihome-pytest-test-key-32-chars-minimum"
    
    raise RuntimeError(
        "CRITICAL SECURITY CONFIGURATION ERROR: 'SENTRI_SECRET_KEY' environment variable is not set.\n"
        "A secure secret key is required to sign and verify authentication tokens.\n"
        "Please create a .env file (copy from .env.example) or export SENTRI_SECRET_KEY in your environment."
    )

class Settings:
    PROJECT_NAME: str = "SentriHome AI Security & Access Control"
    PROJECT_VERSION: str = "1.0.0"
    
    # Auth & Security - strictly required through environment configuration
    SECRET_KEY: str = _get_secret_key()
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{DATA_DIR}/sentrihome.db")
    
    # Face Recognition & Verification
    # Documented SFace cosine similarity threshold recommendation is 0.363 (range -1.0 to 1.0)
    DEFAULT_SIMILARITY_THRESHOLD: float = float(os.getenv("SIMILARITY_THRESHOLD", "0.40"))
    LIVENESS_EAR_THRESHOLD: float = 0.22
    LIVENESS_LAPLACIAN_VAR_THRESHOLD: float = 40.0
    
    # Virtual Gate
    DEFAULT_GATE_DURATION_SEC: int = int(os.getenv("GATE_DURATION_SEC", "5"))
    VISITOR_EXPIRATION_SEC: int = int(os.getenv("VISITOR_EXPIRATION_SEC", "120"))
    COOLDOWN_SECONDS: int = int(os.getenv("COOLDOWN_SECONDS", "15"))
    
    # Initial Admin Creds (first startup bootstrap)
    DEFAULT_ADMIN_USER: str = os.getenv("ADMIN_USER", "admin")
    DEFAULT_ADMIN_PASS: str = os.getenv("ADMIN_PASS", "admin123")
    
    # Telegram (Optional)
    TELEGRAM_BOT_TOKEN: str = os.getenv("TELEGRAM_BOT_TOKEN", "")
    TELEGRAM_CHAT_ID: str = os.getenv("TELEGRAM_CHAT_ID", "")
    
    # Data Retention (Days)
    LOG_RETENTION_DAYS: int = int(os.getenv("LOG_RETENTION_DAYS", "30"))

settings = Settings()
