# SentriHome: Complete Technical Architecture & Implementation Guide
**AI-Powered Smart Home Security & Virtual Gate Access Control System**

---

## 1. Project Introduction

### 1.1 Problem Statement
Traditional physical residential security relies primarily on mechanical keys, physical access cards, numeric keypads, or manual intercoms. These conventional access methods suffer from critical vulnerabilities and inefficiencies:
1. **Physical Token Theft & Loss**: Keys and RFID cards can easily be misplaced, duplicated without authorization, or stolen.
2. **Credential Sharing**: Numeric PIN codes and keypad combinations are frequently shared among family, friends, delivery couriers, and contractors, compromising perimeter integrity.
3. **Absence of Real-Time Auditing**: Traditional locks leave no verifiable digital paper trail of who unlocked the door, when entry occurred, or whether unauthorized individuals attempted access.
4. **Frictional Visitor Management**: When homeowners are away or preoccupied, managing visitors, deliveries, and guests requires manual, disruptive intervention.
5. **Vulnerability to Static Presentation Attacks**: Simple computer-vision cameras or consumer smart doorbells often cannot distinguish between a live human being and a high-resolution printed photograph or smartphone display held up to the camera lens.

### 1.2 Project Objectives
**SentriHome** is an enterprise-grade, edge-compatible AI smart security and virtual access control platform engineered to resolve these challenges. The system is designed to:
- Deliver **instant, touchless biometric entry** using deep convolutional neural networks (YuNet face detection and SFace feature extraction).
- Provide **passive liveness detection** against basic 2D spoofing attacks (printed photos and digital screen replays) without requiring awkward user cooperative actions like forced blinking or head-turning.
- Implement a **virtual gate state machine** (`LOCKED`, `OPEN`, `PENDING_APPROVAL`) that automates physical barrier simulation with programmable auto-relocking timers.
- Facilitate **real-time visitor triage and remote authorization** through persistent WebSocket full-duplex communication and optional Telegram bot push notifications.
- Maintain **strict compliance with biometric privacy principles** (GDPR/CCPA-aligned explicit consent mechanisms and cryptographic cascading record deletion).
- Operate entirely on **commodity edge/CPU hardware** without mandating expensive, power-hungry discrete GPUs.

### 1.3 Target Audience and Real-World Applications
- **Private Residences & Smart Homes**: Touchless hands-free entry for residents returning with groceries or luggage.
- **Gated Communities & Apartment Complexes**: Centralized concierge dashboard monitoring entry points with distributed visitor verification.
- **Small-to-Medium Businesses (SMBs) & Laboratories**: Access restriction to server rooms, research labs, and executive suites with full audit logging and CSV export for compliance.
- **Co-Working Spaces**: Dynamic member enrollment with role notes and instant revocation of access rights upon membership expiry.

---

## 2. Technology Stack

SentriHome avoids bloated, unmaintainable microservices in favor of a cohesive, high-performance edge architecture:

| Tier | Technology / Library | Version | Selection Justification | Project Location & Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Backend Framework** | **FastAPI** | `^0.115` | Native asynchronous I/O (`asyncio`), high-throughput ASGI, automatic OpenAPI/Swagger generation, and built-in Pydantic data validation. | `backend/app/main.py`, `backend/app/routers/` |
| **ASGI Web Server** | **Uvicorn** | `^0.32` | Lightning-fast UVLoop-based HTTP and WebSocket server for concurrent request handling. | Server entry point (`uvicorn app.main:app`) |
| **Database ORM** | **SQLAlchemy** | `^2.0` | Mature object-relational mapper with declarative models, connection pooling, and strict relational integrity. | `backend/app/database.py`, `backend/app/models/` |
| **Database Engine** | **SQLite 3** | `v3` | Zero-configuration, serverless, single-file relational database ideal for embedded edge deployments. Easily swappable to PostgreSQL via `DATABASE_URL`. | `backend/data/sentrihome.db` |
| **Computer Vision** | **OpenCV (`opencv-python-headless`)** | `5.1.0` | Industry-standard computer vision engine. Built-in `cv2.FaceDetectorYN` and `cv2.FaceRecognizerSF` provide pre-optimized C++ inference via OpenCV DNN. | `backend/app/ml/face_engine.py`, `backend/app/ml/liveness.py` |
| **AI/ML Models** | **YuNet & SFace (ONNX)** | `2023mar` / `2021dec` | State-of-the-art lightweight CNNs from OpenCV Zoo. YuNet runs in ~10–15ms on CPU; SFace extracts compact 128-D normalized embeddings. | `backend/app/ml/models/` |
| **Data Validation** | **Pydantic** | `^2.10` | Strict type safety, input serialization, and runtime schema enforcement. | `backend/app/schemas/` |
| **Authentication** | **PyJWT & Passlib (Bcrypt)** | `JWT 2.9`, `Bcrypt 4.2` | Stateless, cryptographic access tokens (HS256) combined with adaptive salted password hashing. | `backend/app/core/auth.py`, `backend/app/routers/auth.py` |
| **Real-Time Push** | **FastAPI WebSockets** | Native | Low-latency, bidirectional full-duplex communication for immediate gate state synchronization and security alerts. | `backend/app/routers/ws.py`, `backend/app/core/notifications.py` |
| **HTTP Client** | **HTTPX** | `^0.28` | Asynchronous non-blocking HTTP client utilized for external Telegram Bot API alert dispatches. | `backend/app/core/notifications.py` |
| **Testing** | **Pytest & Pytest-Asyncio** | `^8.3` | Robust automated unit and integration test runner with fixtures. | `backend/tests/` |
| **Frontend Framework** | **React** | `19.3.1` | Modern declarative component architecture utilizing functional hooks (`useState`, `useEffect`, `useCallback`, `useRef`). | `frontend/src/` |
| **Build Tool** | **Vite** | `8.3.8` | Ultra-fast Hot Module Replacement (HMR) and optimized Rollup production asset bundling. | `frontend/vite.config.js` |
| **Styling** | **Tailwind CSS** | `4.3.5` | Modern utility-first CSS framework configured via modern `@theme` variables for consistent responsive dark-mode aesthetics. | `frontend/src/styles/index.css` |
| **Icons** | **Lucide React** | `^1.16` | Clean, lightweight, consistent SVG iconography for all system states and navigation actions. | Used across all frontend components |

