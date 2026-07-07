"""Pydantic schemas for Attendance operations."""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class AttendanceEntry(BaseModel):
    student_id: int
    name: str
    status: str  # "present" | "absent"
    source: Optional[str] = None  # e.g., "Photo 1", or voice score
    confidence: Optional[float] = None


class AttendanceSession(BaseModel):
    """A single attendance session result, ready for review before saving."""
    subject_id: int
    timestamp: str
    entries: list[AttendanceEntry]
    total_present: int
    total_absent: int
    total_students: int


class AttendanceConfirmRequest(BaseModel):
    """Frontend sends this after reviewing the attendance session result."""
    subject_id: int
    timestamp: str
    logs: list[dict]  # Raw logs to persist: [{student_id, subject_id, timestamp, is_present}]


class AttendanceHistoryRecord(BaseModel):
    log_id: Optional[int] = None
    student_id: int
    student_name: Optional[str] = None
    subject_id: int
    subject_name: Optional[str] = None
    subject_code: Optional[str] = None
    timestamp: str
    is_present: bool

    model_config = {"from_attributes": True}
