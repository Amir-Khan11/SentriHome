import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse

from app.config import settings, FACES_DIR, VISITORS_DIR, BASE_DIR
from app.database import engine, Base, SessionLocal
from app.core.auth import init_admin_user
from app.ml.face_engine import face_engine
from app.routers import auth, persons, recognition, gate, visitors, history, dashboard, settings as settings_router, ws

@asynccontextmanager
async def lifespan(app: FastAPI):
    # 1. Initialize Database Schema
    Base.metadata.create_all(bind=engine)
    try:
        with engine.connect() as conn:
            cursor = conn.connection.cursor()
            cursor.execute("PRAGMA table_info(users)")
            cols = [row[1] for row in cursor.fetchall()]
            if cols and "email" not in cols:
                cursor.execute("ALTER TABLE users ADD COLUMN email VARCHAR(120)")
                conn.connection.commit()
    except Exception:
        pass
    
    # 2. Bootstrap default admin user
    db = SessionLocal()
    try:
        init_admin_user(db)
    finally:
        db.close()

    # 3. Preload OpenCV Models if available
    face_engine.initialize()

    print("[STARTUP] SentriHome Security & Access Control System Online.")
    yield
    print("[SHUTDOWN] System shutting down safely.")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.PROJECT_VERSION,
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Media file serving
app.mount("/media/faces", StaticFiles(directory=str(FACES_DIR)), name="faces")
app.mount("/media/visitors", StaticFiles(directory=str(VISITORS_DIR)), name="visitors")

# Register API Routers
app.include_router(auth.router)
app.include_router(persons.router)
app.include_router(recognition.router)
app.include_router(gate.router)
app.include_router(visitors.router)
app.include_router(history.router)
app.include_router(dashboard.router)
app.include_router(settings_router.router)
app.include_router(ws.router)

# Frontend static files mounting if built
frontend_dist = (BASE_DIR / "frontend" / "dist").resolve()
assets_dir = (frontend_dist / "assets").resolve()

if assets_dir.exists() and assets_dir.is_dir():
    app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

if frontend_dist.exists() and (frontend_dist / "index.html").exists():
    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        # Do not catch API or media routes - return 404 so clients receive proper error status
        if full_path.startswith("api/") or full_path.startswith("media/"):
            return JSONResponse(status_code=404, content={"detail": "Not Found"})

        candidate = (frontend_dist / full_path).resolve()
        # Only serve files that actually live inside frontend_dist
        if (
            candidate.is_relative_to(frontend_dist)
            and candidate.exists()
            and candidate.is_file()
        ):
            return FileResponse(str(candidate))
        return FileResponse(str(frontend_dist / "index.html"))
else:
    @app.get("/")
    def root_fallback():
        return {
            "status": "online",
            "message": "SentriHome API is running. Build frontend or run Vite dev server at port 5173.",
            "docs": "/docs"
        }