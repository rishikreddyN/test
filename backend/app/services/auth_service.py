"""
AuthService: Business logic for teacher registration/login and student face login.
"""

import logging

from app.auth.password import hash_password, verify_password
from app.auth.jwt_handler import create_access_token, create_refresh_token
from app.repositories.teacher_repository import TeacherRepository
from app.repositories.student_repository import StudentRepository

logger = logging.getLogger(__name__)


class AuthService:

    def __init__(self):
        self.teacher_repo = TeacherRepository()
        self.student_repo = StudentRepository()

    async def register_teacher(self, username: str, name: str, password: str) -> dict:
        """Register a new teacher. Raises ValueError on duplicate username."""
        if await self.teacher_repo.username_exists(username):
            raise ValueError("Username already taken")

        hashed = hash_password(password)
        teacher = await self.teacher_repo.create(username, hashed, name)
        return self._build_teacher_token(teacher)

    async def login_teacher(self, username: str, password: str) -> dict:
        """Authenticate teacher credentials. Raises ValueError on failure."""
        teacher = await self.teacher_repo.find_by_username(username)
        if not teacher or not verify_password(password, teacher["password"]):
            raise ValueError("Invalid username or password")
        return self._build_teacher_token(teacher)

    async def face_login_student(self, student_id: int) -> dict:
        """Issue JWT tokens for a student after face recognition succeeded."""
        student = await self.student_repo.find_by_id(student_id)
        if not student:
            raise ValueError("Student not found")
        return self._build_student_token(student)

    # -- Private helpers --

    def _build_teacher_token(self, teacher: dict) -> dict:
        safe_teacher = {k: v for k, v in teacher.items() if k != "password"}
        access = create_access_token(teacher["teacher_id"], "teacher")
        refresh = create_refresh_token(teacher["teacher_id"], "teacher")
        return {
            "access_token": access,
            "refresh_token": refresh,
            "token_type": "bearer",
            "role": "teacher",
            "user": safe_teacher,
        }

    def _build_student_token(self, student: dict) -> dict:
        access = create_access_token(student["student_id"], "student")
        refresh = create_refresh_token(student["student_id"], "student")
        return {
            "access_token": access,
            "refresh_token": refresh,
            "token_type": "bearer",
            "role": "student",
            "user": student,
        }
