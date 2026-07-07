"""
Attendance router: image upload, voice upload, history, and confirm save.
"""

import logging

from fastapi import APIRouter, HTTPException, UploadFile, File, Form, status

from app.auth.dependencies import CurrentTeacher, CurrentStudent
from app.services.attendance_service import AttendanceService
from app.repositories.attendance_repository import AttendanceRepository
from app.schemas.attendance import AttendanceConfirmRequest
from app.config.settings import get_settings

router = APIRouter(prefix="/api/attendance", tags=["attendance"])
logger = logging.getLogger(__name__)
settings = get_settings()

MAX_BYTES = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024


@router.post("/image")
async def process_image_attendance(
    subject_id: int = Form(...),
    images: list[UploadFile] = File(...),
    current_teacher: CurrentTeacher = None,
):
    """
    Upload one or more classroom photos.
    Returns a structured attendance session for the teacher to review.
    """
    if not images:
        raise HTTPException(status_code=400, detail="At least one image required")

    image_bytes_list = []
    for img in images:
        if not img.content_type or not img.content_type.startswith("image/"):
            raise HTTPException(status_code=400, detail=f"'{img.filename}' is not an image")
        data = await img.read()
        if len(data) > MAX_BYTES:
            raise HTTPException(status_code=413, detail=f"Image '{img.filename}' exceeds {settings.MAX_UPLOAD_SIZE_MB}MB limit")
        image_bytes_list.append(data)

    service = AttendanceService()
    try:
        return await service.process_image_attendance(subject_id, image_bytes_list)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/voice")
async def process_voice_attendance(
    subject_id: int = Form(...),
    audio: UploadFile = File(...),
    current_teacher: CurrentTeacher = None,
):
    """
    Upload a classroom audio recording.
    Returns voice-identified attendance session for review.
    """
    audio_bytes = await audio.read()
    if len(audio_bytes) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="Audio file too large")

    service = AttendanceService()
    try:
        return await service.process_voice_attendance(subject_id, audio_bytes)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/confirm", status_code=status.HTTP_201_CREATED)
async def confirm_attendance(body: AttendanceConfirmRequest, current_teacher: CurrentTeacher):
    """
    Save a reviewed attendance session to the database.
    Called after the teacher reviews the AI results and clicks 'Confirm'.
    """
    service = AttendanceService()
    saved = await service.save_attendance(body.logs)
    return {"message": f"Saved {len(saved)} attendance records", "count": len(saved)}


@router.get("/history")
async def attendance_history(current_teacher: CurrentTeacher):
    """Return all attendance records for subjects owned by the teacher."""
    repo = AttendanceRepository()
    records = await repo.get_for_teacher(current_teacher["teacher_id"])

    from datetime import datetime
    result = []
    for r in records:
        ts = r.get("timestamp")
        result.append({
            "timestamp_raw": ts.split(".")[0] if ts else None,
            "time": datetime.fromisoformat(ts).strftime("%Y-%m-%d %I:%M %p") if ts else None,
            "subject": r["subjects"]["name"],
            "subject_code": r["subjects"]["subject_code"],
            "is_present": bool(r.get("is_present", False)),
            "student_id": r.get("student_id"),
        })
    return result


@router.get("/my-history")
async def my_attendance_history(current_student: CurrentStudent):
    """Return a student's personal attendance history."""
    repo = AttendanceRepository()
    return await repo.get_for_student(current_student["student_id"])
