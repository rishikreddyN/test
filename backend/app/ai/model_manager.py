"""
ModelManager: Orchestrates training and lifecycle of the SVM face classifier.
Called at startup and after any new student registration.
"""

import logging

from app.ai.face_pipeline import (
    train_classifier_from_data,
    set_svm_model,
    get_svm_model,
    load_dlib_models,
)
from app.ai.voice_pipeline import load_voice_encoder

logger = logging.getLogger(__name__)


class ModelManager:
    """
    Central controller for AI model lifecycle.
    Used by the FastAPI lifespan handler and the student registration service.
    """

    @staticmethod
    async def startup(students: list[dict]) -> None:
        """
        Called once at application startup via FastAPI lifespan.
        Loads dlib models, Resemblyzer encoder, and trains the initial SVM.
        """
        logger.info("ModelManager.startup() — loading AI models...")
        load_dlib_models()
        load_voice_encoder()
        await ModelManager.retrain(students)
        logger.info("ModelManager.startup() — complete.")

    @staticmethod
    async def retrain(students: list[dict]) -> bool:
        """
        Retrain the SVM from the current student list.
        Called after a new student registers to include their embedding.

        Returns True if a model was successfully trained.
        """
        model_data = train_classifier_from_data(students)
        set_svm_model(model_data)
        if model_data:
            logger.info("SVM model updated in memory.")
            return True
        else:
            logger.warning("SVM model NOT updated — insufficient data.")
            return False

    @staticmethod
    def is_ready() -> bool:
        """Return True if the SVM model is trained and ready for predictions."""
        return get_svm_model() is not None
