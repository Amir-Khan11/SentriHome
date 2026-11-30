# SentriHome — AI Security & Biometric Access Control System

An intelligent, real-time edge security and biometric access control system built for smart homes and secured facilities. SentriHome features OpenCV YuNet neural face detection, SFace 128-D embedding extraction, multi-heuristic anti-spoofing / liveness detection, automatic virtual gate interlock relay, visitor admission workflows, real-time WebSockets, and comprehensive audit logging.

---

## Key Features

1. **Neural Facial Recognition & Verification**:
   - **YuNet Face Detector (ONNX)**: High-speed, lightweight deep learning face detection.
   - **SFace Recognizer (ONNX)**: 128-dimensional biometric facial embedding generation and cosine similarity matching.
   - Configurable similarity threshold (default: 0.60).

2. **Anti-Spoofing & Liveness Defense**:
   - Multi-cue liveness heuristics: eye aspect ratio checks, Laplacian texture frequency variance, and screen reflection detection to defeat static photo prints and replay attacks.

3. **Autonomous Virtual Gate Controller**:
   - State machine: `LOCKED`, `UNLOCKED`, `EMERGENCY_LOCK`.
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
   - **Personnel Management**: Multi-sample face enrollment with explicit biometric privacy consent (GDPR-compliant) and access revocation toggling.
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
│   └── tests/                    # 22 automated unit & integration tests
│
├── frontend/
│   ├── src/
│   │   ├── components/           # Navbar, GateControlWidget, AlertToasts, Modal
│   │   ├── context/              # AuthContext, WebSocketContext
│   │   ├── pages/                # LiveMonitor, Dashboard, Persons, Visitors, History, Settings, Login
│   │   ├── services/             # Fetch API client
│   │   └── styles/               # Cyber-themed Tailwind styling
│   └── dist/                     # Production compiled frontend bundle
```

---

## Quickstart & Execution

### 1. Backend Server Setup

Activate virtual environment and run the backend API server:

```bash
# Run pytest verification suite
PYTHONPATH=backend venv/bin/pytest backend/tests

# Launch FastAPI development server
PYTHONPATH=backend venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

- **Default Administrator Credentials**:
  - **Username**: `admin`
  - **Password**: `admin123`
- **Interactive OpenAPI Documentation**: `http://localhost:8000/docs`

### 2. Frontend Development Server (Optional)

The frontend is already pre-compiled into `frontend/dist` and served automatically by FastAPI at `http://localhost:8000`.

To run Vite in hot-reloading dev mode:
```bash
npm --prefix frontend run dev
```
Accessible at `http://localhost:5173` (proxied to backend on port 8000).

---

## Biometric Data Privacy & Compliance
- Biometric face enrollment requires explicit affirmative consent checkbox.
- Deleting an enrolled person immediately purges both the database embedding records and the raw face sample images from disk (`/media/faces`).
