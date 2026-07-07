"""Pydantic schemas for Student operations."""

from typing import Optional
from pydantic import BaseModel


class StudentResponse(BaseModel):
    student_id: int
    name: str
    has_face: bool = False
    has_voice: bool = False

    model_config = {"from_attributes": True}


class StudentSubjectStats(BaseModel):
    subject_id: int
    subject_code: str
    name: str
    section: str
    total_classes: int
    attended: int

    model_config = {"from_attributes": True}