---

## 3. System Architecture

SentriHome is structured around a decoupled Client-Server architecture with an asynchronous Edge Machine Learning pipeline.

```mermaid
flowchart TB
    subgraph Client ["Client Browser (React 19 SPA)"]
        UI["Modern Responsive UI\n(Tailwind CSS v4)"]
        WebcamStream["WebRTC / HTML5 Video\nFrame Grabber"]
        WSClient["WebSocket Client\n(Auto-reconnect & Heartbeat)"]
        State["State Management\n(AuthContext & WebSocketContext)"]
    end

    subgraph Gateway ["FastAPI ASGI Application"]
        Router["API Router & Endpoints\n(/api/recognition, /api/gate, etc.)"]
        AuthMiddleware["JWT Authentication\n& Role Verification"]
        WSManager["WebSocket Notification Dispatcher\n(Active Client Broadcast)"]
        StaticServer["Production SPA Static File Handler\n(FastAPI StaticFiles)"]
    end

    subgraph CoreEngine ["Core Business & ML Pipeline"]
        FaceEng["FaceEngine (OpenCV DNN)\nYuNet Detection + SFace Embeddings"]
        LivenessEng["LivenessDetector\n(Laplacian + Skin + FFT + Landmarks)"]
        GateCtrl["Virtual Gate Controller\n(Async State Machine & Auto-Relock)"]
        CooldownMgr["Cooldown & Anti-Flood Manager\n(Event Deduplication)"]
    end

    subgraph Storage ["Persistence & External Services"]
        DB[(SQLite / SQLAlchemy\nPersons, Faces, Logs, Settings)]
        FileStore[("Local Disk Media Storage\n/backend/data/faces & visitors")]
        TelegramAPI["Telegram Bot API\n(Async Alerts)"]
    end

    WebcamStream -->|Base64 JPEG Frame (1-2 FPS)| Router
    UI -->|REST API Calls (Bearer Token)| Router
    Router --> AuthMiddleware
    WSClient <-->|Full-Duplex Events / Ping-Pong| WSManager

    Router --> FaceEng
    Router --> LivenessEng
    FaceEng --> CooldownMgr
    CooldownMgr --> GateCtrl
    GateCtrl --> WSManager
    WSManager --> TelegramAPI

    FaceEng --> DB
    Router --> DB
    Router --> FileStore
```

### Component Interaction Flow:
1. **Video Ingestion**: The browser captures camera frames via WebRTC `getUserMedia()`, scales them to standard canvas dimensions (640x480 or 1280x720), and dispatches JPEG-compressed base64 payloads to `/api/recognition/analyze-frame`.
2. **Detection & Liveness**: The backend decodes the image into an OpenCV BGR matrix. YuNet detects all faces in the frame. For each face, the `LivenessDetector` calculates texture sharpness, skin chrominance ratios, and Fourier frequency distributions.
3. **Feature Extraction & Matching**: SFace crops and aligns the face according to five facial landmarks (eyes, nose, mouth corners) and computes a 128-dimensional float32 embedding. This embedding is matched against all enrolled faces in SQLite using cosine similarity.
4. **Access Arbitration**:
   - If recognized as an **Authorized Person** and liveness passes, the `GateController` unlocks the virtual gate for $N$ seconds, saves an audit log, and notifies all connected clients via WebSockets.
   - If recognized as **Unauthorized** or failing liveness, the gate remains locked, and repeated attempts trigger a `SUSPICIOUS_ATTEMPT` alert.
   - If **Unknown**, a `VisitorEvent` is created with status `PENDING`, changing the gate state to `PENDING_APPROVAL` until an administrator approves or denies access.

---

## 4. Project Structure & File Responsibilities

