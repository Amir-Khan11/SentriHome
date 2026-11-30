# SentriHome: University Presentation & Comprehensive Viva Defense Guide
**AI-Powered Smart Home Security & Virtual Gate Access Control System**

---

## 1. 30-Second Elevator Pitch

> "Good morning, respected professors. Our project is **SentriHome**, an AI-powered smart home security and access control system that replaces vulnerable physical keys and shared PINs with fast, touchless facial recognition. Running lightweight deep convolutional neural networks directly on CPU hardware, SentriHome detects faces using **YuNet**, extracts 128-dimensional biometric embeddings using **SFace**, verifies passive liveness to prevent photo spoofing, and operates an automated virtual gate with real-time WebSocket alerts and GDPR-compliant privacy protections. It bridges the gap between theoretical computer vision and a production-grade, full-stack security solution."

---

## 2. 1-Minute Executive Summary

> "Traditional residential security relies heavily on physical keys that get lost or stolen, and keypad PIN codes that get shared with couriers and contractors, leaving homeowners with zero real-time auditability. 
>
> SentriHome solves this through a unified, edge-compatible security platform. At its core, an incoming camera frame is analyzed in milliseconds: OpenCV's **YuNet** model detects faces and extracts five facial landmarks; our **Liveness Engine** checks texture blur, skin color ratios, and Fourier screen moiré patterns to prevent 2D photo attacks; and the **SFace** model generates a normalized 128-dimensional embedding compared against enrolled residents using cosine similarity.
>
> If an authorized resident is recognized, our asynchronous virtual gate automatically unlocks with a programmable auto-relocking countdown. If an unknown visitor arrives, the system captures a photo snapshot, alerts the homeowner in real-time over WebSockets, and allows one-click remote approval or rejection. Everything is secured with JWT authentication, rate-limiting cooldown managers, and cascading privacy-first data deletion."

---

## 3. 3-to-5-Minute Spoken Presentation Script

*Tip for delivery: Speak calmly, maintain eye contact with the evaluators, and pause briefly after introducing technical terms.*

---

**[Slide 1: Title & Introduction]**  
"Respected evaluators and teachers, good morning. Today, I am proud to present **SentriHome**, our semester project in Machine Learning and Software Engineering. 

SentriHome is an intelligent, edge-compatible facial recognition access control system designed to provide modern residential properties and private facilities with touchless, secure, and auditable physical entry."

**[Slide 2: The Core Problem]**  
"Let us begin with why traditional access control fails. Mechanical keys can be duplicated in five minutes. Keypad PIN numbers are routinely texted to delivery drivers or neighbors, destroying perimeter security. Furthermore, when an incident occurs, traditional locks provide no digital paper trail—you cannot tell who entered your home or who attempted to enter. 

Commercial smart doorbells exist, but many are closed cloud ecosystems with high monthly subscription fees, significant latency, and privacy vulnerabilities where biometric video feeds are transmitted to remote third-party servers. We wanted an edge-compatible system that runs entirely on local consumer hardware without requiring expensive GPUs."

**[Slide 3: System Architecture & Technology Stack]**  
"To achieve this, we architected SentriHome using high-performance modern technologies:
- On the backend, we chose **FastAPI** on Python 3.12, running on an asynchronous Uvicorn ASGI server. FastAPI gives us high concurrency, automated Pydantic data validation, and native WebSocket support.
- For our database, we used **SQLite** with **SQLAlchemy ORM**, which provides a zero-maintenance local footprint ideal for edge devices like micro-servers or single-board computers, while easily scaling to PostgreSQL.
- For the user interface, we engineered a single-page application in **React 19** styled with **Tailwind CSS v4**, providing a dark-mode dashboard with instant HUD overlays and live gate timers.
- Communication between client and server uses two channels: REST APIs for stateful mutations, and persistent full-duplex **WebSockets** for sub-second gate synchronization and instant security alerts."

**[Slide 4: The Machine Learning Pipeline]**  
"Now, let us examine the heart of the project: the Machine Learning pipeline. Rather than relying on heavy, slow deep learning frameworks, we integrated optimized ONNX models through OpenCV's DNN module:
1. First, **Face Detection with YuNet**: YuNet is an ultra-fast, lightweight CNN that locates faces and outputs bounding boxes along with five landmark coordinates—two eyes, nose tip, and two mouth corners. It processes a frame in just 10 to 15 milliseconds on a standard CPU.
2. Second, **Passive Anti-Spoofing & Liveness**: A common failure of basic vision systems is presentation spoofing—someone holding up a printed photo or smartphone screen. Our liveness engine evaluates Laplacian variance for defocus blur, YCrCb color space distribution for natural skin chrominance, and 2D Fourier transforms to detect screen moiré patterns.
3. Third, **Alignment and Feature Extraction with SFace**: Passing unaligned faces into deep networks causes severe misclassification. SFace uses an affine transformation based on YuNet's five landmarks to align the face canonically, then passes it through a deep CNN to extract a 128-dimensional normalized floating-point embedding vector.
4. Finally, **Cosine Similarity Matching**: We compute the dot product between the live embedding and enrolled resident vectors. If the similarity meets or exceeds our strict threshold of 0.40, access is granted."

