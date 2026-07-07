# SnapClass — AI Attendance System

> Production-grade AI attendance system using **face recognition**, **voice ID**, and **QR enrollment**.  
> Migrated from a Streamlit prototype to a full-stack **FastAPI + React 19** application.

---

## Architecture

```
ai-attendance/
├── backend/                 # FastAPI application
│   ├── app/
│   │   ├── ai/              # Face pipeline (dlib+SVM) + Voice pipeline (Resemblyzer)
│   │   ├── api/routers/     # REST API endpoints
│   │   ├── auth/            # JWT + bcrypt
│   │   ├── config/          # Pydantic settings
│   │   ├── database/        # Supabase client
│   │   ├── middleware/       # Error handlers
│   │   ├── repositories/    # Data access layer
│   │   ├── schemas/         # Pydantic request/response models
│   │   └── services/        # Business logic
│   ├── tests/               # pytest test suite
│   ├── main.py              # App factory + lifespan
│   └── requirements.txt
├── frontend/                # React 19 + TypeScript + Tailwind
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/           # Route pages
│   │   ├── routes/          # React Router setup
│   │   ├── services/        # Axios API clients
│   │   └── store/           # Zustand auth store
│   └── Dockerfile
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Quick Start (Local Development)

### Prerequisites
- Python 3.11
- Node.js 20+
- A Supabase project with the required tables

### 1. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
.\venv\Scripts\activate     # Windows
# source venv/bin/activate  # macOS/Linux

# Install dependencies (dlib build may take several minutes)
pip install -r requirements.txt

# Configure environment
cp ../.env.example .env
# Edit .env with your Supabase URL, keys, and JWT secret

# Run development server
uvicorn main:app --reload --port 8000
```

API docs available at: http://localhost:8000/api/docs

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Set VITE_API_BASE_URL=http://localhost:8000

# Run dev server
npm run dev
```

Frontend available at: http://localhost:5173

---

## Docker Deployment

```bash
# Copy and fill in environment variables
cp .env.example .env

# Build and start all services
docker-compose up --build

# Frontend: http://localhost:80
# Backend:  http://localhost:8000
# API Docs: http://localhost:8000/api/docs
```

---

## Required Supabase Tables

Run these SQL statements in your Supabase SQL editor:

```sql
-- Teachers
CREATE TABLE teachers (
  teacher_id SERIAL PRIMARY KEY,
  username   TEXT UNIQUE NOT NULL,
  password   TEXT NOT NULL,
  name       TEXT NOT NULL
);

-- Students
CREATE TABLE students (
  student_id       SERIAL PRIMARY KEY,
  name             TEXT NOT NULL,
  face_embedding   JSONB,          -- Legacy single embedding
  face_embeddings  JSONB DEFAULT '[]'::jsonb,  -- Multi-embedding array
  voice_embedding  JSONB
);

-- Subjects
CREATE TABLE subjects (
  subject_id   SERIAL PRIMARY KEY,
  subject_code TEXT UNIQUE NOT NULL,
  name         TEXT NOT NULL,
  section      TEXT NOT NULL,
  teacher_id   INTEGER REFERENCES teachers(teacher_id) ON DELETE CASCADE
);

-- Enrollment join table
CREATE TABLE subject_students (
  id         SERIAL PRIMARY KEY,
  student_id INTEGER REFERENCES students(student_id) ON DELETE CASCADE,
  subject_id INTEGER REFERENCES subjects(subject_id) ON DELETE CASCADE,
  UNIQUE(student_id, subject_id)
);

-- Attendance logs
CREATE TABLE attendance_logs (
  log_id     SERIAL PRIMARY KEY,
  student_id INTEGER REFERENCES students(student_id) ON DELETE CASCADE,
  subject_id INTEGER REFERENCES subjects(subject_id) ON DELETE CASCADE,
  timestamp  TIMESTAMPTZ NOT NULL,
  is_present BOOLEAN NOT NULL DEFAULT FALSE
);

-- Indexes for common queries
CREATE INDEX idx_attendance_student ON attendance_logs(student_id);
CREATE INDEX idx_attendance_subject ON attendance_logs(subject_id);
CREATE INDEX idx_subject_students_subject ON subject_students(subject_id);
CREATE INDEX idx_subjects_teacher ON subjects(teacher_id);
```

---

## API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/teacher/login` | — | Teacher login |
| POST | `/api/auth/teacher/register` | — | Teacher registration |
| POST | `/api/auth/student/face-login` | — | Student face recognition login |
| POST | `/api/auth/student/register` | — | Student registration with face+voice |
| POST | `/api/auth/refresh` | — | Refresh JWT token |
| GET | `/api/subjects` | Teacher | List teacher's subjects |
| POST | `/api/subjects` | Teacher | Create subject |
| DELETE | `/api/subjects/{id}` | Teacher | Delete subject |
| POST | `/api/subjects/enroll` | Student | Enroll by code |
| DELETE | `/api/subjects/unenroll/{id}` | Student | Unenroll |
| POST | `/api/attendance/image` | Teacher | Face recognition from photos |
| POST | `/api/attendance/voice` | Teacher | Voice identification from audio |
| POST | `/api/attendance/confirm` | Teacher | Save confirmed attendance |
| GET | `/api/attendance/history` | Teacher | Attendance records |
| GET | `/api/attendance/my-history` | Student | Student's own attendance |
| GET | `/api/qr/{code}` | — | Get QR code PNG |
| GET | `/api/health` | — | Health check |

---

## Running Tests

```bash
cd backend
pytest tests/ -v --cov=app
```

---

## Face Recognition Improvements (v2)

| Issue | Fix |
|-------|-----|
| Single embedding per student | Multiple embeddings stored per student (`face_embeddings` array) |
| Distance-only scoring | Combined SVM probability + L2 distance score |
| False positives in groups | Non-maximum suppression: each student ID assigned to at most one face per image |
| Hard-coded threshold | Configurable via `FACE_THRESHOLD` env variable |
| Model reloaded each request | Module-level singleton, loaded once at startup |

---

## Tech Stack

**Backend:** FastAPI · Pydantic v2 · Supabase · python-jose JWT · bcrypt · dlib · scikit-learn · Resemblyzer · librosa · segno  
**Frontend:** React 19 · TypeScript · Tailwind CSS · React Router v7 · TanStack Query · Zustand · Framer Motion · React Hook Form · Zod · Axios  
**Infra:** Docker · nginx · GitHub Actions (optional)