```
SentriHome/
├── backend/
│   ├── app/
│   │   ├── core/
│   │   │   ├── auth.py              # JWT token generation, verification, and bcrypt hashing
│   │   │   ├── cooldown.py          # Anti-flood event deduplication & suspicious attempt tracking
│   │   │   ├── gate_controller.py   # Gate state machine (LOCKED, OPEN, PENDING) with async auto-relock
│   │   │   └── notifications.py     # WebSocket client broadcasting & async Telegram push alerts
│   │   ├── ml/
│   │   │   ├── models/              # Downloaded ONNX model binaries (YuNet & SFace)
│   │   │   ├── face_engine.py       # OpenCV DNN wrapper: YuNet detection, SFace embeddings, cosine matching
│   │   │   ├── liveness.py          # Passive multi-cue liveness detector (Laplacian, YCrCb, FFT, landmarks)
│   │   │   └── model_loader.py      # Automated model download and disk verification utility
│   │   ├── models/                  # SQLAlchemy ORM Database Table Definitions
│   │   │   ├── access_log.py        # access_logs table model
│   │   │   ├── face_sample.py       # face_samples table (stores 128D embedding JSON & image path)
│   │   │   ├── person.py            # persons table (authorized residents & guest definitions)
│   │   │   ├── system_setting.py    # system_settings dynamic configuration key-value store
│   │   │   ├── user.py              # users table (admin authentication credentials)
│   │   │   └── visitor_event.py     # visitor_events table (pending visitor requests)
│   │   ├── routers/                 # FastAPI REST Endpoints & Route Controllers
│   │   │   ├── auth.py              # /api/auth (login, current user info, logout)
│   │   │   ├── dashboard.py         # /api/dashboard (aggregated KPI statistics & recent activity)
│   │   │   ├── gate.py              # /api/gate (status, manual open/lock overrides)
│   │   │   ├── history.py           # /api/history (paginated logs, search filtering, CSV export)
│   │   │   ├── persons.py           # /api/persons (enrollment with consent, editing, cascade deletion)
│   │   │   ├── recognition.py       # /api/recognition (frame analysis, sample quality checks)
│   │   │   ├── settings.py          # /api/settings (runtime threshold & gate duration updates)
│   │   │   ├── visitors.py          # /api/visitors (triage pending visitors, approve/reject/grant)
│   │   │   └── ws.py                # /api/ws (persistent WebSocket connection & ping/pong handler)
│   │   ├── schemas/                 # Pydantic v2 validation models for request/response bodies
│   │   ├── utils/
│   │   │   └── file_storage.py      # Image decoding, directory management, and file persistence
│   │   ├── config.py                # Global settings, paths, environment variable parsing
│   │   ├── database.py              # SQLAlchemy engine, session maker, declarative Base
│   │   └── main.py                  # FastAPI application factory, middleware, lifecycle, static serving
│   ├── data/                        # SQLite DB (sentrihome.db) and persistent image folders
│   ├── tests/                       # Automated pytest suite (22 tests covering all modules)
│   └── requirements.txt             # Python backend dependencies
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AlertToasts.jsx      # Global floating security alert notifications
│   │   │   ├── GateControlWidget.jsx# Interactive virtual gate status card with live countdown
│   │   │   ├── Modal.jsx            # Accessible reusable modal dialog
│   │   │   └── Navbar.jsx           # Responsive desktop & mobile navigation header with status pills
│   │   ├── contexts/
│   │   │   ├── AuthContext.jsx      # JWT persistence, login/logout state management
│   │   │   └── WebSocketContext.jsx # WebSocket connection, reconnect backoff, message broadcasting
│   │   ├── pages/
│   │   │   ├── DashboardPage.jsx    # Overview KPI metrics, quick actions, and recent activity
│   │   │   ├── HistoryPage.jsx      # Audit trail table with filters, search, and CSV export
│   │   │   ├── LiveMonitorPage.jsx  # Real-time webcam feed, HUD bounding boxes, recognition overlay
│   │   │   ├── LoginPage.jsx        # Admin credential login interface
│   │   │   ├── PersonsPage.jsx      # Person directory, photo capture enrollment modal, consent checkbox
│   │   │   ├── SettingsPage.jsx     # Dynamic system settings (similarity threshold, gate timers, etc.)
│   │   │   └── VisitorsPage.jsx     # Pending unknown visitor triage cards with approve/reject actions
│   │   ├── services/
│   │   │   └── api.js               # Centralized Fetch API client with Bearer token injection
│   │   ├── styles/
│   │   │   └── index.css            # Tailwind CSS v4 directives, custom animations, dark-theme rules
│   │   ├── App.jsx                  # React Router configuration and protected route guards
│   │   └── main.jsx                 # React root initialization
│   ├── index.html                   # HTML5 template
│   ├── package.json                 # Frontend dependencies (React 19, Lucide, Tailwind v4)
│   └── vite.config.js               # Vite build tool and development proxy configuration
├── SentriHome_Complete_Project_Guide.md
└── SentriHome_Presentation_and_Viva.md
```

---

## 5. Frontend Architecture & Implementation

### 5.1 React 19 State Management & Routing
The frontend is built using **React 19** with client-side routing managed by **React Router DOM v7**. State is managed cleanly using React Contexts without unnecessary external state stores like Redux:

- `AuthContext`: Manages user authentication tokens, user profile metadata, and auto-logout on HTTP 401 Unauthorized responses. Tokens are persisted in browser `localStorage`.
- `WebSocketContext`: Maintains a persistent WebSocket connection to `ws://<host>/api/ws`. It includes an exponential backoff reconnection loop (1s up to 10s), responds to server keepalive pings with `pong`, and distributes real-time events (`GATE_STATUS`, `ALERT`) to listening components.

### 5.2 Key Components & UI Highlights
1. **Live Monitor (`LiveMonitorPage.jsx`)**:
   - Streams local camera frames using `navigator.mediaDevices.getUserMedia`.
   - Captures frames at 1–2 FPS onto a hidden off-screen canvas and sends base64 JPEG blobs to `/api/recognition/analyze-frame`.
   - Renders a synchronized HUD canvas directly on top of the live video. Because the webcam video is mirrored for a natural self-view, the HUD mathematically transforms bounding box coordinates (`width - (x + w)`) while keeping text labels rendered naturally left-to-right.
   - Displays real-time bounding boxes color-coded by access status:
     - 🟢 **Green**: Authorized resident with verified liveness.
     - 🔴 **Red**: Unauthorized person or failed liveness check.
     - 🟡 **Amber**: Unknown visitor awaiting approval.
   - Includes a fallback **Image Upload Test Mode**, allowing users without webcams to upload static portrait photos and observe full AI detection, liveness analysis, and gate actions.

2. **Interactive Gate Widget (`GateControlWidget.jsx`)**:
   - Visualizes the gate status: `LOCKED` (crimson), `OPEN` (emerald), or `PENDING_APPROVAL` (amber).
   - When the gate is open, an SVG circular progress meter and live timer count down the remaining seconds until automatic relocking.
   - Provides manual override buttons: **"Open Gate (5s)"** and **"Emergency Lock"**.

3. **Person Enrollment & Consent Modal (`PersonsPage.jsx`)**:
   - Allows administrators to register residents or authorized staff.
   - Captures high-resolution facial images directly from the webcam or via file upload.
   - Before submission, calls `/api/recognition/sample-check` to verify that exactly one clear face is present in the frame.
   - Enforces an explicit legal consent toggle: *"I confirm this person has given explicit consent to have their biometric facial geometry recorded for access control purposes."*

