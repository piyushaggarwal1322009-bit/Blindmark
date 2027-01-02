from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
import os
import logging
import time
import uuid
from app.database import engine, Base
from app.routers import communities, campaigns, admin
from app.config import validate_runtime_config

validate_runtime_config()
# Development can create local tables automatically; staging/production must use Alembic.
if os.getenv("BLINDMARK_ENV", "development").lower() not in {"staging", "production"}:
    Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Blindmark Backend API",
    description="Privacy-preserving benchmarking engine using VDAF additive secret sharing and zero-knowledge proofs.",
    version="0.1.0"
)
logger = logging.getLogger("blindmark.request")

@app.middleware("http")
async def request_observability(request, call_next):
    request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
    started = time.perf_counter()
    try:
        response = await call_next(request)
    except Exception:
        logger.exception("request_failed request_id=%s method=%s path=%s", request_id, request.method, request.url.path)
        raise
    elapsed_ms = (time.perf_counter() - started) * 1000
    response.headers["X-Request-ID"] = request_id
    logger.info("request_complete request_id=%s method=%s path=%s status=%s duration_ms=%.2f", request_id, request.method, request.url.path, response.status_code, elapsed_ms)
    return response

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in __import__("os").getenv("BLINDMARK_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Accept", "Content-Type", "X-API-Key", "X-CSRF-Token", "X-Service-Key"],
)

app.include_router(communities.router)
app.include_router(campaigns.router)
app.include_router(admin.router)

@app.get("/healthz")
def health_check():
    return {"status": "ok", "service": "blindmark-backend"}

@app.get("/readyz")
def readiness_check():
    """Readiness probe: confirms the gateway can reach its configured database."""
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return {"status": "ready", "service": "blindmark-backend", "database": "reachable"}
    except Exception:
        return JSONResponse(
            status_code=503,
            content={"status": "not_ready", "service": "blindmark-backend", "database": "unreachable"},
        )

