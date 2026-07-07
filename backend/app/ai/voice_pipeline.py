"""
Voice Recognition Pipeline — Production Version.
Ported from src/pipelines/voice_pipeline.py.

Changes from prototype:
  - No @st.cache_resource / no st.error calls
  - VoiceEncoder held in module-level singleton loaded at startup
  - Proper logging instead of st.error
  - Thread-safe access via Lock
"""

import io
import logging
import threading
from typing import Optional

import librosa
import numpy as np
from resemblyzer import VoiceEncoder, preprocess_wav

from app.config.settings import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

# ---------------------------------------------------------------------------
# Module-level Resemblyzer singleton
# ---------------------------------------------------------------------------

_voice_lock = threading.Lock()
_voice_encoder: Optional[VoiceEncoder] = None


def load_voice_encoder() -> VoiceEncoder:
    """Load the Resemblyzer VoiceEncoder once and cache it."""
    global _voice_encoder
    with _voice_lock:
        if _voice_encoder is None:
            logger.info("Loading Resemblyzer VoiceEncoder...")
            _voice_encoder = VoiceEncoder()
            logger.info("VoiceEncoder loaded successfully.")
    return _voice_encoder


# ---------------------------------------------------------------------------
# Embedding extraction
# ---------------------------------------------------------------------------

def get_voice_embedding(audio_bytes: bytes) -> Optional[list[float]]:
    """
    Generate a 256-d voice embedding from raw audio bytes.
    Audio is resampled to 16 kHz before processing.
    Returns the embedding as a list (JSON-serialisable), or None on error.
    """
    try:
        encoder = load_voice_encoder()
        audio, _ = librosa.load(io.BytesIO(audio_bytes), sr=16000)
        wav = preprocess_wav(audio)
        embedding = encoder.embed_utterance(wav)
        return embedding.tolist()
    except Exception as e:
        logger.error("Voice embedding extraction failed: %s", e)
        return None


# ---------------------------------------------------------------------------
# Speaker identification
# ---------------------------------------------------------------------------

def identify_speaker(
    new_embedding: list[float],
    candidates_dict: dict[int, list[float]],
    threshold: Optional[float] = None,
) -> tuple[Optional[int], float]:
    """
    Find the best-matching speaker from candidates_dict using cosine similarity.

    Args:
        new_embedding:   256-d embedding of the unknown speaker
        candidates_dict: {student_id: voice_embedding} for enrolled students
        threshold:       minimum similarity score (default: settings.VOICE_THRESHOLD)

    Returns:
        (best_student_id, best_score) or (None, best_score) if below threshold
    """
    if new_embedding is None or not candidates_dict:
        return None, 0.0

    effective_threshold = threshold if threshold is not None else settings.VOICE_THRESHOLD
    new_vec = np.array(new_embedding)

    best_sid: Optional[int] = None
    best_score: float = -1.0

    for sid, stored in candidates_dict.items():
        if stored is None:
            continue
        stored_vec = np.array(stored)
        similarity = float(np.dot(new_vec, stored_vec))
        if similarity > best_score:
            best_score = similarity
            best_sid = sid

    if best_score >= effective_threshold:
        return best_sid, best_score

    return None, best_score


# ---------------------------------------------------------------------------
# Bulk audio processing (classroom recording)
# ---------------------------------------------------------------------------

def process_bulk_audio(
    audio_bytes: bytes,
    candidates_dict: dict[int, list[float]],
    threshold: Optional[float] = None,
) -> dict[int, float]:
    """
    Split a classroom audio recording into speech segments and identify speakers.
    Preserves logic from the Streamlit prototype's process_bulk_audio().

    Returns:
        {student_id: best_similarity_score} for all positively identified students.
    """
    try:
        encoder = load_voice_encoder()
        audio, sr = librosa.load(io.BytesIO(audio_bytes), sr=16000)
        segments = librosa.effects.split(audio, top_db=30)

        identified_results: dict[int, float] = {}

        for start, end in segments:
            # Skip very short segments (< 0.5 s)
            if (end - start) < sr * 0.5:
                continue

            segment_audio = audio[start:end]
            wav = preprocess_wav(segment_audio)
            embedding = encoder.embed_utterance(wav)

            sid, score = identify_speaker(embedding.tolist(), candidates_dict, threshold)

            if sid is not None:
                if sid not in identified_results or score > identified_results[sid]:
                    identified_results[sid] = score

        logger.info(
            "Bulk audio processed: %d segments → %d speakers identified",
            len(segments),
            len(identified_results),
        )
        return identified_results

    except Exception as e:
        logger.error("Bulk audio processing failed: %s", e)
        return {}
