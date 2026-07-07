"""
SubjectRepository: All Supabase operations related to subjects and enrollment.
"""

import asyncio
import logging
from typing import Optional

from app.database.client import supabase

logger = logging.getLogger(__name__)


class SubjectRepository:
    """Data access layer for `subjects` and `subject_students` tables."""

    async def create(
        self,
        subject_code: str,
        name: str,
        section: str,
        teacher_id: int,
    ) -> dict:
        """Insert a new subject row."""
        def _query():
            return supabase.table("subjects").insert({
                "subject_code": subject_code,
                "name": name,
                "section": section,
                "teacher_id": teacher_id,
            }).execute()

        result = await asyncio.to_thread(_query)
        if not result.data:
            raise RuntimeError("Subject creation returned no data")
        return result.data[0]

    async def find_by_code(self, subject_code: str) -> Optional[dict]:
        """Find a subject by its join code."""
        def _query():
            return (
                supabase.table("subjects")
                .select("subject_id, name, subject_code, section, teacher_id")
                .eq("subject_code", subject_code)
                .execute()
            )

        result = await asyncio.to_thread(_query)
        return result.data[0] if result.data else None

    async def find_by_id(self, subject_id: int) -> Optional[dict]:
        """Find a subject by its primary key."""
        def _query():
            return supabase.table("subjects").select("*").eq("subject_id", subject_id).execute()

        result = await asyncio.to_thread(_query)
        return result.data[0] if result.data else None

    async def delete(self, subject_id: int, teacher_id: int) -> bool:
        """Delete a subject (only if it belongs to the given teacher)."""
        def _query():
            return (
                supabase.table("subjects")
                .delete()
                .eq("subject_id", subject_id)
                .eq("teacher_id", teacher_id)
                .execute()
            )

        result = await asyncio.to_thread(_query)
        return len(result.data) > 0

    async def get_enrolled_students(self, subject_id: int) -> list[dict]:
        """Return all enrolled students with their full student records."""
        def _query():
            return (
                supabase.table("subject_students")
                .select("*, students(*)")
                .eq("subject_id", subject_id)
                .execute()
            )

        result = await asyncio.to_thread(_query)
        return result.data or []

    async def is_enrolled(self, student_id: int, subject_id: int) -> bool:
        """Check if a student is already enrolled in a subject."""
        def _query():
            return (
                supabase.table("subject_students")
                .select("*")
                .eq("subject_id", subject_id)
                .eq("student_id", student_id)
                .execute()
            )

        result = await asyncio.to_thread(_query)
        return len(result.data) > 0

    async def enroll_student(self, student_id: int, subject_id: int) -> dict:
        """Enroll a student in a subject."""
        def _query():
            return supabase.table("subject_students").insert({
                "student_id": student_id,
                "subject_id": subject_id,
            }).execute()

        result = await asyncio.to_thread(_query)
        if not result.data:
            raise RuntimeError("Enrollment returned no data")
        return result.data[0]

    async def unenroll_student(self, student_id: int, subject_id: int) -> bool:
        """Remove a student's enrollment from a subject."""
        def _query():
            return (
                supabase.table("subject_students")
                .delete()
                .eq("student_id", student_id)
                .eq("subject_id", subject_id)
                .execute()
            )

        result = await asyncio.to_thread(_query)
        return True  # Supabase delete doesn't always return rows