4. **History & CSV Export (`HistoryPage.jsx`)**:
   - Displays an audit log table with columns: Timestamp, Person Name, Event Type, Outcome, Cosine Similarity, Liveness Score, and Gate Action.
   - Includes real-time search filtering by name and event type dropdowns.
   - Provides an authenticated **"Export CSV"** button that downloads the full audit history directly into spreadsheet software.

---

## 6. Backend API & Core Engine Implementation

### 6.1 Authentication & Authorization (`backend/app/core/auth.py`)
- Administrators authenticate via `/api/auth/login` using standard OAuth2 password request forms (`username` and `password`).
- Passwords are encrypted using **Bcrypt** adaptive hashing with salt rounds.
- Upon successful authentication, the server generates an encrypted **JSON Web Token (JWT)** signed with `HS256`, containing the admin's user ID, username, and expiration timestamp (default: 24 hours).
- Protected API endpoints use FastAPI dependency injection (`Depends(get_current_active_user)`) to extract, cryptographically verify, and enforce access permissions.

### 6.2 Anti-Flood & Cooldown Manager (`backend/app/core/cooldown.py`)
In live video streaming, a person standing in front of a camera generates 30 frames per second. Without rate limiting, the backend would trigger 30 database writes, gate activations, and notifications every second.
- The `CooldownManager` maintains an in-memory dictionary of recent events keyed by category and identifier (e.g., `("recognition", "person_1")`).
- A configurable cooldown interval (default: `15 seconds`) suppresses duplicate event logging and prevents gate spamming while a resident is walking through the door.
- If an unauthorized person is repeatedly detected, the `register_suspicious_attempt()` method detects 3 or more failed attempts within 60 seconds and elevates the alert to `SUSPICIOUS_ATTEMPT` with high-priority notifications.

### 6.3 Virtual Gate State Controller (`backend/app/core/gate_controller.py`)
The virtual gate behaves as an asynchronous finite state machine:

```mermaid
stateDiagram-v2
    [*] --> LOCKED
    LOCKED --> OPEN : Authorized Recognition / Manual Override
    LOCKED --> PENDING_APPROVAL : Unknown Visitor Detected
    OPEN --> LOCKED : Auto-Relock Timer Expires (asyncio.sleep)
    OPEN --> LOCKED : Emergency Manual Lock
    PENDING_APPROVAL --> OPEN : Admin Approves Visitor
    PENDING_APPROVAL --> LOCKED : Admin Rejects / Request Expires (120s)
```

- When triggered to open, the gate transitions to `GateState.OPEN`, records the timestamp, and launches an asynchronous background task `asyncio.create_task(self._auto_relock_worker(duration))`.
- If a manual lock is issued while the timer is running, `relock_task.cancel()` safely stops the background worker to avoid race conditions.
- Every state change automatically broadcasts an updated status payload to all connected clients over WebSockets.

---

## 7. Database Architecture & Schema Design

SentriHome uses SQLite with SQLAlchemy ORM. The relational schema is structured as follows:

```mermaid
erDiagram
    USERS ||--o{ ACCESS_LOGS : "audited by"
    PERSONS ||--o{ FACE_SAMPLES : "has many"
    PERSONS ||--o{ ACCESS_LOGS : "associated with"
    
    USERS {
        int id PK
        string username UK
        string hashed_password
        string full_name
        string role
        boolean is_active
        datetime created_at
    }

    PERSONS {
        int id PK
        string name
        string role_notes
        boolean is_authorized
        boolean consent_given
        datetime created_at
        datetime updated_at
    }

    FACE_SAMPLES {
        int id PK
        int person_id FK
        string image_path
        text embedding_json
        float quality_score
        datetime created_at
    }

    VISITOR_EVENTS {
        int id PK
        string photo_path
        datetime timestamp
        string status
        float similarity_score
        string handled_by
        datetime handled_at
        datetime expires_at
        text notes
    }

    ACCESS_LOGS {
        int id PK
        datetime timestamp
        string event_type
        int person_id FK
        string person_name
        string outcome
        float similarity_score
        boolean liveness_passed
        float liveness_score
        string gate_action
        string photo_path
        string admin_user
        text details
    }

    SYSTEM_SETTINGS {
        int id PK
        string key UK
        text value
        string description
        datetime updated_at
    }
```

### Table Definitions & Primary Columns:
1. `users`: Stores administrator login credentials and account status.
2. `persons`: Stores enrolled individuals (residents, authorized personnel, or blacklisted persons) along with their affirmative consent record.
3. `face_samples`: Stores the cropped reference face image path and the serialized 128-dimensional floating point embedding vector (`embedding_json`). Uses `ondelete="CASCADE"` linked to `persons.id`.
4. `visitor_events`: Tracks unknown individuals awaiting entry. Tracks the visitor's snapshot, creation timestamp, expiration timestamp (default: 120 seconds), and administrator resolution (`PENDING`, `APPROVED`, `REJECTED`, `EXPIRED`).
5. `access_logs`: The permanent, unmodifiable audit log recording every recognition attempt, gate operation, and security warning.
6. `system_settings`: Key-value store allowing dynamic runtime adjustment of similarity thresholds, gate duration, cooldown timers, and Telegram bot keys without server restarts.

---

## 8. Machine Learning Pipeline: YuNet & SFace

SentriHome utilizes the official OpenCV Zoo deep learning models, loaded directly into memory via OpenCV's high-performance DNN module.

