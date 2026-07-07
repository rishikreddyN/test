"""Pydantic schemas for authentication requests and responses."""

from pydantic import BaseModel, field_validator


class TeacherLoginRequest(BaseModel):
    username: str
    password: str

    @field_validator("username", "password")
    @classmethod
    def not_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Field cannot be empty")
        return v.strip()


class TeacherRegisterRequest(BaseModel):
    username: str
    name: str
    password: str
    password_confirm: str

    @field_validator("username", "name", "password", "password_confirm")
    @classmethod
    def not_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Field cannot be empty")
        return v.strip()

    @field_validator("password_confirm")
    @classmethod
    def passwords_match(cls, v: str, info) -> str:
        if "password" in info.data and v != info.data["password"]:
            raise ValueError("Passwords do not match")
        return v

    @field_validator("username")
    @classmethod
    def username_valid(cls, v: str) -> str:
        if len(v) < 3:
            raise ValueError("Username must be at least 3 characters")
        return v.lower()


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    role: str
    user: dict  # Serialized teacher or student record


class TokenRefreshRequest(BaseModel):
    refresh_token: str


class FaceLoginRequest(BaseModel):
    """Student face login — image sent as base64 string."""
    image_base64: str  # base64-encoded JPEG/PNG


class StudentRegisterRequest(BaseModel):
    name: str
    image_base64: str  # face photo for embedding
    voice_base64: str | None = None  # optional voice recording

    @field_validator("name")
    @classmethod
    def not_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Name cannot be empty")
        return v.strip()
