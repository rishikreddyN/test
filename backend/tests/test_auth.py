"""
Authentication endpoint tests.
AI pipeline and Supabase calls are mocked — tests run without GPU/DB.
"""

import pytest
from httpx import AsyncClient, ASGITransport
from unittest.mock import AsyncMock, patch, MagicMock

from main import app


@pytest.fixture
def mock_teacher():
    return {
        "teacher_id": 1,
        "username": "testteacher",
        "name": "Test Teacher",
        "password": "$2b$12$placeholder_hash",
    }


# ---------------------------------------------------------------------------
# Teacher Registration Tests
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_teacher_register_success():
    """Happy path: register a new teacher."""
    with (
        patch("app.services.auth_service.TeacherRepository") as MockRepo,
        patch("app.auth.password.hash_password", return_value="hashed"),
        patch("app.auth.jwt_handler.create_access_token", return_value="access_tok"),
        patch("app.auth.jwt_handler.create_refresh_token", return_value="refresh_tok"),
    ):
        mock_instance = MockRepo.return_value
        mock_instance.username_exists = AsyncMock(return_value=False)
        mock_instance.create = AsyncMock(return_value={
            "teacher_id": 1, "username": "newteacher", "name": "New Teacher"
        })

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            resp = await client.post("/api/auth/teacher/register", json={
                "username": "newteacher",
                "name": "New Teacher",
                "password": "password123",
                "password_confirm": "password123",
            })

    assert resp.status_code == 201
    data = resp.json()
    assert data["role"] == "teacher"
    assert "access_token" in data


@pytest.mark.asyncio
async def test_teacher_register_duplicate_username():
    """409 returned when username is already taken."""
    with patch("app.services.auth_service.TeacherRepository") as MockRepo:
        mock_instance = MockRepo.return_value
        mock_instance.username_exists = AsyncMock(return_value=True)

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            resp = await client.post("/api/auth/teacher/register", json={
                "username": "duplicate",
                "name": "Test",
                "password": "password123",
                "password_confirm": "password123",
            })

    assert resp.status_code == 409
    assert "already taken" in resp.json()["detail"]


@pytest.mark.asyncio
async def test_teacher_register_password_mismatch():
    """422 returned when passwords don't match."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post("/api/auth/teacher/register", json={
            "username": "teacher1",
            "name": "Teacher",
            "password": "abc123",
            "password_confirm": "xyz789",
        })

    assert resp.status_code == 422


# ---------------------------------------------------------------------------
# Teacher Login Tests
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_teacher_login_success():
    """Happy path: valid credentials return tokens."""
    with (
        patch("app.services.auth_service.TeacherRepository") as MockRepo,
        patch("app.services.auth_service.verify_password", return_value=True),
        patch("app.services.auth_service.create_access_token", return_value="access_tok"),
        patch("app.services.auth_service.create_refresh_token", return_value="refresh_tok"),
    ):
        mock_instance = MockRepo.return_value
        mock_instance.find_by_username = AsyncMock(return_value={
            "teacher_id": 1, "username": "teacher1", "name": "Teacher", "password": "hashed"
        })

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            resp = await client.post("/api/auth/teacher/login", json={
                "username": "teacher1", "password": "correct"
            })

    assert resp.status_code == 200
    assert resp.json()["access_token"] == "access_tok"


@pytest.mark.asyncio
async def test_teacher_login_invalid_credentials():
    """401 returned on wrong password."""
    with (
        patch("app.services.auth_service.TeacherRepository") as MockRepo,
        patch("app.services.auth_service.verify_password", return_value=False),
    ):
        mock_instance = MockRepo.return_value
        mock_instance.find_by_username = AsyncMock(return_value={
            "teacher_id": 1, "username": "teacher1", "password": "hashed"
        })

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            resp = await client.post("/api/auth/teacher/login", json={
                "username": "teacher1", "password": "wrong"
            })

    assert resp.status_code == 401


# ---------------------------------------------------------------------------
# Token Refresh Tests
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_token_refresh_success():
    """Valid refresh token issues new tokens."""
    with patch("app.api.routers.auth.decode_token", return_value={
        "sub": "1", "role": "teacher", "type": "refresh"
    }):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            resp = await client.post("/api/auth/refresh", json={
                "refresh_token": "valid_refresh_token"
            })

    assert resp.status_code == 200
    assert "access_token" in resp.json()


@pytest.mark.asyncio
async def test_health_endpoint():
    """Health check always returns 200."""
    with patch("app.ai.model_manager.ModelManager.is_ready", return_value=False):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            resp = await client.get("/api/health")

    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"
