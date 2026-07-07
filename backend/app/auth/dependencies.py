"""
FastAPI dependency injection for authentication.
Provides get_current_teacher() and get_current_student() for protected routes.
"""

import logging
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.auth.jwt_handler import decode_token, get_token_subject
from app.repositories.teacher_repository import TeacherRepository
from app.repositories.student_repository import StudentRepository

logger = logging.getLogger(__name__)

_bearer = HTTPBearer(auto_error=True)

# -- Shared credential extractor --

def _get_payload(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(_bearer)],
) -> dict:
    payload = decode_token(credentials.credentials)
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return payload


# -- Role-specific dependencies --

async def get_current_teacher(
    payload: Annotated[dict, Depends(_get_payload)],
) -> dict:
    """Dependency that resolves to the authenticated teacher record."""
    if payload.get("role") != "teacher":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Teacher access required")

    teacher_id = get_token_subject(payload)
    if teacher_id is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token subject")

    repo = TeacherRepository()
    # We trust the token — no re-query needed in hot paths.
    # Return a lightweight dict with enough data for handler logic.
    return {"teacher_id": teacher_id, "role": "teacher"}


async def get_current_student(
    payload: Annotated[dict, Depends(_get_payload)],
) -> dict:
    """Dependency that resolves to the authenticated student record."""
    if payload.get("role") != "student":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Student access required")

    student_id = get_token_subject(payload)
    if student_id is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token subject")

    return {"student_id": student_id, "role": "student"}


async def get_current_user(
    payload: Annotated[dict, Depends(_get_payload)],
) -> dict:
    """Generic dependency that resolves to any authenticated user."""
    user_id = get_token_subject(payload)
    if user_id is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token subject")
    return {"id": user_id, "role": payload.get("role")}


# Type aliases for cleaner router signatures
CurrentTeacher = Annotated[dict, Depends(get_current_teacher)]
CurrentStudent = Annotated[dict, Depends(get_current_student)]
CurrentUser = Annotated[dict, Depends(get_current_user)]
