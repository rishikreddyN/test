"""
Subjects router: CRUD for teacher subjects and student enrollment.
"""

import logging

from fastapi import APIRouter, HTTPException, status

from app.auth.dependencies import CurrentTeacher, CurrentStudent
from app.schemas.subject import SubjectCreate, EnrollRequest
from app.services.subject_service import SubjectService

router = APIRouter(prefix="/api/subjects", tags=["subjects"])
logger = logging.getLogger(__name__)


@router.get("")
async def list_subjects(current_teacher: CurrentTeacher):
    """Return all subjects for the authenticated teacher."""
    service = SubjectService()
    return await service.get_teacher_subjects(current_teacher["teacher_id"])


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_subject(body: SubjectCreate, current_teacher: CurrentTeacher):
    """Create a new subject."""
    service = SubjectService()
    try:
        return await service.create_subject(
            body.subject_code, body.name, body.section, current_teacher["teacher_id"]
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/{subject_id}")
async def delete_subject(subject_id: int, current_teacher: CurrentTeacher):
    """Delete a subject (teacher must own it)."""
    service = SubjectService()
    deleted = await service.delete_subject(subject_id, current_teacher["teacher_id"])
    if not deleted:
        raise HTTPException(status_code=404, detail="Subject not found or access denied")
    return {"message": "Subject deleted"}


@router.get("/{subject_id}/students")
async def get_subject_students(subject_id: int, current_teacher: CurrentTeacher):
    """Return students enrolled in a subject."""
    service = SubjectService()
    try:
        return await service.get_subject_students(subject_id, current_teacher["teacher_id"])
    except PermissionError as e:
        raise HTTPException(status_code=403, detail=str(e))


@router.post("/enroll")
async def enroll_in_subject(body: EnrollRequest, current_student: CurrentStudent):
    """Student enrolls in a subject by code."""
    service = SubjectService()
    try:
        return await service.enroll_student(current_student["student_id"], body.subject_code)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/unenroll/{subject_id}")
async def unenroll_from_subject(subject_id: int, current_student: CurrentStudent):
    """Student unenrolls from a subject."""
    service = SubjectService()
    await service.unenroll_student(current_student["student_id"], subject_id)
    return {"message": "Unenrolled successfully"}
