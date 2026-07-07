"""
StudentService: Business logic for student registration and profile management.
"""

import base64
import io
import logging
from typing import Optional

import numpy as np
from PIL import Image

from app.ai.face_pipeline import get_face_embeddings
from app.ai.voice_pipeline import get_voice_embedding
from app.ai.model_manager import ModelManager
from app.repositories.student_repository import StudentRepository

logger = logging.getLogger(__name__)


class StudentService:

    def __init__(self):
        self.repo = StudentRepository()

    async def register(
        self,
        name: str,
        image_bytes: bytes,
        voice_bytes: Optional[bytes] = None,
    ) -> dict:
        """
        Register a new student with face (required) and voice (optional) embeddings.
        After creation, triggers SVM retraining.
        """
        # Extract face embedding
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        img_np = np.array(img)
        embeddings = get_face_embeddings(img_np)

        if not embeddings:
            raise ValueError("No face detected in the provided image")
        if len(embeddings) > 1:
            raise ValueError("Multiple faces detected — please use a solo photo")

        face_emb = [embeddings[0].tolist()]  # Store as list of embeddings

        voice_emb = None
        if voice_bytes:
            voice_emb = get_voice_embedding(voice_bytes)
            if voice_emb is None:
                logger.warning("Voice embedding extraction failed — registering without voice.")

        student = await self.repo.create(
            name=name,
            face_embeddings=face_emb,
            voice_embedding=voice_emb,
        )

        # Retrain SVM to include the new student
        all_students = await self.repo.get_all()
        await ModelManager.retrain(all_students)

        logger.info("New student registered: %s (id=%s)", name, student.get("student_id"))
        return student

    async def add_face_photo(self, student_id: int, image_bytes: bytes) -> dict:
        """Add an additional face embedding to an existing student (improves accuracy)."""
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        img_np = np.array(img)
        embeddings = get_face_embeddings(img_np)

        if not embeddings:
            raise ValueError("No face detected in image")

        student = await self.repo.add_face_embedding(student_id, embeddings[0].tolist())

        # Retrain to incorporate new embedding
        all_students = await self.repo.get_all()
        await ModelManager.retrain(all_students)

        return student

    async def get_profile(self, student_id: int) -> dict:
        """Return student profile with subject and attendance stats."""
        student = await self.repo.find_by_id(student_id)
        if not student:
            raise ValueError("Student not found")
        return student

    async def get_subject_stats(self, student_id: int) -> list[dict]:
        """Return enrolled subjects with attendance statistics for a student."""
        subjects = await self.repo.get_subjects(student_id)
        logs = await self.repo.get_attendance(student_id)

        stats_map: dict[int, dict] = {}
        for log in logs:
            sid = log["subject_id"]
            if sid not in stats_map:
                stats_map[sid] = {"total": 0, "attended": 0}
            stats_map[sid]["total"] += 1
            if log.get("is_present"):
                stats_map[sid]["attended"] += 1

        result = []
        for node in subjects:
            sub = node["subjects"]
            sid = sub["subject_id"]
            stats = stats_map.get(sid, {"total": 0, "attended": 0})
            result.append({
                **sub,
                "total_classes": stats["total"],
                "attended": stats["attended"],
            })
        return result
