"""
TeacherRepository: All Supabase operations related to the teachers table.
Ported directly from src/database/db.py — logic preserved, wrapped async.
"""

import asyncio
import logging
from typing import Optional

from app.database.client import supabase

logger = logging.getLogger(__name__)


class TeacherRepository:
    """Data access layer for the `teachers` table."""

    async def find_by_username(self, username: str) -> Optional[dict]:
        """Return teacher row by username, or None if not found."""
        def _query():
            return supabase.table("teachers").select("*").eq("username", username).execute()

        result = await asyncio.to_thread(_query)
        return result.data[0] if result.data else None

    async def username_exists(self, username: str) -> bool:
        """Return True if the username is already taken."""
        def _query():
            return supabase.table("teachers").select("username").eq("username", username).execute()

        result = await asyncio.to_thread(_query)
        return len(result.data) > 0

    async def create(self, username: str, hashed_password: str, name: str) -> dict:
        """Insert a new teacher row and return the created record."""
        def _query():
            return supabase.table("teachers").insert({
                "username": username,
                "password": hashed_password,
                "name": name,
            }).execute()

        result = await asyncio.to_thread(_query)
        if not result.data:
            raise RuntimeError("Teacher creation returned no data")
        return result.data[0]

    async def get_subjects(self, teacher_id: int) -> list[dict]:
        """
        Return all subjects for a teacher, annotated with student count
        and total class sessions. Preserves logic from get_teacher_subjects().
        """
        def _query():
            return (
                supabase.table("subjects")
                .select("*, subject_students(count), attendance_logs(timestamp)")
                .eq("teacher_id", teacher_id)
                .execute()
            )

        result = await asyncio.to_thread(_query)
        subjects = result.data or []

        for sub in subjects:
            sub["total_students"] = (
                sub.get("subject_students", [{}])[0].get("count", 0)
                if sub.get("subject_students")
                else 0
            )
            attendance = sub.get("attendance_logs", [])
            unique_sessions = len(set(log["timestamp"] for log in attendance))
            sub["total_classes"] = unique_sessions
            sub.pop("subject_students", None)
            sub.pop("attendance_logs", None)

        return subjects