### 8.1 Face Detection: YuNet (`face_detection_yunet_2023mar.onnx`)
YuNet is a state-of-the-art lightweight convolutional face detector designed specifically for high-speed edge devices.
- **Input Size**: Dynamically resized to match the incoming frame dimensions (e.g., $640 \times 480$).
- **Score Threshold**: Configured at `0.50` (or `0.60` during sample checking) to filter out false-positive detections.
- **NMS (Non-Maximum Suppression) Threshold**: Set to `0.30` to eliminate overlapping bounding box proposals.
- **Output Format**: For each detected face, YuNet outputs a 15-element vector:
  $$\text{Detection} = [x, y, w, h, x_{re}, y_{re}, x_{le}, y_{le}, x_{nt}, y_{nt}, x_{rcm}, y_{rcm}, x_{lcm}, y_{lcm}, \text{confidence}]$$
  where $(x, y, w, h)$ is the bounding box, followed by $(x, y)$ coordinates for the **Right Eye**, **Left Eye**, **Nose Tip**, **Right Mouth Corner**, and **Left Mouth Corner**, terminated by the detection confidence score.

### 8.2 Face Alignment & Feature Extraction: SFace (`face_recognition_sface_2021dec.onnx`)
Raw detected face bounding boxes vary in head tilt, scale, and rotation. Passing unaligned crops into a recognition network severely degrades accuracy.
1. **Geometric Alignment (`recognizer.alignCrop`)**: SFace performs a 2D affine transformation mapping the five YuNet facial landmarks onto standardized canonical coordinate positions. This aligns the eyes horizontally and normalizes facial scale.
2. **Feature Extraction (`recognizer.feature`)**: The aligned face image is passed through the SFace deep convolutional network, producing a compact **128-dimensional float32 embedding vector**:
   $$\vec{e} = [v_1, v_2, \dots, v_{128}]$$
3. **$L_2$ Normalization**: The vector is normalized to unit length so that $\|\vec{e}\|_2 = 1.0$:
   $$\hat{e} = \frac{\vec{e}}{\sqrt{\sum_{i=1}^{128} v_i^2}}$$

### 8.3 Similarity Metric: Cosine Similarity
Because SFace embeddings are $L_2$-normalized unit vectors, the cosine similarity between two face embeddings $\vec{A}$ and $\vec{B}$ equals their dot product:
$$\text{Cosine Similarity} = \cos(\theta) = \frac{\vec{A} \cdot \vec{B}}{\|\vec{A}\| \|\vec{B}\|} = \sum_{i=1}^{128} A_i \cdot B_i$$
- **Theoretical Range**: $[-1.0, 1.0]$ (where $1.0$ indicates identical facial geometry, $0.0$ indicates orthogonal/unrelated features, and $-1.0$ indicates opposite vectors).
- **Matching Threshold**: The recommended threshold for SFace is **$0.363$** to **$0.40$**. SentriHome defaults to **$0.40$** (tunable up to $0.85$ via Settings for high-security environments).
- If the highest similarity score across all enrolled persons is $\ge \text{threshold}$, the face is recognized as that person. Otherwise, the face is classified as `UNKNOWN`.

---

## 9. Liveness & Anti-Spoofing Detection Engine

