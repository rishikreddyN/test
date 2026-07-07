"""
AttendanceRepository: Supabase operations for attendance_logs.
"""

import asyncio
import logging

from app.database.client import supabase

logger = logging.getLogger(__name__)


class AttendanceRepository:
    """Data access layer for the `attendance_logs` table."""

    async def create_bulk(self, logs: list[dict]) -> list[dict]:
        """
        Insert multiple attendance log rows in a single operation.
        Each log dict: { student_id, subject_id, timestamp, is_present }
        """
        def _query():
            return supabase.table("attendance_logs").insert(logs).execute()

        result = await asyncio.to_thread(_query)
        return result.data or []

    async def get_for_teacher(self, teacher_id: int) -> list[dict]:
        """
        Return all attendance logs for subjects owned by a teacher.
        Preserves the join logic from get_attendance_for_teacher().
        """
        def _query():
            return (
                supabase.table("attendance_logs")
                .select("*, subjects!inner(*)")
                .eq("subjects.teacher_id", teacher_id)
                .execute()
            )

        result = await asyncio.to_thread(_query)
        return result.data or []

    async def get_for_student(self, student_id: int) -> list[dict]:
        """Return all attendance logs for a specific student with subject info."""
        def _query():
            return (
                supabase.table("attendance_logs")
                .select("*, subjects(*)")
                .eq("student_id", student_id)
                .execute()
            )

        result = await asyncio.to_thread(_query)
        return result.data or []

    async def get_for_subject(self, subject_id: int) -> list[dict]:
        """Return all attendance logs for a specific subject."""
        def _query():
            return (
                supabase.table("attendance_logs")
                .select("*, students(name, student_id)")
                .eq("subject_id", subject_id)
                .order("timestamp", desc=True)
                .execute()
            )

        result = await asyncio.to_thread(_query)
        return result.data or []
