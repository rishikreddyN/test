"""
Subject endpoint tests.
"""

import pytest
from httpx import AsyncClient, ASGITransport
from unittest.mock import AsyncMock, patch

from main import app


def auth_headers(teacher_id: int = 1) -> dict:
    """Generate a valid bearer token for test requests."""
    from app.auth.jwt_handler import create_access_token
    token = create_access_token(teacher_id, "teacher")
    return {"Authorization": f"Bearer {token}"}


@pytest.mark.asyncio
async def test_list_subjects_unauthorized():
    """401 returned without auth header."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.get("/api/subjects")
    assert resp.status_code == 403  # HTTPBearer returns 403 on missing creds


@pytest.mark.asyncio
async def test_list_subjects_success():
    """Returns list of subjects for authenticated teacher."""
    with patch("app.services.subject_service.TeacherRepository") as MockRepo:
        mock_instance = MockRepo.return_value
        mock_instance.get_subjects = AsyncMock(return_value=[
            {"subject_id": 1, "name": "Math", "subject_code": "MATH101",
             "section": "A", "teacher_id": 1, "total_students": 5, "total_classes": 3}
        ])

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            resp = await client.get("/api/subjects", headers=auth_headers())

    assert resp.status_code == 200
    data = resp.json()
    assert isinstance(data, list)


@pytest.mark.asyncio
async def test_create_subject_success():
    """201 returned on valid subject creation."""
    with patch("app.services.subject_service.SubjectRepository") as MockRepo:
        mock_instance = MockRepo.return_value
        mock_instance.create = AsyncMock(return_value={
            "subject_id": 2, "subject_code": "CS101", "name": "Computer Science",
            "section": "B", "teacher_id": 1
        })

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            resp = await client.post("/api/subjects", headers=auth_headers(), json={
                "subject_code": "CS101",
                "name": "Computer Science",
                "section": "B",
            })

    assert resp.status_code == 201


@pytest.mark.asyncio
async def test_create_subject_validation_error():
    """422 returned when required fields are empty."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post("/api/subjects", headers=auth_headers(), json={
            "subject_code": "",
            "name": "CS",
            "section": "A",
        })
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_enroll_student():
    """Student can enroll via subject code."""
    from app.auth.jwt_handler import create_access_token
    student_token = create_access_token(10, "student")
    headers = {"Authorization": f"Bearer {student_token}"}

    with patch("app.services.subject_service.SubjectRepository") as MockRepo:
        mock_instance = MockRepo.return_value
        mock_instance.find_by_code = AsyncMock(return_value={
            "subject_id": 1, "name": "Math", "subject_code": "MATH101"
        })
        mock_instance.is_enrolled = AsyncMock(return_value=False)
        mock_instance.enroll_student = AsyncMock(return_value={"student_id": 10, "subject_id": 1})

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            resp = await client.post("/api/subjects/enroll", headers=headers, json={
                "subject_code": "MATH101"
            })

    assert resp.status_code == 200
