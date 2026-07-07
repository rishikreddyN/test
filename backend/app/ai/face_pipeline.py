"""
Face Recognition Pipeline — Production Version.
Ported from src/pipelines/face_pipeline.py.

Key improvements over the Streamlit prototype:
  1. No @st.cache_resource — models held in module-level singletons, loaded once at startup.
  2. Multi-embedding support: each student can have multiple face vectors.
  3. Improved confidence scoring: combines SVM probability + L2 distance.
  4. Non-maximum suppression: prevents the same student ID from being assigned
     to multiple faces in the same image.
  5. Configurable thresholds via Settings.
  6. Thread-safe SVM model access via threading.Lock.
"""

import logging
import threading
from typing import Optional

import dlib
import face_recognition_models
import numpy as np
from sklearn.svm import SVC

from app.config.settings import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

# ---------------------------------------------------------------------------
# Module-level dlib model singletons (loaded once at application startup)
# ---------------------------------------------------------------------------

_dlib_lock = threading.Lock()
_detector: Optional[dlib.fhog_object_detector] = None
_shape_predictor: Optional[dlib.shape_predictor] = None
_face_rec_model: Optional[dlib.face_recognition_model_v1] = None


def load_dlib_models() -> tuple:
    """
    Load dlib face detector, shape predictor, and face recognition model.
    Idempotent — safe to call multiple times; models are loaded only once.
    """
    global _detector, _shape_predictor, _face_rec_model

    with _dlib_lock:
        if _detector is None:
            logger.info("Loading dlib face detection models...")
            _detector = dlib.get_frontal_face_detector()
            _shape_predictor = dlib.shape_predictor(
                face_recognition_models.pose_predictor_model_location()
            )
            _face_rec_model = dlib.face_recognition_model_v1(
                face_recognition_models.face_recognition_model_location()
            )
            logger.info("dlib models loaded successfully.")

    return _detector, _shape_predictor, _face_rec_model


# ---------------------------------------------------------------------------
# SVM classifier state (retrained when students register)
# ---------------------------------------------------------------------------

_svm_lock = threading.Lock()
_svm_model_data: Optional[dict] = None  # {"clf": SVC, "X": list, "y": list}


def get_svm_model() -> Optional[dict]:
    """Return the current SVM model data (thread-safe read)."""
    with _svm_lock:
        return _svm_model_data


def set_svm_model(model_data: Optional[dict]) -> None:
    """Replace the in-memory SVM model (thread-safe write)."""
    global _svm_model_data
    with _svm_lock:
        _svm_model_data = model_data


# ---------------------------------------------------------------------------
# Core embedding extraction
# ---------------------------------------------------------------------------

def get_face_embeddings(
    image_np: np.ndarray,
    upsample: int = 2,
    num_jitters: int = 3,
) -> list[np.ndarray]:
    """
    Detect all faces in image_np and return their 128-d dlib embeddings.
    Upsamples twice by default for better detection of small/angled faces
    (e.g. webcam photos, group shots at a distance).

    Args:
        image_np: RGB image as a numpy array.
        upsample: How many times to upsample the image before detection.
                  Higher values = better detection of small/angled faces but slower.
        num_jitters: Number of random jitters to average for a more stable embedding.
    """
    detector, sp, facerec = load_dlib_models()

    # Try progressive upsampling until we find a face
    faces = detector(image_np, upsample)
    if not faces:
        faces = detector(image_np, 1)
    if not faces:
        faces = detector(image_np, 0)

    encodings: list[np.ndarray] = []
    for face in faces:
        shape = sp(image_np, face)
        descriptor = facerec.compute_face_descriptor(image_np, shape, num_jitters=num_jitters)
        encodings.append(np.array(descriptor))

    return encodings


# ---------------------------------------------------------------------------
# SVM training
# ---------------------------------------------------------------------------