**[Slide 5: Key Features & Virtual Gate Controller]**  
"SentriHome provides several standout functional features:
- **Asynchronous Virtual Gate**: We modeled a hardware barrier using an asynchronous state machine (`LOCKED`, `OPEN`, `PENDING_APPROVAL`). When unlocked, a background asyncio worker manages an automatic relocking timer, counting down from 5 seconds before securing the gate again.
- **Unknown Visitor Triage**: If an unknown face appears, the system captures a photo, logs a pending visitor event with a 120-second expiration, switches the gate to pending, and notifies the administrator. The admin can click 'Approve & Unlock' or 'Reject' from their phone or browser.
- **Biometric Privacy Compliance**: We strictly adhere to privacy regulations like GDPR. Enrolling a resident requires an affirmative consent confirmation. If a person is deleted, cascading hooks automatically wipe their face samples from the database and permanently purge their reference photos from the disk."

**[Slide 6: Conclusion]**  
"In conclusion, SentriHome demonstrates that robust, production-ready biometric security does not require massive cloud infrastructure or expensive graphics cards. By combining efficient deep learning models with modern asynchronous web technologies, we have created a functional, secure, and privacy-first access control platform. 

We would now like to demonstrate the live application. Thank you."

---

## 4. Recommended Live Demonstration Sequence

Follow this step-by-step sequence during your evaluation. It takes about 2 to 3 minutes and showcases all major features without awkward pauses:

