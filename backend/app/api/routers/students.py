"""
Students router: profile, subjects, and additional face photo enrollment.
"""

import logging

from fastapi import APIRouter, HTTPException, UploadFile, File

from app.auth.dependencies import CurrentStudent
from app.services.student_service import StudentService

router = APIRouter(prefix="/api/students", tags=["students"])
logger = logging.getLogger(__name__)


@router.get("/me")
async def get_my_profile(current_student: CurrentStudent):
    """Return the authenticated student's profile."""
    service = StudentService()
    try:
        return await service.get_profile(current_student["student_id"])
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.get("/my-subjects")
async def get_my_subjects(current_student: CurrentStudent):
    """Return enrolled subjects with attendance statistics."""
    service = StudentService()
    return await service.get_subject_stats(current_student["student_id"])


@router.post("/add-face-photo")
async def add_face_photo(
    image: UploadFile = File(...),
    current_student: CurrentStudent = None,
):
    """
    Add an additional face photo to improve recognition accuracy.
    Appends to face_embeddings array and retrains the SVM.
    """
    if not image.content_type or not image.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")

    img_bytes = await image.read()
    service = StudentService()
    try:
        return await service.add_face_photo(current_student["student_id"], img_bytes)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
