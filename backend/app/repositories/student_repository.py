"""
StudentRepository: All Supabase operations related to the students table.
Supports multiple face embeddings per student for improved recognition accuracy.
"""

import asyncio
import logging
from typing import Optional

from app.database.client import supabase

logger = logging.getLogger(__name__)


class StudentRepository:
    """Data access layer for the `students` table."""

    async def get_all(self) -> list[dict]:
        """Return all students with their embeddings."""
        def _query():
            return supabase.table("students").select("*").execute()

        result = await asyncio.to_thread(_query)
        return result.data or []

    async def find_by_id(self, student_id: int) -> Optional[dict]:
        """Return a single student by primary key."""
        def _query():
            return supabase.table("students").select("*").eq("student_id", student_id).execute()

        result = await asyncio.to_thread(_query)
        return result.data[0] if result.data else None

    async def create(
        self,
        name: str,
        face_embeddings: Optional[list[list[float]]] = None,
        voice_embedding: Optional[list[float]] = None,
    ) -> dict:
        """
        Insert a new student.
        face_embeddings is stored as a JSONB array of 128-d vectors (one per photo).
        voice_embedding is a single 256-d Resemblyzer vector.
        """
        def _query():
            return supabase.table("students").insert({
                "name": name,
                "face_embeddings": face_embeddings or [],
                # Keep legacy column name for backward compat with existing DB
                "face_embedding": face_embeddings[0] if face_embeddings else None,
                "voice_embedding": voice_embedding,
            }).execute()

        result = await asyncio.to_thread(_query)
        if not result.data:
            raise RuntimeError("Student creation returned no data")
        return result.data[0]

    async def add_face_embedding(self, student_id: int, new_embedding: list[float]) -> dict:
        """Append a new face embedding to the student's face_embeddings array."""
        student = await self.find_by_id(student_id)
        if not student:
            raise ValueError(f"Student {student_id} not found")

        existing = student.get("face_embeddings") or []
        if isinstance(existing, list) and len(existing) > 0 and isinstance(existing[0], (int, float)):
            # Legacy single-embedding format — wrap it
            existing = [existing]

        updated = existing + [new_embedding]

        def _query():
            return (
                supabase.table("students")
                .update({"face_embeddings": updated, "face_embedding": updated[0]})
                .eq("student_id", student_id)
                .execute()
            )

        result = await asyncio.to_thread(_query)
        return result.data[0] if result.data else student

    async def get_subjects(self, student_id: int) -> list[dict]:
        """Return enrolled subjects for a student with subject details."""
        def _query():
            return (
                supabase.table("subject_students")
                .select("*, subjects(*)")
                .eq("student_id", student_id)
                .execute()
            )

        result = await asyncio.to_thread(_query)
        return result.data or []

    async def get_attendance(self, student_id: int) -> list[dict]:
        """Return all attendance logs for a student."""
        def _query():
            return (
                supabase.table("attendance_logs")
                .select("*, subjects(*)")
                .eq("student_id", student_id)
                .execute()
            )

        result = await asyncio.to_thread(_query)
        return result.data or []
