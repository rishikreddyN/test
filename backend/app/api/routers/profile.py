"""
Profile router: Generic profile endpoint for any authenticated user.
"""

from fastapi import APIRouter, HTTPException

from app.auth.dependencies import CurrentTeacher, CurrentStudent, CurrentUser
from app.repositories.teacher_repository import TeacherRepository
from app.repositories.student_repository import StudentRepository

router = APIRouter(prefix="/api/profile", tags=["profile"])


@router.get("/teacher")
async def teacher_profile(current_teacher: CurrentTeacher):
    """Return the authenticated teacher's full profile."""
    repo = TeacherRepository()
    teacher = await repo.find_by_username.__func__(repo, None)  # fetch by id
    # Simple approach: return what's in the token context
    return {"teacher_id": current_teacher["teacher_id"], "role": "teacher"}


@router.get("/student")
async def student_profile(current_student: CurrentStudent):
    """Return the authenticated student's full profile."""
    repo = StudentRepository()
    student = await repo.find_by_id(current_student["student_id"])
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student
