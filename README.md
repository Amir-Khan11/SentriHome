# SentriHome — AI Security & Biometric Access Control System

An intelligent, real-time edge security and biometric access control system built for smart homes and secured facilities. SentriHome features OpenCV YuNet neural face detection, SFace 128-D embedding extraction, multi-heuristic anti-spoofing / liveness detection, automatic virtual gate interlock relay, visitor admission workflows, real-time WebSockets, and comprehensive audit logging.

---

## Key Features

1. **Neural Facial Recognition & Verification**:
   - **YuNet Face Detector (ONNX)**: High-speed, lightweight deep learning face detection with 5-point facial landmark extraction.
   - **SFace Recognizer (ONNX)**: 128-dimensional biometric facial embedding generation and cosine similarity matching.
   - Configurable similarity threshold (default: 0.40).

2. **Anti-Spoofing & Liveness Defense**:
   - Multi-cue passive liveness heuristics: Laplacian texture variance (blur detection), YCrCb skin chrominance verification, 2D Fast Fourier Transform (screen moiré detection), and landmark micro-motion tracking. Provides lightweight edge protection against basic 2D printed photos and standard screen replays.

3. **Autonomous Virtual Gate Controller**:
   - State machine: `LOCKED`, `OPEN`, `PENDING_APPROVAL`.
   - Automatic timed re-locking with configurable duration countdown.
   - Hardware relay interlock simulation with manual operator overrides.
   - Anti-spam cooldown timers to prevent trigger floodings.

4. **Visitor Access & Approval Workflow**:
   - Unknown faces detected at perimeter cameras generate pending visitor alerts.
   - Operators can review visitor snapshots in real time and grant one-time barrier admissions or deny access with custom notes.
   - Automatic expiration of stale visitor requests.

5. **Security Audit Trail & CSV Export**:
   - Filterable, searchable access log tracking every recognition verdict, subject identity, gate action, and timestamp.
   - One-click CSV export for external reporting and auditing.

6. **Modern Cybersecurity Dashboard (React 19 + Tailwind CSS + Lucide)**:
   - **Live Optical Scanner**: Real-time webcam feed with live bounding box overlays, similarity %, and anti-spoof checks.
   - **Telemetry Command Center**: Metric KPIs, live visitor queue, and recent access streams.
   - **Personnel Management**: Multi-sample face enrollment with explicit biometric privacy consent and access revocation toggling.
   - **Real-Time WebSocket Link**: Instant gate state synchronizations and desktop toast notifications.
   - **System Calibration**: Live tuning of thresholds, cooldowns, notifications, and Telegram bot relays.

---

## Architecture

```
SentriHome/
├── backend/
│   ├── app/
│   │   ├── config.py             # System configuration & environment variables
│   │   ├── database.py           # SQLite database session & engine
│   │   ├── main.py               # FastAPI application with static SPA mounting
│   │   ├── core/
│   │   │   ├── auth.py           # JWT authentication & bcrypt security
│   │   │   ├── cooldown.py       # Rate-limiting & trigger cooldowns
│   │   │   ├── gate_controller.py# Async virtual gate state machine & timers
│   │   │   └── notifications.py  # WebSocket & Telegram alert dispatch
│   │   ├── ml/
│   │   │   ├── face_engine.py    # YuNet + SFace OpenCV ONNX engine
│   │   │   ├── liveness.py       # Anti-spoofing heuristics
│   │   │   ├── model_loader.py   # Model verification & download
│   │   │   └── models/           # ONNX model binaries
│   │   ├── models/               # SQLAlchemy ORM models
│   │   ├── routers/              # FastAPI route controllers
│   │   └── schemas/              # Pydantic v2 schemas
│   └── tests/                    # 28 automated unit & integration tests
│
├── frontend/
│   ├── src/
│   │   ├── components/           # Navbar, GateControlWidget, AlertToasts, Modal
│   │   ├── context/              # AuthContext, WebSocketContext
│   │   ├── pages/                # LiveMonitor, Dashboard, Persons, Visitors, History, Settings, Login
│   │   ├── services/             # Fetch API client
│   │   └── styles/               # Cyber-themed Tailwind styling
│   └── dist/                     # Production compiled frontend bundle (generated via build)
```

---

## Quickstart & Execution

### 1. Environment & Backend Setup

1. Copy the example environment file and configure `SENTRI_SECRET_KEY`:
```bash
cp .env.example .env
```

2. Run the pytest verification suite (all 28 tests):
```bash
PYTHONPATH=backend venv/bin/pytest backend/tests
```

3. Launch the FastAPI backend server:
```bash
PYTHONPATH=backend venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

- **Authentication & Operator Access**:
  - **Initial Default Administrator**: On first startup, SentriHome automatically initializes default administrator credentials (`admin` / `admin123`), which can also be auto-filled via the login page helper.
  - **Account Registration**: New operators can register directly by clicking **"Create account"** on the login page, filling in Full Name, Email, Username, and Password, and then logging in immediately with their new credentials.
- **Interactive OpenAPI Documentation**: `http://localhost:8000/docs`

### 2. Frontend Setup & Build

Because `frontend/dist` is Git-ignored, build the production assets once so FastAPI can serve the integrated application:

```bash
# Install frontend dependencies and build production bundle
cd frontend
npm install
npm run build
cd ..
```
Once built, navigating to `http://localhost:8000` serves the complete application directly from FastAPI.

**Frontend Development Server (Hot Reloading)**:
To run Vite with live code reloading during development:
```bash
npm --prefix frontend run dev
```
Accessible at `http://localhost:5173` (automatically proxies `/api` and `/media` to the backend on port 8000).

---

## Biometric Data Privacy & Protections

- **Affirmative Consent**: Biometric face enrollment requires an explicit affirmative consent confirmation before facial images and embeddings are stored.
- **Cascade Deletion**: Deleting an enrolled person immediately purges both the database embedding records and the raw face sample images from disk (`/media/faces`).
- **Edge Processing**: All facial detection, embedding extraction, and matching are executed entirely on local hardware without sending biometric data to external cloud services.
