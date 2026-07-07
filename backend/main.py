"""
SnapClass FastAPI Application Entry Point.

Architecture:
  - Lifespan handler: loads AI models once at startup
  - All routers registered with /api prefix
  - CORS configured for React frontend
  - Global error handlers for clean JSON responses
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError

from app.config.settings import get_settings
from app.ai.model_manager import ModelManager
from app.repositories.student_repository import StudentRepository
from app.api.routers import (
    auth_router,
    subjects_router,
    attendance_router,
    students_router,
    qr_router,
    profile_router,
)
from app.middleware.error_handler import (
    validation_exception_handler,
    generic_exception_handler,
)

# ---------------------------------------------------------------------------
# Logging configuration
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)
settings = get_settings()


# ---------------------------------------------------------------------------
# Lifespan: load AI models once at startup
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    FastAPI lifespan handler.
    Loads dlib + Resemblyzer models and trains the SVM on startup.
    This replaces @st.cache_resource from the Streamlit prototype.
    """
    logger.info("SnapClass API starting up...")
    try:
        repo = StudentRepository()
        all_students = await repo.get_all()
        await ModelManager.startup(all_students)
        logger.info("AI models ready. %d students in database.", len(all_students))
    except Exception as e:
        logger.error("AI model startup failed: %s", e)
        # Don't crash the server — endpoints will return meaningful errors

    yield  # Application runs

    logger.info("SnapClass API shutting down.")


# ---------------------------------------------------------------------------
# App factory
# ---------------------------------------------------------------------------

def create_app() -> FastAPI:
    app = FastAPI(
        title="SnapClass API",
        description="AI-powered attendance system — FastAPI backend",
        version="2.0.0",
        docs_url="/api/docs",
        redoc_url="/api/redoc",
        openapi_url="/api/openapi.json",
        lifespan=lifespan,
    )

    # CORS — allow the React frontend origin
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[settings.APP_DOMAIN, "http://localhost:5173"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Global error handlers
    app.add_exception_handler(RequestValidationError, validation_exception_handler)
    app.add_exception_handler(Exception, generic_exception_handler)

    # Register all routers
    app.include_router(auth_router)
    app.include_router(subjects_router)
    app.include_router(attendance_router)
    app.include_router(students_router)
    app.include_router(qr_router)
    app.include_router(profile_router)

    @app.get("/api/health")
    async def health_check():
        return {
            "status": "ok",
            "ai_model_ready": ModelManager.is_ready(),
            "version": "2.0.0",
        }

    return app


app = create_app()
