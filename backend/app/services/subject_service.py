"""
SubjectService: Business logic for subject management and enrollment.
"""

import logging

from app.repositories.subject_repository import SubjectRepository
from app.repositories.teacher_repository import TeacherRepository

logger = logging.getLogger(__name__)



class SubjectService:

    def __init__(self):
        self.repo = SubjectRepository()

    async def create_subject(
        self,
        subject_code: str,
        name: str,
        section: str,
        teacher_id: int,
    ) -> dict:
        """Create a new subject for a teacher."""
        return await self.repo.create(subject_code, name, section, teacher_id)

    async def get_teacher_subjects(self, teacher_id: int) -> list[dict]:
        """Return all subjects for a teacher with stats."""
        repo = TeacherRepository()
        return await repo.get_subjects(teacher_id)


    async def delete_subject(self, subject_id: int, teacher_id: int) -> bool:
        """Delete a subject (validates teacher ownership)."""
        return await self.repo.delete(subject_id, teacher_id)

    async def get_subject_students(self, subject_id: int, teacher_id: int) -> list[dict]:
        """Return enrolled students for a subject (validates teacher ownership)."""
        subject = await self.repo.find_by_id(subject_id)
        if not subject or subject["teacher_id"] != teacher_id:
            raise PermissionError("Subject not found or access denied")
        enrolled = await self.repo.get_enrolled_students(subject_id)
        return [node["students"] for node in enrolled]

    async def enroll_student(self, student_id: int, subject_code: str) -> dict:
        """Enroll a student in a subject by code. Returns subject info."""
        subject = await self.repo.find_by_code(subject_code)
        if not subject:
            raise ValueError("Subject not found")

        already = await self.repo.is_enrolled(student_id, subject["subject_id"])
        if already:
            raise ValueError("Already enrolled in this subject")

        await self.repo.enroll_student(student_id, subject["subject_id"])
        return subject

    async def unenroll_student(self, student_id: int, subject_id: int) -> bool:
        """Remove a student from a subject."""
        return await self.repo.unenroll_student(student_id, subject_id)
