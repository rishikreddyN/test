"""
Authentication router.
Handles teacher login/register and student face-based login/register.
"""

import base64
import logging

from fastapi import APIRouter, HTTPException, status, UploadFile, File, Form

from app.auth.dependencies import CurrentTeacher, CurrentStudent
from app.auth.jwt_handler import decode_token, create_access_token, create_refresh_token, get_token_subject
from app.schemas.auth import (
    TeacherLoginRequest,
    TeacherRegisterRequest,
    TokenRefreshRequest,
)
from app.services.auth_service import AuthService
from app.services.student_service import StudentService
from app.ai.face_pipeline import predict_face_login, get_face_embeddings
from app.repositories.student_repository import StudentRepository

import io
import numpy as np
from PIL import Image

router = APIRouter(prefix="/api/auth", tags=["auth"])
logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Teacher Auth
# ---------------------------------------------------------------------------

@router.post("/teacher/login")
async def teacher_login(body: TeacherLoginRequest):
    """Authenticate a teacher and return JWT tokens."""
    service = AuthService()
    try:
        return await service.login_teacher(body.username, body.password)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e))


@router.post("/teacher/register", status_code=status.HTTP_201_CREATED)
async def teacher_register(body: TeacherRegisterRequest):
    """Register a new teacher account."""
    service = AuthService()
    try:
        return await service.register_teacher(body.username, body.name, body.password)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(e))


# ---------------------------------------------------------------------------
# Student Face Auth
# ---------------------------------------------------------------------------

@router.post("/student/face-login")
async def student_face_login(image: UploadFile = File(...)):
    """
    Student logs in by uploading a photo of their face.
    Returns JWT tokens if recognized, or indicates registration required.
    """
    if not image.content_type or not image.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")

    img_bytes = await image.read()
    img_np = np.array(Image.open(io.BytesIO(img_bytes)).convert("RGB"))

    student_id, confidence, num_faces = predict_face_login(img_np)

    if num_faces == 0:
        raise HTTPException(status_code=422, detail="No face detected in image. Please ensure your face is clearly visible and well-lit.")

    if student_id is None:
        logger.info("Face login failed — no match (confidence=%.3f, faces=%d)", confidence, num_faces)
        return {"recognized": False, "message": "Face not recognized — please register", "confidence": round(confidence, 3)}

    repo = StudentRepository()
    student = await repo.find_by_id(student_id)
    if not student:
        return {"recognized": False, "message": "Student record not found — please register"}

    service = AuthService()
    token_data = await service.face_login_student(student_id)
    logger.info("Face login success — student_id=%d confidence=%.3f", student_id, confidence)
    return {"recognized": True, **token_data}


@router.post("/student/register", status_code=status.HTTP_201_CREATED)
async def student_register(
    name: str = Form(...),
    image: UploadFile = File(...),
    voice: UploadFile | None = File(default=None),
):
    """
    Register a new student with their face photo and optional voice sample.
    """
    if not name.strip():
        raise HTTPException(status_code=400, detail="Name is required")
    if not image.content_type or not image.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Image file required")

    img_bytes = await image.read()
    voice_bytes = await voice.read() if voice else None

    service = StudentService()
    try:
        student = await service.register(name.strip(), img_bytes, voice_bytes)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

    auth_service = AuthService()
    token_data = await auth_service.face_login_student(student["student_id"])
    return {"registered": True, **token_data}


# ---------------------------------------------------------------------------
# Token Refresh
# ---------------------------------------------------------------------------

@router.post("/refresh")
async def refresh_token(body: TokenRefreshRequest):
    """Issue a new access token using a valid refresh token."""
    payload = decode_token(body.refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    user_id = get_token_subject(payload)
    role = payload.get("role")
    if not user_id or not role:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token payload")

    new_access = create_access_token(user_id, role)
    new_refresh = create_refresh_token(user_id, role)
    return {"access_token": new_access, "refresh_token": new_refresh, "token_type": "bearer"}


@router.post("/logout")
async def logout():
    """
    Stateless logout — client discards its tokens.
    (For stateful revocation, store token IDs in Supabase/Redis.)
    """
    return {"message": "Logged out successfully"}
