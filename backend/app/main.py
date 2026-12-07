"""FastAPI application entrypoint for HealthTrack."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import ai, analytics, health, symptoms
from app.core.config import get_settings
from app.database.seed import seed_demo_data
from app.database.session import Base, SessionLocal, engine


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize database schema and seed demo data once on startup."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_demo_data(db)
    finally:
        db.close()
    yield


def create_app(enable_lifespan: bool = True) -> FastAPI:
    """Construct and configure the FastAPI application."""
    settings = get_settings()

    application = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "HealthTrack AI-Powered Patient Symptom Tracking & Analytics Platform. "
            "Educational and demonstration tool; not a medical diagnosis system."
        ),
        lifespan=lifespan if enable_lifespan else None,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(health.router)
    application.include_router(symptoms.router)
    application.include_router(analytics.router)
    application.include_router(ai.router)

    return application


app = create_app()
