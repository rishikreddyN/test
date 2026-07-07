"""
AttendanceService: Orchestrates face/voice AI pipelines with DB operations.
"""

import base64
import io
import logging
from datetime import datetime

import numpy as np
from PIL import Image

from app.ai.face_pipeline import predict_attendance, get_face_embeddings
from app.ai.voice_pipeline import process_bulk_audio
from app.repositories.subject_repository import SubjectRepository
from app.repositories.attendance_repository import AttendanceRepository

logger = logging.getLogger(__name__)


class AttendanceService:

    def __init__(self):
        self.subject_repo = SubjectRepository()
        self.attendance_repo = AttendanceRepository()

    async def process_image_attendance(
        self,
        subject_id: int,
        image_bytes_list: list[bytes],
    ) -> dict:
        """
        Run face recognition on one or more classroom images.
        Returns a structured session result ready for frontend review.
        """
        enrolled = await self.subject_repo.get_enrolled_students(subject_id)
        if not enrolled:
            raise ValueError("No students enrolled in this subject")

        # Aggregate detections across all uploaded photos
        all_detected: dict[int, list[str]] = {}

        for idx, img_bytes in enumerate(image_bytes_list):
            img_np = self._bytes_to_numpy(img_bytes)
            detected, _, _ = predict_attendance(img_np)
            for sid, score in detected.items():
                all_detected.setdefault(int(sid), []).append(f"Photo {idx + 1}")

        return self._build_session(subject_id, enrolled, all_detected, mode="face")

    async def process_voice_attendance(
        self,
        subject_id: int,
        audio_bytes: bytes,
    ) -> dict:
        """Run voice identification on a classroom audio recording."""
        enrolled = await self.subject_repo.get_enrolled_students(subject_id)
        if not enrolled:
            raise ValueError("No students enrolled in this subject")

        candidates_dict = {
            node["students"]["student_id"]: node["students"].get("voice_embedding")
            for node in enrolled
            if node["students"].get("voice_embedding")
        }

        if not candidates_dict:
            raise ValueError("No enrolled students have voice profiles")

        detected_scores = process_bulk_audio(audio_bytes, candidates_dict)
        all_detected = {sid: ["Voice"] for sid in detected_scores}

        return self._build_session(
            subject_id, enrolled, all_detected, mode="voice", scores=detected_scores
        )

    async def save_attendance(self, logs: list[dict]) -> list[dict]:
        """Persist a confirmed attendance session to the database."""
        return await self.attendance_repo.create_bulk(logs)

    # -- Private helpers --

    def _bytes_to_numpy(self, image_bytes: bytes) -> np.ndarray:
        """Convert raw image bytes to a numpy RGB array for dlib."""
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        return np.array(img)

    def _build_session(
        self,
        subject_id: int,
        enrolled: list[dict],
        all_detected: dict[int, list[str]],
        mode: str,
        scores: dict[int, float] | None = None,
    ) -> dict:
        """Build the structured attendance session response."""
        timestamp = datetime.now().strftime("%Y-%m-%dT%H:%M:%S")
        entries = []
        logs = []

        for node in enrolled:
            student = node["students"]
            sid = int(student["student_id"])
            sources = all_detected.get(sid, [])
            is_present = len(sources) > 0
            confidence = scores.get(sid) if scores else None

            entries.append({
                "student_id": sid,
                "name": student["name"],
                "status": "present" if is_present else "absent",
                "source": ", ".join(sources) if is_present else None,
                "confidence": round(confidence, 4) if confidence else None,
            })

            logs.append({
                "student_id": sid,
                "subject_id": subject_id,
                "timestamp": timestamp,
                "is_present": is_present,
            })

        present = sum(1 for e in entries if e["status"] == "present")
        return {
            "subject_id": subject_id,
            "timestamp": timestamp,
            "mode": mode,
            "entries": entries,
            "logs": logs,
            "total_present": present,
            "total_absent": len(entries) - present,
            "total_students": len(entries),
        }
