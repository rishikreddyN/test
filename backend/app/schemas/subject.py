"""Pydantic schemas for Subject operations."""

from pydantic import BaseModel, field_validator


class SubjectCreate(BaseModel):
    subject_code: str
    name: str
    section: str

    @field_validator("subject_code", "name", "section")
    @classmethod
    def not_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Field cannot be empty")
        return v.strip()

    @field_validator("subject_code")
    @classmethod
    def code_format(cls, v: str) -> str:
        return v.upper()


class SubjectResponse(BaseModel):
    subject_id: int
    subject_code: str
    name: str
    section: str
    teacher_id: int
    total_students: int = 0
    total_classes: int = 0

    model_config = {"from_attributes": True}


class EnrollRequest(BaseModel):
    subject_code: str

    @field_validator("subject_code")
    @classmethod
    def not_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Subject code cannot be empty")
        return v.strip().upper()