To mitigate presentation attacks (such as someone holding up a smartphone showing a resident's photo or presenting a printed color photo), SentriHome implements a CPU-efficient, passive multi-cue liveness detector (`backend/app/ml/liveness.py`):

```mermaid
flowchart LR
    Crop[Cropped Face Matrix] --> L1[1. Texture & Defocus\nLaplacian Variance > 45.0]
    Crop --> L2[2. Skin Chrominance\nYCrCb Color Ratio > 0.20]
    Crop --> L3[3. Screen Moiré Pattern\n2D FFT Frequency Ratio]
    Landmarks[5 Facial Landmarks] --> L4[4. Micro-Movement\nLandmark Variance across frames]
    
    L1 & L2 & L3 & L4 --> Decision{All Heuristics Pass?}
    Decision -->|Yes| Live[Status: LIVE]
    Decision -->|No| Spoof[Status: SPOOF / DENIED]
```

### Heuristic Analysis Cues:
1. **Laplacian Variance (Texture & Blur Analysis)**:
   $$\sigma^2 = \text{Var}\left(\nabla^2 I_{\text{gray}}\right)$$
   Printed photos and low-resolution digital screens exhibit high-frequency blur or unnatural smoothing. If $\sigma^2 < 45.0$, the sample fails the texture check.
2. **Skin Chrominance Verification in YCrCb Space**:
   The cropped face is converted to the YCrCb color space. Natural human skin across all ethnicities clusters within defined chromatic boundaries ($133 \le \text{Cr} \le 173$ and $77 \le \text{Cb} \le 127$). If the percentage of valid skin pixels within the face bounding box is $< 20\%$, the sample is flagged as an unnatural color reproduction (common in backlit screens or black-and-white prints).
3. **High-Frequency 2D Fourier Spectrum Analysis (Moiré Detection)**:
   A 2D Fast Fourier Transform ($\text{FFT}$) transforms the grayscale face image into the frequency domain. Digital smartphone and tablet displays emit periodic pixel-grid interference (moiré patterns) that create unnatural energy spikes in the high-frequency quadrants relative to low frequencies.
4. **Landmark Micro-Movement Tracking**:
   The engine tracks the standard deviation of landmark coordinates across consecutive frames for the same subject. A completely static, frozen landmark position over multiple frames suggests a held-up printed cardboard image.

> [!WARNING]
> **Implementation Limitation**: This lightweight passive liveness approach provides effective, CPU-friendly protection against basic printed photos and standard smartphone replays. However, it is **not** an infrared depth sensor or stereoscopic 3D camera. It cannot defeat sophisticated 3D silicone masks or deepfake video injection feeds. In high-risk installations, physical hardware RGB-D sensors should complement software heuristics.

---

## 10. WebSockets & Real-Time Virtual Gate Protocol

SentriHome uses persistent WebSockets (`/api/ws`) to ensure instantaneous communication between the server and all client dashboards.

### 10.1 Protocol Message Specification
All WebSocket messages are transmitted as standardized JSON payloads containing `type`, `data`, and a UTC ISO `timestamp`:

#### 1. Gate Status Message (`GATE_STATUS`)
Broadcast whenever the gate state transitions (`LOCKED`, `OPEN`, `PENDING_APPROVAL`):
```json
{
  "type": "GATE_STATUS",
  "data": {
    "state": "OPEN",
    "reason": "Authorized face recognition (Score: 0.742)",
    "opened_at": 1732968400.15,
    "remaining_seconds": 5,
    "auto_relock_in": 5,
    "last_trigger_by": "John Doe"
  },
  "timestamp": "2026-11-30T06:33:20.150Z"
}
```

#### 2. Security Alert Message (`ALERT`)
Broadcast when notable security events occur (access granted, access denied, unknown visitor waiting, repeated suspicious attempts):
```json
{
  "type": "ALERT",
  "data": {
    "event_type": "VISITOR_PENDING",
    "title": "Unknown Visitor Detected",
    "message": "An unknown visitor is waiting at the virtual gate. Pending approval.",
    "severity": "warning",
    "timestamp": "2026-11-30T06:33:25.000Z",
    "visitor_id": 4,
    "photo_url": "/media/visitors/visitor_4_1732968405.jpg"
  },
  "timestamp": "2026-11-30T06:33:25.000Z"
}
```

#### 3. Client Heartbeat Ping/Pong
To maintain NAT firewall mappings and detect dropped connections, the client sends `{"type": "ping"}` every 30 seconds; the server responds with `{"type": "pong"}`.

---

## 11. End-to-End Feature Workflows

### 11.1 Resident Enrollment Workflow
```mermaid
sequenceDiagram
    autonumber
    actor Admin
    participant Frontend as React Frontend
    participant API as FastAPI (/api/persons)
    participant ML as FaceEngine (YuNet/SFace)
    participant DB as SQLite DB
    participant Disk as Local Storage

    Admin->>Frontend: Fills Name, Role, checks Biometric Consent
    Admin->>Frontend: Clicks "Capture Photo" from Webcam
    Frontend->>API: POST /api/recognition/sample-check (Base64)
    API->>ML: Detect face & verify single clear subject
    ML-->>API: 1 Face Detected (Quality OK)
    API-->>Frontend: Sample validation PASS
    Admin->>Frontend: Clicks "Enroll Person"
    Frontend->>API: POST /api/persons/ (Multipart: Name, Consent, Image)
    API->>ML: Extract 128D SFace Embedding
    API->>Disk: Save image to /media/faces/person_X.jpg
    API->>DB: INSERT into persons (name, consent_given=True)
    API->>DB: INSERT into face_samples (embedding_json, image_path)
    DB-->>API: Commit successful
    API-->>Frontend: HTTP 201 Created (Person & Sample)
    Frontend->>Admin: Displays Success Toast & updates directory
```

### 11.2 Real-Time Recognition & Gate Entry Workflow
```mermaid
sequenceDiagram
    autonumber
    actor Resident
    participant Camera as Live Monitor Page
    participant API as FastAPI (/api/recognition)
    participant ML as FaceEngine & Liveness
    participant Gate as GateController
    participant WS as WebSocket Clients

    Resident->>Camera: Stands in front of camera
    Camera->>API: POST /api/recognition/analyze-frame (JPEG Base64)
    API->>ML: Detect face (YuNet)
    ML-->>API: Bounding box + 5 landmarks
    API->>ML: Run Liveness checks (Laplacian, YCrCb, FFT)
    ML-->>API: Liveness = PASS (Score: 0.88)
    API->>ML: Extract SFace Embedding & match against DB
    ML-->>API: Match = "John Doe" (Cosine Score: 0.76 >= 0.40)
    API->>Gate: open_gate(triggered_by="John Doe", duration=5s)
    Gate->>WS: Broadcast GATE_STATUS (state: OPEN, remaining: 5s)
    Gate->>Gate: Launch asyncio.sleep(5) background task
    WS-->>Camera: Visual HUD turns GREEN ("John Doe - AUTHORIZED")
    Note over Gate: 5 seconds elapse...
    Gate->>Gate: Timer completes -> lock_gate()
    Gate->>WS: Broadcast GATE_STATUS (state: LOCKED)
    WS-->>Camera: Gate UI reflects LOCKED
```

### 11.3 Unknown Visitor Triage Workflow
1. An unknown person approaches the camera.
2. The AI engine detects the face, verifies liveness, but finds no matching embedding above the $0.40$ threshold in the enrolled database.
3. The system saves the snapshot to `/media/visitors/` and inserts a record into `visitor_events` with status `PENDING` and an expiration time of $T + 120\text{s}$.
4. The virtual gate status transitions to `PENDING_APPROVAL`.
5. A `VISITOR_PENDING` alert is pushed via WebSockets to all connected admin dashboards and dispatched to Telegram (if configured).
6. The administrator navigates to the **Visitors Page**, reviews the captured photo, and clicks:
   - **"Approve & Unlock"**: The backend updates the visitor status to `APPROVED`, records the admin's name, opens the gate for 5 seconds, and logs the event.
   - **"Reject"**: The backend updates the visitor status to `REJECTED`, resets the gate to `LOCKED`, and logs the denial.

---

## 12. Security, Privacy & Biometric Data Handling

### 12.1 Explicit Consent & Ethical Biometrics
Biometric facial templates are sensitive personal data under modern privacy frameworks (GDPR Article 9, CCPA, BIPA). SentriHome enforces key safeguards:
- **Affirmative Consent Requirement**: The `persons` table requires a non-nullable `consent_given` boolean. The frontend modal strictly requires the administrator to confirm legal consent before the API accepts the enrollment payload.
- **Cascade Deletion**: When an administrator deletes an enrolled person:
  1. The database cascades the deletion to all associated `face_samples` records.
  2. The backend filesystem handler immediately deletes the physical image files on disk (`/media/faces/person_*.jpg`).
  3. No residual face embeddings or biometric geometry remain in memory or storage.

### 12.2 Defense-in-Depth Implementation Checklist

| Security Domain | Measure Implemented | Implementation File |
| :--- | :--- | :--- |
| **Authentication** | Passwords hashed with Bcrypt (adaptive work factor); JWT tokens with expiration. | `backend/app/core/auth.py` |
| **Credential Safety** | Environment variable overrides (`SENTRI_SECRET_KEY`, `ADMIN_PASS`) preventing hardcoded secrets. | `backend/app/config.py` |
| **Input Sanitization** | Pydantic schema validation preventing injection attacks; image decoding limits. | `backend/app/schemas/` |
| **Route Protection** | FastAPI dependency injection enforcing valid Bearer tokens on all administrative mutations. | `backend/app/routers/` |
| **Denial of Service** | Cooldown manager suppressing recognition floods and duplicate trigger loops. | `backend/app/core/cooldown.py` |
| **Data Isolation** | Static file handler prevents directory traversal attacks outside `/media/`. | `backend/app/main.py` |

---

## 13. Development Journey & Real Debugging History

During the development, audit, and refinement of SentriHome, twelve critical engineering challenges were systematically diagnosed and resolved:

```carousel
### 1. Test Suite Module Resolution
**Problem**: Running `pytest backend/tests` failed immediately with `ModuleNotFoundError: No module named 'app'`.  
**Root Cause**: Python's `sys.path` did not include the `backend/` directory when executed from the project root.  
**Resolution**: Standardized test execution with explicit environment path: `PYTHONPATH=backend venv/bin/pytest backend/tests`.
<!-- slide -->
### 2. Missing Virtual Environment Packages
**Problem**: Virtual environment was uninitialized or missing required packages (`fastapi`, `opencv-python-headless`, `sqlalchemy`, etc.).  
**Resolution**: Fully provisioned the environment using `venv/bin/pip install -r backend/requirements.txt`, verifying binary compatibility on Ubuntu Linux.
<!-- slide -->
### 3. SPA Catch-All Route Masking 404s
**Problem**: The FastAPI frontend catch-all route `/{full_path:path}` returned `200 OK` (serving `index.html`) for non-existent `/api/*` endpoints, causing silent JSON parsing errors in the browser.  
**Resolution**: Modified `main.py` to inspect `full_path`; if it starts with `api/` or `media/`, it yields a proper JSON `404 Not Found` rather than `index.html`.
<!-- slide -->
### 4. Tailwind CSS v4 Build Directive Conflicts
**Problem**: Legacy `@layer base` syntax and custom animation classes (`animate-fadeIn`, arbitrary radial gradients) failed compilation in Tailwind CSS v4.  
**Resolution**: Refactored `frontend/src/styles/index.css` using modern `@theme` variables (`--font-sans`, `--font-mono`), pure `@keyframes fadeIn`, and clean utility classes.
<!-- slide -->
### 5. Duplicate Navigation Drawer in Navbar
**Problem**: `Navbar.jsx` rendered both desktop navigation links and an always-visible mobile navigation drawer simultaneously, cluttering mobile viewports.  
**Resolution**: Replaced the duplicate markup with a responsive layout: desktop nav on `lg+` viewports and a clean hamburger drawer toggle for small screens.
<!-- slide -->
### 6. Gate State Enum Mismatch
**Problem**: The backend emitted `GateState.OPEN = "OPEN"`, but frontend components were checking for `"UNLOCKED"`. As a result, gate unlocking was visually ignored in the UI.  
**Resolution**: Standardized state recognition across `Navbar.jsx` and `GateControlWidget.jsx` to recognize `"OPEN"`, `"UNLOCKED"`, and `"PENDING_APPROVAL"`.
<!-- slide -->
### 7. Webcam Frame Grabber Stalling
**Problem**: `LiveMonitorPage.jsx` checked `video.readyState !== 4` before grabbing frames, which stalled live WebRTC streams when network frame delivery fluctuated.  
**Resolution**: Updated the frame grabber condition to `!video.videoWidth || video.readyState < 2`, ensuring smooth frame extraction.
<!-- slide -->
### 8. Mirrored Canvas Coordinates & Backwards Text
**Problem**: The HUD overlay canvas used CSS `-scale-x-100` to mirror the camera view, which inadvertently caused person names and confidence text to render backwards.  
**Resolution**: Removed CSS mirroring on the overlay canvas and instead mathematically mirrored the bounding box $X$ coordinates ($w - (x + \text{width})$) in JavaScript so text remains legible left-to-right.
<!-- slide -->
### 9. Static Image Upload Test Frame Invisible
**Problem**: In fallback test mode, uploading a test image rendered it to an off-screen canvas, leaving the user with a blank viewport.  
**Resolution**: Rendered an explicit `<img>` element bound to `uploadedImageSrc` inside the viewport with aligned canvas overlay dimensions.
<!-- slide -->
### 10. CSV Audit Export 401 Unauthorized
**Problem**: The CSV download button used `window.open('/api/history/export')`, which lacked the `Authorization: Bearer <token>` header, resulting in HTTP 401 errors.  
**Resolution**: Implemented `api.exportHistoryCsv()` using authenticated `fetch()`, receiving the file as a Blob and triggering a programmatic client-side download.
<!-- slide -->
### 11. Toast Notification Mobile Overflow
**Problem**: Security toast alerts were clipped off the screen edge on mobile devices due to rigid right-hand positioning.  
**Resolution**: Updated positioning classes to `left-4 sm:left-auto right-4 sm:right-5 bottom-4 sm:bottom-5` with max-width constraints.
<!-- slide -->
### 12. Unclosed WebRTC MediaStream Leaks
**Problem**: Navigating away from `LiveMonitorPage` or `PersonsPage` left camera indicator LEDs active because the camera track was not stopped.  
**Resolution**: Added `useEffect` cleanup return functions that invoke `stream.getTracks().forEach(track => track.stop())` on unmount.
```

---

## 14. Installation, Configuration & Execution Guide

### 14.1 Prerequisites (Ubuntu Linux)
Ensure your host machine has Python 3.10+, Node.js 18+, and standard build utilities installed:
```bash
sudo apt update
sudo apt install -y python3 python3-venv python3-pip nodejs npm libgl1 libglib2.0-0
```

### 14.2 Backend Setup
1. **Navigate to the project root**:
   ```bash
   cd "/home/amir/Semester projects/semester 5/ml/semester project/SentriHome"
   ```
2. **Create and activate the Python virtual environment**:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```
3. **Install Python dependencies**:
   ```bash
   pip install --upgrade pip
   pip install -r backend/requirements.txt
   ```
4. **Download and verify ONNX models**:
   The backend automatically downloads the YuNet and SFace ONNX models into `backend/app/ml/models/` upon first startup. To verify or download them manually:
   ```bash
   python -c "from app.ml.model_loader import ensure_models; print(ensure_models())"
   ```

### 14.3 Frontend Setup & Production Build
1. **Navigate to the frontend directory**:
   ```bash
   cd frontend
   npm install
   ```
2. **Build production assets**:
   ```bash
   npm run build
   ```
   This compiles and optimizes all React components, producing production bundles inside `frontend/dist/`.
3. **Return to project root**:
   ```bash
   cd ..
   ```

### 14.4 Running the Application
#### Mode A: Integrated Production Mode (Recommended)
FastAPI serves both the REST API, WebSockets, and the compiled React production frontend from a single port (`8000`):
```bash
source venv/bin/activate
PYTHONPATH=backend uvicorn app.main:app --host 0.0.0.0 --port 8000
```
Open your browser and navigate to: **`http://localhost:8000`**

#### Mode B: Development Mode (Hot Reloading)
- **Terminal 1 (Backend)**:
  ```bash
  source venv/bin/activate
  PYTHONPATH=backend uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
  ```
- **Terminal 2 (Frontend Vite Dev Server)**:
  ```bash
  cd frontend
  npm run dev
  ```
  Open your browser at the Vite URL: **`http://localhost:5173`** (Vite proxies `/api` and `/media` requests to port 8000).

### 14.5 Default Administrator Credentials
- **Username**: `admin`
- **Password**: `admin123`

---

## 15. Testing, Verification & Known Limitations

### 15.1 Automated Test Suite
SentriHome includes a comprehensive test suite in `backend/tests/` verifying all critical subsystems:
```bash
PYTHONPATH=backend venv/bin/pytest backend/tests -v
```

#### Test Execution Breakdown (22 Automated Tests):
- `test_auth.py` (4 tests): Tests password hashing, login token generation, invalid credentials rejection, and `/api/auth/me` profile retrieval.
- `test_face_engine.py` (5 tests): Tests model loading, face detection, embedding shape verification (128-D), cosine similarity calculation, and match threshold logic.
- `test_liveness.py` (3 tests): Tests Laplacian blur detection, skin chrominance filtering, and Fourier high-frequency moiré analysis.
- `test_gate.py` (3 tests): Tests gate state transitions, manual open/lock overrides, and asynchronous auto-relocking.
- `test_visitors.py` (3 tests): Tests visitor event creation, approval gate opening, and rejection handling.
- `test_history_csv.py` (2 tests): Tests audit log pagination, filtering, and RFC-4180 compliant CSV export generation.
- `test_dashboard.py` (1 test): Tests aggregated statistics calculation (total persons, today's entries, pending visitors).
- `test_privacy_deletion.py` (1 test): Tests cascading deletion of enrolled persons, ensuring associated face embeddings and disk photos are purged.

### 15.2 Feature Implementation Status Matrix

| Feature | Status | Implementation Details |
| :--- | :--- | :--- |
| **Face Detection (YuNet)** | `IMPLEMENTED` | Real-time C++ inference via OpenCV DNN, dynamic sizing, 5-point landmark extraction. |
| **Face Recognition (SFace)** | `IMPLEMENTED` | Landmark alignment, 128-D embedding extraction, cosine similarity matching. |
| **Passive Liveness Heuristics**| `IMPLEMENTED` | Laplacian variance texture check, YCrCb skin mask, Fourier moiré FFT. |
| **Virtual Gate State Machine** | `IMPLEMENTED` | Async state machine (`LOCKED`, `OPEN`, `PENDING`) with auto-relocking timer. |
| **Real-time WebSockets** | `IMPLEMENTED` | Full-duplex broadcasting of gate status, alerts, and ping/pong keepalives. |
| **Audit Logging & CSV Export** | `IMPLEMENTED` | Persistent SQLite access logs with date filters, search, and CSV export. |
| **Biometric Privacy & Consent**| `IMPLEMENTED` | Affirmative consent flag and cascade deletion of database records and disk images. |
| **Telegram Push Notifications**| `PARTIALLY IMPLEMENTED`| Code implemented in `notifications.py`; requires user to provide valid bot token & chat ID. |
| **3D Mask / Infrared Liveness** | `PLANNED` | Software heuristics detect basic 2D screens/prints; depth camera hardware is planned for future iterations. |
| **Multi-Camera Management** | `PLANNED` | Currently configured for single entrance monitoring; multi-camera RTSP ingestion is planned for v2.0. |

---
*End of Complete Project Guide.*