| Step | Action to Perform on Screen | What to Say to Evaluators | What the System Does Behind the Scenes |
| :---: | :--- | :--- | :--- |
| **1** | Open browser to `http://localhost:8000`. Log in with `admin` / `admin123`. | *"We log into SentriHome using secure JWT authentication. The admin credentials are encrypted with Bcrypt."* | Authenticates via `/api/auth/login`, receives JWT, stores in `localStorage`, redirects to Dashboard. |
| **2** | Point out the **Dashboard Page** statistics (Total Enrolled, Today's Entries, Virtual Gate Status). | *"Here on the Dashboard, we see real-time KPI metrics and the current status of the Virtual Gate."* | Fetches `/api/dashboard/stats`, verifies active WebSocket connection indicator in Navbar. |
| **3** | Navigate to the **Persons Page**. Show the enrolled resident directory. | *"In the Persons directory, administrators manage authorized residents and their legal biometric consent."* | Queries `/api/persons/`, rendering cards showing authorization badges and consent timestamps. |
| **4** | Click **"Enroll New Person"**. Type a name (e.g., 'Test Resident'), check the **Biometric Consent** box, and click **"Capture Photo"**. | *"Notice our ethical privacy design: the system requires affirmative legal consent before any biometric geometry is recorded."* | WebRTC stream starts; clicking capture calls `/api/recognition/sample-check` to confirm exactly one face is visible. |
| **5** | Click **"Enroll Person"**. Point out the success toast and newly added card. | *"The server extracts the 128-D SFace embedding, saves the record, and stores the image locally."* | Multipart POST to `/api/persons/`, SFace processes embedding, commits to SQLite, emits success toast. |
| **6** | Navigate to the **Live Monitor Page**. Allow webcam access (or upload a portrait photo). | *"Now we demonstrate real-time face recognition on the Live Monitor. Notice the HUD bounding box."* | Browser grabs frames at 1–2 FPS, dispatches base64 to `/api/recognition/analyze-frame`, YuNet detects faces. |
| **7** | Look into camera (or show resident photo). Watch the bounding box turn **Green** with your name. | *"The system matches the live face embedding against the database with cosine similarity above 0.40, passes liveness, and unlocks the gate."* | Returns `status: AUTHORIZED`, opens virtual gate for 5 seconds, broadcasts `GATE_STATUS` over WebSockets. |
| **8** | Point to the **Virtual Gate Widget** at the top right. Watch the countdown timer (5... 4... 3... 2... 1... LOCKED). | *"Notice the live countdown. The backend manages an asynchronous auto-relock worker, locking the gate automatically."* | Background `asyncio.sleep(5)` task finishes and executes `lock_gate()`, pushing `GATE_STATUS: LOCKED` to all clients. |
| **9** | Show an unregistered face or portrait (or block part of face). Bounding box turns **Yellow** or **Red**. | *"When an unregistered visitor is detected, the gate shifts to PENDING_APPROVAL and alerts the admin."* | Creates `visitor_events` record with 120s timeout, sets gate to `PENDING_APPROVAL`, broadcasts `ALERT`. |
| **10**| Click on the **Visitors Page**. Show the pending visitor card with captured photo. Click **"Approve & Unlock"**. | *"The homeowner can remotely review who is at the door and click Approve. The gate unlocks immediately for 5 seconds."* | Sends POST `/api/visitors/{id}/approve`, records admin user, calls `open_gate(5s)`, logs event. |
| **11**| Navigate to the **History Page**. Show the newly logged entries. | *"Every recognition, manual override, and visitor decision is immutably logged with similarity and liveness scores."* | Displays paginated `/api/history` table. |
| **12**| Click **"Export CSV"**. Show downloaded CSV file in the browser tray. | *"We can export the entire audit trail to a standardized CSV file for compliance or security audits."* | Authenticated blob fetch to `/api/history/export`, triggering client-side `.csv` download. |

---

## 5. Walkthrough of Application Pages

### 1. Dashboard Page (`DashboardPage.jsx`)
- **Purpose**: High-level security command center.
- **Key Elements**: Four summary metric cards (Total Residents, Today's Access Count, Pending Visitor Requests, System Uptime/Status), the interactive `GateControlWidget` with manual overrides, and a "Recent Activity" timeline feed.

### 2. Live Monitor Page (`LiveMonitorPage.jsx`)
- **Purpose**: The primary perimeter camera interface.
- **Key Elements**: Live WebRTC video player, transparent overlay canvas with mathematically un-mirrored bounding boxes and status labels, FPS counter, and an alternative **"Upload Test Image"** panel for testing without a live camera.

### 3. Persons Directory (`PersonsPage.jsx`)
- **Purpose**: Biometric user management and identity administration.
- **Key Elements**: Resident search bar, grid of enrolled residents showing photo thumbnails, role descriptions, authorization toggles, and delete actions. The Enrollment Modal incorporates camera snapshots, face quality validation, and mandatory GDPR consent toggling.

### 4. Visitors Page (`VisitorsPage.jsx`)
- **Purpose**: Real-time triage of unknown individuals awaiting entry.
- **Key Elements**: Cards showing high-resolution captured snapshots of unrecognized visitors, detection timestamps, remaining expiration countdowns, and quick **Approve & Unlock** or **Reject** action buttons.

### 5. Access History & Audit Log (`HistoryPage.jsx`)
- **Purpose**: Forensic audit trail of all access events.
- **Key Elements**: Filterable data table recording exact UTC timestamps, person names, event classifications (`RECOGNITION`, `MANUAL_GATE`, `VISITOR_APPROVAL`, `SUSPICIOUS_ATTEMPT`), outcomes, raw cosine similarity scores, liveness pass/fail flags, and an authenticated **Export CSV** button.

### 6. Settings Page (`SettingsPage.jsx`)
- **Purpose**: Dynamic runtime configuration without server restarts.
- **Key Elements**: Sliders and numerical inputs for Cosine Similarity Threshold (0.30–0.85), Gate Open Duration (seconds), Cooldown/Deduplication Window (seconds), Visitor Request Timeout, and optional Telegram Bot credentials.

### 7. Login Page (`LoginPage.jsx`)
- **Purpose**: Secure administrative entry portal.
- **Key Elements**: Username and password form, error feedback alerts, and session initialization storing JWT tokens in browser local storage.

---

## 6. 70+ Categorized Viva Questions & Clear Answers

### Category 1: Project Fundamentals & Problem Domain
1. **What is SentriHome, and what problem does it solve?**  
   *Answer:* SentriHome is an edge-compatible, AI-powered smart home security and access control system. It solves the vulnerability of physical keys (which can be stolen or lost) and keypad PINs (which are easily shared), providing touchless biometric entry, anti-spoof liveness detection, and an auditable virtual gate.
2. **Why is facial recognition preferred over fingerprint scanning for home access?**  
   *Answer:* Facial recognition is completely touchless and frictionless, which is beneficial when residents are carrying items. It also allows remote camera monitoring and visitor verification before a person physically touches the door.
3. **What are the target use cases for this project?**  
   *Answer:* Private residences, gated communities, co-working spaces, laboratory cleanrooms, and corporate server rooms.
4. **Is SentriHome dependent on cloud computing or internet access to recognize residents?**  
   *Answer:* No. All face detection, feature extraction, and database matching run locally on the edge device CPU. Internet is only required if optional external push notifications (like Telegram) are enabled.
5. **How does SentriHome handle power or network outages?**  
   *Answer:* The virtual gate defaults to a `LOCKED` fail-secure state. In a real-world physical installation, this is paired with an electronic strike or magnetic lock featuring a mechanical key override.
6. **What is the difference between face verification and face identification?**  
   *Answer:* Face verification is a 1-to-1 match (*"Are you John Doe?"*). Face identification is a 1-to-Many match (*"Who among our enrolled database are you?"*). SentriHome performs 1-to-Many identification.
7. **What is meant by an "edge-compatible" system?**  
   *Answer:* It means the software is optimized to run locally on resource-constrained consumer hardware or embedded edge servers (like an Intel NUC or Raspberry Pi 5) without needing expensive cloud servers or power-hungry GPUs.

### Category 2: Architecture & Software Engineering
8. **Explain the overall architecture of SentriHome.**  
   *Answer:* It follows a decoupled Client-Server architecture. The frontend is a React 19 Single Page Application. The backend is a FastAPI ASGI service managing business logic, machine learning pipelines, and SQLite storage via SQLAlchemy. Full-duplex WebSockets handle instant push alerts.
9. **Why did you separate the frontend and backend instead of using server-rendered templates (like Jinja2)?**  
   *Answer:* Separating them allows client-side hardware to handle WebRTC camera feeds and canvas rendering, while the backend focuses on ML inference and database integrity. It also enables future mobile apps to reuse the exact same backend API.
10. **What is an ASGI server, and why did you use Uvicorn?**  
    *Answer:* ASGI stands for Asynchronous Server Gateway Interface. Uvicorn uses `uvloop` to handle concurrent asynchronous I/O efficiently, allowing FastAPI to manage long-lived WebSocket connections and background timers concurrently without blocking HTTP requests.
11. **How do you prevent race conditions when multiple clients operate the virtual gate simultaneously?**  
    *Answer:* The `GateController` is an asynchronous singleton in the backend memory space. When a command to open or lock is received, existing background relock tasks are explicitly cancelled using `task.cancel()` before new state transitions occur, ensuring clean, deterministic state transitions.
12. **How is state managed on the React frontend?**  
    *Answer:* Using React Contexts (`AuthContext` and `WebSocketContext`) alongside component-level hooks (`useState`, `useCallback`, `useRef`). This avoids external state management libraries like Redux while keeping code modular and performant.
13. **Why did you use Vite instead of Create React App?**  
    *Answer:* Create React App is officially deprecated and slow. Vite utilizes native ES modules in development for instant startup (under 400ms) and Rollup for highly optimized production bundling.
14. **How are static production assets served in deployment?**  
    *Answer:* FastAPI uses `StaticFiles` mounted at `/assets` to serve the compiled React bundle from `frontend/dist/`, with an explicit catch-all route serving `index.html` for client-side routing while safely preserving `/api/` 404 handlers.

### Category 3: React & Frontend Development
15. **What new features in React 19 are relevant to this project?**  
    *Answer:* React 19 provides improved compiler optimizations, cleaner hook handling, streamlined asset loading, and optimized ref management.
16. **How does the webcam video stream work in `LiveMonitorPage.jsx`?**  
    *Answer:* It calls `navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } })`, attaching the resulting `MediaStream` to an HTML5 `<video>` element.
17. **Why do you capture frames onto a hidden off-screen canvas?**  
    *Answer:* HTML video elements cannot be sent directly across HTTP. We draw the video frame onto a canvas element and call `canvas.toDataURL('image/jpeg', 0.85)` to generate a compressed Base64 string for the backend API.
18. **Why was the bounding box text rendering backwards, and how did you fix it?**  
    *Answer:* The webcam video was CSS-mirrored (`-scale-x-100`) for a natural user view. Mirroring the canvas made the text render backwards. We fixed this by removing the CSS mirror from the canvas and mathematically mirroring only the bounding box horizontal coordinates: `x_canvas = canvas.width - (x + width)`.
19. **How do you prevent memory leaks when users navigate away from the camera page?**  
    *Answer:* In the `useEffect` cleanup return function, we iterate over all active media stream tracks (`stream.getTracks().forEach(track => track.stop())`) to release camera hardware immediately.
20. **What is the function of the WebSocket reconnect mechanism in `WebSocketContext.jsx`?**  
    *Answer:* If the server restarts or the network drops, an exponential backoff loop attempts reconnection at increasing intervals (1s, 2s, 4s, up to 10s) and automatically re-subscribes without requiring a manual page refresh.
21. **How is responsiveness achieved across mobile and desktop devices?**  
    *Answer:* We use Tailwind CSS v4 responsive prefixes (`sm:`, `md:`, `lg:`), a collapsible mobile drawer navigation, responsive table scroll wrappers, and dynamic grid layouts (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3`).

### Category 4: FastAPI & Backend Engineering
22. **Why choose FastAPI over Flask or Django?**  
    *Answer:* FastAPI provides native Python `async`/`await` support, high throughput comparable to NodeJS and Go, automatic data validation using Pydantic, and built-in interactive OpenAPI/Swagger documentation.
23. **What is Pydantic, and how is it used here?**  
    *Answer:* Pydantic is a data validation library. We define schemas (e.g., `FrameAnalysisRequest`, `PersonCreate`) that strictly validate and parse incoming JSON data types at runtime before they reach route handlers.
24. **Explain Dependency Injection in FastAPI.**  
    *Answer:* FastAPI's `Depends()` allows routes to declare dependencies (such as database sessions via `get_db` or authenticated users via `get_current_active_user`). FastAPI instantiates, injects, and safely closes them after the request completes.
25. **What is the difference between `def` and `async def` endpoints in FastAPI?**  
    *Answer:* `async def` runs directly on the main event loop and is used for non-blocking I/O operations (like database queries, WebSockets, or async timers). Standard `def` endpoints run in an external thread pool to prevent blocking the event loop with CPU-bound tasks.
26. **How does the `CooldownManager` in `backend/app/core/cooldown.py` work?**  
    *Answer:* It maintains an in-memory dictionary of recent events keyed by category and identifier. It verifies that at least 15 seconds have elapsed before permitting another gate trigger or database write for the same person, preventing event floods.
27. **How does the system detect repeated suspicious attempts?**  
    *Answer:* In `CooldownManager`, failed recognition attempts for an identifier append timestamps to a sliding 60-second window list. If three or more failures occur within 60 seconds, the system returns `True` and escalates the alert to `SUSPICIOUS_ATTEMPT`.
28. **How are background tasks like auto-relocking scheduled?**  
    *Answer:* Using `asyncio.create_task(self._auto_relock_worker(duration))`. This allows the HTTP response to return immediately while the timer sleeps asynchronously in the background.

### Category 5: Database & ORM
29. **What database engine is used, and why?**  
    *Answer:* SQLite 3 via SQLAlchemy. It is serverless, zero-configuration, stores everything in a single file (`sentrihome.db`), and is lightweight for edge deployments.
30. **Can this system switch to PostgreSQL or MySQL without rewriting queries?**  
    *Answer:* Yes. Because we use SQLAlchemy ORM declarative models, switching to PostgreSQL only requires changing the `DATABASE_URL` connection string in `backend/app/config.py`.
31. **What tables exist in the SentriHome database?**  
    *Answer:* Six tables: `users`, `persons`, `face_samples`, `visitor_events`, `access_logs`, and `system_settings`.
32. **Explain the relationship between `persons` and `face_samples`.**  
    *Answer:* It is a One-to-Many relationship. One person can have multiple enrolled face samples. We configure `cascade="all, delete-orphan"` with a foreign key constraint `ondelete="CASCADE"`.
33. **What is stored inside the `face_samples` table?**  
    *Answer:* The foreign key `person_id`, the local image file path (`image_path`), a quality score, and the serialized 128-dimensional embedding as a JSON string (`embedding_json`).
34. **Why store the 128-D embedding in the database instead of re-extracting it from the image each time?**  
    *Answer:* Extracting embeddings with a deep CNN takes 20–30ms per image. Storing the precomputed vector allows instantaneous vector comparison in memory, keeping recognition latency under 50ms regardless of database size.
35. **Why do we use UTC timestamps everywhere?**  
    *Answer:* To avoid timezone confusion and daylight saving shifts. All database timestamps are generated using `datetime.now(timezone.utc)`.

### Category 6: Machine Learning & Computer Vision
36. **What is an ONNX model?**  
    *Answer:* ONNX stands for Open Neural Network Exchange. It is an open format for representing machine learning models, allowing models trained in frameworks like PyTorch or TensorFlow to run in optimized inference engines like OpenCV DNN.
37. **Why use OpenCV DNN instead of PyTorch or TensorFlow runtime?**  
    *Answer:* OpenCV DNN is written in optimized C++ with zero heavy dependencies. It executes ONNX models with minimal memory footprint and high CPU efficiency without requiring gigabytes of deep learning libraries.
38. **Explain the steps of the computer vision pipeline from camera to gate opening.**  
    *Answer:* Frame capture -> Base64 decode to OpenCV BGR matrix -> Face detection (YuNet) -> Liveness heuristic checks -> Facial landmark alignment -> Feature embedding extraction (SFace) -> Cosine similarity comparison -> State machine authorization -> Virtual gate unlock.
39. **What is Non-Maximum Suppression (NMS)?**  
    *Answer:* NMS is an algorithm used in object detection. When a face detector generates multiple overlapping candidate bounding boxes for a single face, NMS suppresses all redundant boxes with lower confidence scores, retaining only the single best box.
40. **What is the purpose of image normalization before feeding it to a CNN?**  
    *Answer:* Normalization scales pixel values from $[0, 255]$ to a zero-mean, unit-variance range (or $[-1, 1]$). This prevents large numerical gradients and matches the statistical distribution the neural network was trained on.
41. **How does the system perform when lighting conditions change?**  
    *Answer:* YuNet's deep features are robust to illumination shifts, and SFace's alignment and $L_2$ vector normalization make matching resilient to brightness changes, though extreme darkness still degrades camera sensors.
42. **What resolution does the camera feed use, and why?**  
    *Answer:* Captured at 720p or 480p and processed at $320 \times 320$ or dynamic frame dimensions. This provides a balance between fine facial detail and rapid inference speed.

### Category 7: YuNet & SFace Models
43. **What is YuNet, and what are its key advantages?**  
    *Answer:* YuNet is a lightweight, anchor-free convolutional face detector developed by OpenCV Zoo. It runs in under 15ms on CPU, has a small file size (~300 KB), and outputs five landmark points in addition to bounding boxes.
44. **What are the five facial landmarks detected by YuNet?**  
    *Answer:* The center of the right eye, center of the left eye, tip of the nose, right corner of the mouth, and left corner of the mouth.
45. **What is SFace?**  
    *Answer:* SFace is a deep convolutional face recognition network designed for mobile and edge devices. It takes an aligned face crop and outputs a 128-dimensional feature embedding vector.
46. **Why is facial landmark alignment necessary before feature extraction?**  
    *Answer:* If a person tilts their head, raw pixel alignment changes drastically. Using landmark alignment (`recognizer.alignCrop`), the face is mathematically rotated and scaled so the eyes and mouth are always in canonical positions, significantly improving embedding accuracy.
47. **Where are the ONNX models stored in the project?**  
    *Answer:* In `backend/app/ml/models/`. The utility `model_loader.py` checks for their presence and automatically downloads them from OpenCV Zoo if missing.
48. **Can YuNet detect multiple faces in a single frame?**  
    *Answer:* Yes. YuNet can detect multiple faces simultaneously. SentriHome loops through each detected face and evaluates each individual independently.
49. **Why does `sample-check` reject enrollment if more than one face is visible?**  
    *Answer:* During enrollment, we must associate one specific identity with one face embedding. Having multiple people in the frame would introduce ambiguity and potentially enroll the wrong person.

### Category 8: Biometric Embeddings & Cosine Similarity
50. **What is a face embedding?**  
    *Answer:* An embedding is a compact numerical vector (in SFace, a 1-dimensional array of 128 floating-point numbers) representing the high-level geometric and textural features of a human face.
51. **What is $L_2$ Normalization, and why is it applied to embeddings?**  
    *Answer:* $L_2$ normalization divides each element in the vector by the vector's Euclidean norm, ensuring that the length (magnitude) of the vector is exactly 1.0. This simplifies cosine similarity calculations to a simple dot product.
52. **State the mathematical formula for Cosine Similarity.**  
    *Answer:*
    $$\text{Cosine Similarity}(\vec{A}, \vec{B}) = \frac{\vec{A} \cdot \vec{B}}{\|\vec{A}\| \|\vec{B}\|} = \frac{\sum_{i=1}^{n} A_i B_i}{\sqrt{\sum_{i=1}^{n} A_i^2} \sqrt{\sum_{i=1}^{n} B_i^2}}$$
53. **What does a Cosine Similarity score of 1.0, 0.0, and -1.0 signify?**  
    *Answer:* $1.0$ indicates identical direction (exact face match); $0.0$ indicates orthogonality (completely unrelated features); $-1.0$ indicates diametrically opposite vectors.
54. **What threshold is used in SentriHome, and why?**  
    *Answer:* The system uses a default threshold of $0.40$ (tunable up to $0.85$ via Settings). OpenCV benchmarks recommend $0.363$ for SFace; our $0.40$ provides a conservative margin that reduces false positives.
55. **What is the difference between Cosine Similarity and Euclidean Distance?**  
    *Answer:* Cosine similarity measures the angle between two vectors regardless of magnitude. Euclidean distance measures the straight-line geometric distance between two points. For $L_2$-normalized vectors, both metrics are mathematically equivalent in rank order.
56. **What is a False Acceptance Rate (FAR) and False Rejection Rate (FRR)?**  
    *Answer:* FAR is the percentage of unauthorized individuals incorrectly granted access. FRR is the percentage of authorized residents incorrectly denied access. Increasing the threshold lowers FAR but increases FRR.

### Category 9: WebSockets & Real-Time Communication
57. **Why did you use WebSockets instead of HTTP Long Polling?**  
    *Answer:* HTTP polling creates repetitive request-response overhead, wasting CPU cycles and bandwidth. WebSockets establish a single persistent TCP connection with minimal per-frame header overhead, enabling instantaneous sub-50ms push updates.
58. **How does the server manage active WebSocket connections?**  
    *Answer:* The `NotificationDispatcher` in `backend/app/core/notifications.py` maintains an in-memory set `active_connections: Set[WebSocket]`.
59. **What happens if a client disconnects unexpectedly?**  
    *Answer:* When broadcasting, if sending a message raises a connection exception, the server catches it and removes the dead socket from `active_connections` to prevent memory leaks.
60. **What types of messages are broadcast over the WebSocket?**  
    *Answer:* `GATE_STATUS` (for virtual gate state and countdowns) and `ALERT` (for security events like granted access, denied access, unknown visitors, and repeated attempts).

### Category 10: Authentication, Security & Privacy
61. **How are administrator passwords stored in the database?**  
    *Answer:* Passwords are never stored in plaintext. They are hashed using **Bcrypt** with random salt rounds via `passlib.context.CryptContext`.
62. **What information is stored inside the JWT token?**  
    *Answer:* The payload contains the subject `sub` (username), user ID, and expiration timestamp `exp`. It is signed with the server's `SECRET_KEY` using HMAC-SHA256.
63. **How does SentriHome comply with biometric data privacy laws like GDPR?**  
    *Answer:* The system requires affirmative consent (`consent_given=True`) before enrolling a resident. Furthermore, deleting a person initiates a cascading deletion that purges database embeddings and physically shreds the photo on disk.
64. **Can an attacker bypass authentication by guessing an access token?**  
    *Answer:* No. HS256 tokens are cryptographically signed. Without the server's 256-bit secret key, forging a valid token is computationally infeasible.
65. **How does the application prevent Directory Traversal attacks when serving media?**  
    *Answer:* File retrieval functions use resolved `Path` objects strictly rooted within designated subdirectories (`/backend/data/faces` and `/backend/data/visitors`), preventing paths like `../../etc/passwd`.

### Category 11: Testing & Debugging
66. **How do you execute the automated backend test suite?**  
    *Answer:* By running `PYTHONPATH=backend venv/bin/pytest backend/tests`.
67. **How many automated tests are implemented, and what do they verify?**  
    *Answer:* 22 tests verifying JWT authentication, dashboard stats aggregation, face engine initialization, cosine similarity calculation, liveness checks, gate state transitions, visitor approval workflows, CSV export generation, and privacy cascade deletions.
68. **Why was `PYTHONPATH=backend` required when running tests?**  
    *Answer:* The backend application imports modules using the root package name `app` (e.g., `from app.config import settings`). Setting `PYTHONPATH=backend` ensures Python adds the `backend/` directory to `sys.path`.
69. **Explain how you tested the CSV export functionality.**  
    *Answer:* In `test_history_csv.py`, we inject mock access logs, make an authenticated GET request to `/api/history/export`, and assert that the response header is `text/csv` with valid RFC-4180 comma-separated records.
70. **What is the purpose of the fallback image upload on the Live Monitor?**  
    *Answer:* It enables automated testing and manual evaluation in environments without an active physical webcam, verifying detection, liveness, and recognition on static files.

---

## 7. 15 Challenging Viva Questions Teachers May Ask

These are high-level questions designed to test your depth of understanding, design trade-offs, and critical thinking:

### Q1: "Why did you choose YuNet and SFace instead of more widely known models like FaceNet or Dlib?"
**Answer:**  
"Dlib uses older HOG or heavy ResNet backends that run slowly on CPUs without specialized BLAS compilation, and Dlib's facial landmark detector file alone is over 100 megabytes. FaceNet models are typically 50 to 100 megabytes and require complete TensorFlow or PyTorch runtimes. 

In contrast, YuNet (~300 KB) and SFace (~37 MB) are state-of-the-art models from OpenCV Zoo, optimized in ONNX format to run natively within OpenCV's C++ DNN module. They achieve near-real-time CPU inference (under 30ms total pipeline latency) with minimal memory footprint, making them ideal for edge deployment."

### Q2: "Can your system be fooled by a high-resolution printed photo or an iPad screen?"
**Answer:**  
"Our passive liveness engine implements three distinct heuristic checks to address this:
1. **Laplacian variance** checks for edge defocus and textural blur common in paper prints.
2. **YCrCb skin chrominance** verifies whether the color distribution matches human blood perfusion or flat artificial displays.
3. **2D Fourier transform analysis** detects high-frequency screen moiré patterns caused by digital LCD/OLED pixel grids.

However, we are transparent about our limitations: because we rely on standard 2D RGB camera frames rather than hardware infrared depth sensors, sophisticated attacks like curved 3D silicone masks or high-end video injection could fool software heuristics alone. For high-security military-grade installations, physical depth hardware would complement this software."

### Q3: "What happens if two twins or very similar siblings stand in front of the camera?"
**Answer:**  
"SFace extracts a 128-dimensional embedding representing subtle geometric proportions. Identical twins share nearly identical facial geometries, so a standard 2D embedding model will likely compute a similarity score exceeding 0.40 for both. In applications requiring twin discrimination, multi-factor authentication (such as pairing face recognition with an access PIN or biometric iris scanning) is required."

### Q4: "Why did you store face embeddings in SQLite as JSON text instead of using a vector database like Milvus, Pinecone, or pgvector?"
**Answer:**  
"SentriHome is designed for residential properties and small facilities where the number of enrolled residents typically ranges from 5 to 50 individuals. Calculating cosine similarity across 50 128-dimensional vectors in Python using NumPy takes less than 1 millisecond. Introducing an external vector database like Milvus or Pinecone would add significant RAM overhead, network latency, and operational complexity with zero perceptible performance benefit at residential scale. If scaling to a city of 100,000 residents, we would integrate `pgvector` or FAISS."

### Q5: "If a resident wears sunglasses, a medical mask, or a thick beard, how does the system behave?"
**Answer:**  
"- **Sunglasses**: Sunglasses occlude eye landmarks, which are crucial for SFace's affine alignment crop. Recognition accuracy will degrade, and similarity scores may drop below the 0.40 threshold, treating the resident as an unknown visitor.  
- **Medical Masks**: Mask occlusion conceals nose and mouth landmarks. While YuNet may still detect the face from forehead and eye features, SFace's feature representation loses half of its facial information.  
- **Beards & Hairstyles**: SFace relies heavily on structural bone distances (inter-pupillary distance, nose bridge, jawline). Gradual beard growth generally permits recognition, but radical facial alterations may require re-enrolling an updated reference photo."

### Q6: "Why did you use WebSockets instead of Server-Sent Events (SSE)?"
**Answer:**  
"While Server-Sent Events are unidirectional (server to client), WebSockets provide full-duplex communication over a single TCP connection. This allows the client to send periodic keepalive pings (`{"type": "ping"}`) and enables future extensions where clients can issue real-time gate commands directly over the WebSocket channel without opening new HTTP connections."

### Q7: "How do you handle simultaneous visitors arriving at the same time?"
**Answer:**  
"YuNet is an anchor-free detector that identifies all faces in the frame. In `recognition.py`, our pipeline loops through every detected face independently. Each face is checked for liveness and matched against the database. If one face is an authorized resident and another is unknown, the resident authorizes gate entry while an unknown visitor event is simultaneously logged in the audit trail."

### Q8: "What prevents someone from replaying a captured network packet to unlock the gate?"
**Answer:**  
"All gate unlock endpoints require a valid JWT access token passed via the HTTP `Authorization: Bearer <token>` header. These tokens are signed with HMAC-SHA256, have a strict 24-hour expiration timestamp, and in production run over encrypted TLS/HTTPS connections, preventing packet sniffing and replay attacks."

### Q9: "What design pattern does the virtual gate controller follow?"
**Answer:**  
"It implements the **Finite State Machine (FSM)** and **Singleton** patterns. The `GateController` instance maintains deterministic states (`LOCKED`, `OPEN`, `PENDING_APPROVAL`). All state transitions are guarded by async tasks, ensuring that auto-relock timers and manual overrides cannot conflict or create race conditions."

### Q10: "Why did you choose a default similarity threshold of 0.40 instead of 0.80 or 0.90?"
**Answer:**  
"Cosine similarity scores depend entirely on the embedding model's latent feature distribution. SFace was trained with a specific loss function where embeddings of the same person typically produce cosine scores between 0.40 and 0.80, while different individuals score below 0.30. In OpenCV's official documentation, the recommended threshold for SFace is 0.363. Setting the threshold to 0.80 would cause an extremely high False Rejection Rate (FRR), rejecting legitimate residents."

### Q11: "Explain how cascading deletion protects biometric privacy when a resident is deleted."
**Answer:**  
"In `persons.py`, when a person record is deleted:
1. SQLAlchemy executes a foreign-key cascading delete on `face_samples`, purging the embedding vectors.
2. An event handler iterates over associated sample image file paths and calls `os.remove()` on the local disk.
3. This ensures no orphaned biometric vectors or face photographs remain on the server, satisfying GDPR's 'Right to Erasure'."

### Q12: "How does the cooldown manager prevent Denial of Service or log saturation?"
**Answer:**  
"At 30 frames per second, a resident standing at the door would generate 1,800 database writes and 1,800 WebSocket alerts every minute. The `CooldownManager` hashes the person ID and checks whether 15 seconds have passed since their last registered access. If not, the frame is recognized visually on the monitor, but persistent database writes and physical gate re-triggers are suppressed."

### Q13: "What happens if the SQLite database file gets corrupted?"
**Answer:**  
"SQLite uses Write-Ahead Logging (WAL) and atomic commits to prevent corruption during sudden power failures. Furthermore, because SQLite is a single file (`sentrihome.db`), taking automated daily backups is as simple as copying that single file to a secure secondary drive or cloud backup."

### Q14: "Why did you use FastAPI Dependency Injection instead of global middleware for authentication?"
**Answer:**  
"Global middleware executes on every incoming request, including public routes like the login page, static CSS/JS files, and health checks. By using FastAPI's `Depends(get_current_active_user)`, we explicitly apply authentication only to sensitive API routes while leaving public assets accessible, resulting in cleaner code and lower overhead."

### Q15: "If you had another semester to expand SentriHome, what would you add?"
**Answer:**  
"We would prioritize three key enhancements:
1. **Hardware Integration**: Connect GPIO pins on a Raspberry Pi to control a physical 12V solenoid door strike and magnetic door sensor.
2. **Stereoscopic Depth Sensing**: Integrate an Intel RealSense RGB-D camera to provide hardware-level 3D infrared liveness detection.
3. **Multi-Camera RTSP Streams**: Implement an asynchronous RTSP video worker using FFmpeg to monitor multiple entry gates across a facility simultaneously."

---

## 8. Common Misconceptions & Mistakes to Avoid

| What Students Often Say (Mistake) | Why It Is Wrong | What You Should Say Instead (Correct) |
| :--- | :--- | :--- |
| *"Our AI compares the live photo directly with the stored photo pixel-by-pixel."* | Pixel comparison fails if lighting, angle, or facial expression changes even slightly. | *"We do not compare raw pixels. SFace extracts an aligned 128-dimensional mathematical feature embedding, which we compare using cosine similarity."* |
| *"Our face recognition accuracy is 100% under all conditions."* | No biometric system has 100% accuracy. False acceptances and false rejections always exist. | *"Under normal indoor illumination, YuNet and SFace achieve high precision; we configure a conservative 0.40 threshold to minimize False Acceptances."* |
| *"Our liveness engine is completely unhackable."* | Software-only passive 2D liveness cannot defeat advanced 3D silicone masks. | *"Our passive liveness detects standard printed photos and digital screens; high-security facilities would complement this with 3D depth sensors."* |
| *"The gate is controlled by threading and time.sleep()."* | `time.sleep()` is synchronous and completely freezes the entire web server event loop! | *"We use non-blocking asynchronous coroutines: `asyncio.sleep()` inside an `asyncio.create_task()`, which allows other requests to process freely."* |
| *"Cosine similarity ranges from 0% to 100%."* | Cosine similarity mathematically ranges from $-1.0$ to $+1.0$. | *"Cosine similarity is a scalar product ranging between -1.0 and +1.0. For SFace embeddings, matching identities typically score above 0.40."* |
| *"We use Redux for frontend state management."* | Redux is not installed in the project. | *"We use modern React Contexts (`AuthContext` and `WebSocketContext`), keeping our client footprint lightweight and modular."* |

---

## 9. Critical Source Files & Code Sections to Master

Before your viva, review these specific files and functions:

1. **`backend/app/ml/face_engine.py`**:
   - `detect_faces()`: Sizing YuNet input dimensions, invoking `cv2.FaceDetectorYN`, extracting bounding box and 5 landmarks.
   - `extract_embedding()`: Aligning via `recognizer.alignCrop` and extracting 128-D vector via `recognizer.feature`.
   - `compute_similarity()`: Built-in `cv2.FaceRecognizerSF_FR_COSINE` with NumPy fallback dot product.
2. **`backend/app/ml/liveness.py`**:
   - `analyze_frame()`: Laplacian variance calculation on grayscale face, YCrCb color segmentation for skin ratios, and 2D FFT magnitude spectrum for screen moiré.
3. **`backend/app/routers/recognition.py`**:
   - `analyze_frame()`: Central pipeline handling frame decoding, detection, liveness check, embedding match, cooldown verification, gate triggering, and audit logging.
4. **`backend/app/core/gate_controller.py`**:
   - `open_gate()` and `_auto_relock_worker()`: State machine transition and async background countdown.
5. **`backend/app/core/cooldown.py`**:
   - `check_and_mark()` and `register_suspicious_attempt()`: Event deduplication and brute-force alert escalation.
6. **`frontend/src/pages/LiveMonitorPage.jsx`**:
   - `captureAndSend()`: Hidden canvas draw, Base64 export, and HUD canvas rendering with un-mirrored coordinate transformation.
7. **`frontend/src/contexts/WebSocketContext.jsx`**:
   - WebSocket initialization, exponential backoff reconnection loop, and ping/pong keepalive.

---

## 10. Strong Project Conclusion

> "To conclude our defense: **SentriHome** successfully bridges modern deep learning and production-grade software engineering. By pairing OpenCV's lightweight YuNet and SFace models with an asynchronous FastAPI backend and a responsive React 19 interface, we have created an access control system that is secure, fast, privacy-compliant, and fully capable of running on affordable edge hardware. 
>
> We have validated our implementation through 22 automated tests, live video streams, and simulated attack scenarios. SentriHome proves that edge AI can provide accessible, enterprise-quality security for the modern smart home. 
>
> Thank you for your time and guidance. We are now ready to answer your questions."

---
*End of Presentation and Viva Defense Guide.*
