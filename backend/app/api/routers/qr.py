"""
QR Code router: Generates QR codes for subject join links.
Replaces the segno-based Streamlit dialog_share_subject.py.
"""

import io
import logging

import segno
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from app.repositories.subject_repository import SubjectRepository
from app.config.settings import get_settings

router = APIRouter(prefix="/api/qr", tags=["qr"])
logger = logging.getLogger(__name__)
settings = get_settings()


@router.get("/{subject_code}", responses={200: {"content": {"image/png": {}}}})
async def get_subject_qr(subject_code: str):
    """
    Generate and return a QR code PNG for a subject's join URL.
    The join URL points to the React frontend with ?join-code=<code>.
    """
    # Validate the subject exists
    repo = SubjectRepository()
    subject = await repo.find_by_code(subject_code.upper())
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")

    # Build the join URL using configured app domain
    join_url = f"{settings.APP_DOMAIN}/join/{subject_code.upper()}"

    # Generate QR using segno (same library as prototype)
    qr = segno.make(join_url, error="H")
    buf = io.BytesIO()
    qr.save(buf, kind="png", scale=10, border=2, dark="#5865F2", light="#FFFFFF")
    buf.seek(0)

    return Response(
        content=buf.getvalue(),
        media_type="image/png",
        headers={"Cache-Control": "public, max-age=3600"},
    )


@router.get("/{subject_code}/info")
async def get_subject_join_info(subject_code: str):
    """Return the join URL and subject info as JSON (for copying the link)."""
    repo = SubjectRepository()
    subject = await repo.find_by_code(subject_code.upper())
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")

    join_url = f"{settings.APP_DOMAIN}/join/{subject_code.upper()}"
    return {
        "subject_code": subject["subject_code"],
        "subject_name": subject["name"],
        "join_url": join_url,
    }
