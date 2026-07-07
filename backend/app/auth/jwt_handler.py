"""
JWT token creation and verification.
Handles both access tokens (short-lived) and refresh tokens (long-lived).
"""

import logging
from datetime import datetime, timedelta, timezone
from typing import Optional

from jose import JWTError, jwt

from app.config.settings import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


def create_access_token(
    subject_id: int,
    role: str,  # "teacher" | "student"
    extra_claims: Optional[dict] = None,
) -> str:
    """Create a short-lived JWT access token."""
    expire = _now_utc() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {
        "sub": str(subject_id),
        "role": role,
        "type": "access",
        "exp": expire,
        "iat": _now_utc(),
    }
    if extra_claims:
        payload.update(extra_claims)
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def create_refresh_token(subject_id: int, role: str) -> str:
    """Create a long-lived JWT refresh token."""
    expire = _now_utc() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    payload = {
        "sub": str(subject_id),
        "role": role,
        "type": "refresh",
        "exp": expire,
        "iat": _now_utc(),
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def decode_token(token: str) -> Optional[dict]:
    """
    Decode and validate a JWT token.
    Returns the payload dict on success, None on failure.
    """
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET,
            algorithms=[settings.JWT_ALGORITHM],
        )
        return payload
    except JWTError as e:
        logger.warning("JWT decode failed: %s", e)
        return None


def get_token_subject(payload: dict) -> Optional[int]:
    """Extract the integer user ID from a decoded token payload."""
    try:
        return int(payload.get("sub", ""))
    except (TypeError, ValueError):
        return None
