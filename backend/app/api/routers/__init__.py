from .auth import router as auth_router
from .subjects import router as subjects_router
from .attendance import router as attendance_router
from .students import router as students_router
from .qr import router as qr_router
from .profile import router as profile_router

__all__ = [
    "auth_router",
    "subjects_router",
    "attendance_router",
    "students_router",
    "qr_router",
    "profile_router",
]
