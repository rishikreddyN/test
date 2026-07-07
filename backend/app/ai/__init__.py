from .face_pipeline import get_face_embeddings, predict_attendance, predict_face_login, train_classifier_from_data
from .voice_pipeline import get_voice_embedding, identify_speaker, process_bulk_audio
from .model_manager import ModelManager

__all__ = [
    "get_face_embeddings",
    "predict_attendance",
    "predict_face_login",
    "train_classifier_from_data",
    "get_voice_embedding",
    "identify_speaker",
    "process_bulk_audio",
    "ModelManager",
]
