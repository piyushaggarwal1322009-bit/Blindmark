from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
from app.routers import communities, campaigns, admin
from app.config import validate_runtime_config

validate_runtime_config()
# Automatically ensure tables are created
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Blindmark Backend API",
    description="Privacy-preserving benchmarking engine using VDAF additive secret sharing and zero-knowledge proofs.",
    version="0.1.0"
)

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