def train_classifier_from_data(students: list[dict]) -> Optional[dict]:
    """
    Train or retrain the SVM classifier from a list of student dicts.
    Each student may have:
      - face_embeddings: list[list[float]]  (multiple embeddings — preferred)
      - face_embedding:  list[float]        (legacy single embedding)

    Returns model_data dict or None if insufficient data.
    """
    X: list[np.ndarray] = []
    y: list[int] = []

    for student in students:
        sid = student.get("student_id")

        # Prefer the new multi-embedding column
        embeddings = student.get("face_embeddings") or []

        # Normalise: if embeddings is a flat list of floats (legacy), wrap it
        if embeddings and isinstance(embeddings[0], (int, float)):
            embeddings = [embeddings]

        # Fall back to legacy single column
        if not embeddings:
            legacy = student.get("face_embedding")
            if legacy:
                embeddings = [legacy]

        for emb in embeddings:
            if emb:
                X.append(np.array(emb))
                y.append(sid)

    if len(X) < 1:
        logger.warning("No face embeddings found — SVM not trained.")
        return None

    if len(set(y)) < 2:
        # SVC requires at least 2 classes; store data but skip fit
        logger.info("Only 1 student enrolled — SVM fitting skipped (single-class mode).")
        return {"clf": None, "X": X, "y": y}

    clf = SVC(kernel="linear", probability=True, class_weight="balanced")
    try:
        clf.fit(X, y)
        logger.info("SVM retrained with %d samples across %d students.", len(X), len(set(y)))
    except ValueError as e:
        logger.error("SVM fit failed: %s", e)
        return None

    return {"clf": clf, "X": X, "y": y}


# ---------------------------------------------------------------------------
# Prediction (improved accuracy)
# ---------------------------------------------------------------------------

def predict_attendance(
    class_image_np: np.ndarray,
) -> tuple[dict[int, float], list[int], int]:
    """
    Run face recognition on a classroom image.

    Returns:
        detected_students: dict mapping student_id → confidence score
        all_enrolled_ids:  list of all student IDs in the model
        num_faces_found:   total faces detected in the image
    """
    encodings = get_face_embeddings(class_image_np)
    num_faces = len(encodings)

    detected_students: dict[int, float] = {}
    model_data = get_svm_model()

    if not model_data:
        logger.warning("No SVM model available — returning empty attendance.")
        return detected_students, [], num_faces

    clf: Optional[SVC] = model_data["clf"]
    X_train: list[np.ndarray] = model_data["X"]
    y_train: list[int] = model_data["y"]
    all_students = sorted(set(y_train))

    # Track which students have already been matched (NMS)
    assigned_students: set[int] = set()

    for encoding in encodings:
        if len(all_students) >= 2 and clf is not None:
            # Multi-class: use SVM probability
            proba = clf.predict_proba([encoding])[0]
            class_labels = clf.classes_
            best_idx = int(np.argmax(proba))
            predicted_id = int(class_labels[best_idx])
            svm_confidence = float(proba[best_idx])
        else:
            # Single-class fallback: distance-only scoring (SVM not trained)
            predicted_id = int(all_students[0])
            svm_confidence = None  # Not available

        # Compute L2 distance to the closest stored embedding for this student
        candidate_embeddings = [
            X_train[i] for i, sid in enumerate(y_train) if sid == predicted_id
        ]
        if not candidate_embeddings:
            continue

        distances = [np.linalg.norm(ce - encoding) for ce in candidate_embeddings]
        best_distance = min(distances)

        # Realistic dlib L2 distance range: 0.0 (identical) – ~0.6 (different person)
        # Normalise against 0.6 so distances below threshold map cleanly to 0–1
        normalised_distance = min(best_distance / 0.6, 1.0)
        distance_score = 1.0 - normalised_distance  # higher = closer match

        if svm_confidence is not None:
            # Multi-class: weight SVM slightly more than distance
            combined_score = 0.45 * svm_confidence + 0.55 * distance_score
        else:
            # Single-class: distance is the only signal
            combined_score = distance_score

        threshold = settings.FACE_THRESHOLD
        distance_cap = settings.FACE_DISTANCE_THRESHOLD

        if combined_score >= threshold and best_distance <= distance_cap:
            # NMS: accept only if this student hasn't been assigned yet
            if predicted_id not in assigned_students:
                assigned_students.add(predicted_id)
                # Keep the best score if student appears in multiple photos
                if predicted_id not in detected_students or combined_score > detected_students[predicted_id]:
                    detected_students[predicted_id] = combined_score

    return detected_students, all_students, num_faces


def predict_face_login(
    image_np: np.ndarray,
) -> tuple[Optional[int], float, int]:
    """
    Dedicated face recognition for student login (single-face, more lenient than classroom).

    Uses more aggressive upsampling and higher jitter count for a stable embedding,
    then applies a best-match strategy across ALL enrolled students.

    Returns:
        (student_id, confidence, num_faces)
        student_id is None if no match found or no face detected.
    """
    # Use higher jitter count (5) for a more stable embedding during login
    encodings = get_face_embeddings(image_np, upsample=2, num_jitters=5)
    num_faces = len(encodings)

    if num_faces == 0:
        return None, 0.0, 0

    # Use only the first face for login
    encoding = encodings[0]

    model_data = get_svm_model()
    if not model_data:
        logger.warning("No SVM model available — cannot perform face login.")
        return None, 0.0, num_faces

    clf: Optional[SVC] = model_data["clf"]
    X_train: list[np.ndarray] = model_data["X"]
    y_train: list[int] = model_data["y"]
    all_students = sorted(set(y_train))

    # --- Find the best-matching student across ALL enrolled students ---
    best_student_id: Optional[int] = None
    best_combined_score: float = 0.0
    best_distance: float = float("inf")

    if len(all_students) >= 2 and clf is not None:
        # Multi-class: get SVM predictions for all classes
        proba = clf.predict_proba([encoding])[0]
        class_labels = clf.classes_

        for idx, label in enumerate(class_labels):
            sid = int(label)
            svm_prob = float(proba[idx])

            candidate_embeddings = [
                X_train[i] for i, s in enumerate(y_train) if s == sid
            ]
            if not candidate_embeddings:
                continue

            distances = [np.linalg.norm(ce - encoding) for ce in candidate_embeddings]
            dist = min(distances)
            normalised_distance = min(dist / 0.6, 1.0)
            dist_score = 1.0 - normalised_distance

            # For login: weight distance more heavily (60%) than SVM (40%)
            # since we want the closest physical match
            combined = 0.40 * svm_prob + 0.60 * dist_score

            if combined > best_combined_score:
                best_combined_score = combined
                best_student_id = sid
                best_distance = dist

    else:
        # Single-class: only distance scoring
        sid = int(all_students[0])
        candidate_embeddings = X_train  # all embeddings belong to the same student
        distances = [np.linalg.norm(ce - encoding) for ce in candidate_embeddings]
        best_distance = min(distances)
        normalised_distance = min(best_distance / 0.6, 1.0)
        best_combined_score = 1.0 - normalised_distance
        best_student_id = sid

    # Login-specific thresholds: more lenient than classroom attendance
    # Single-class gets extra leniency since there's no SVM boosting the score
    if len(all_students) >= 2:
        login_threshold = settings.FACE_THRESHOLD
        login_distance_cap = settings.FACE_DISTANCE_THRESHOLD
    else:
        # Single student enrolled: be more lenient (distance < 0.5 is a good match for webcam)
        login_threshold = max(settings.FACE_THRESHOLD - 0.15, 0.25)
        login_distance_cap = min(settings.FACE_DISTANCE_THRESHOLD + 0.10, 0.65)

    logger.info(
        "Face login — best_student=%s score=%.3f distance=%.3f threshold=%.3f distance_cap=%.3f",
        best_student_id, best_combined_score, best_distance, login_threshold, login_distance_cap,
    )

    if best_student_id is not None and best_combined_score >= login_threshold and best_distance <= login_distance_cap:
        return best_student_id, best_combined_score, num_faces

    return None, best_combined_score, num_faces
