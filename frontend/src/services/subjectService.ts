import api from "./api";

export interface Subject {
  subject_id: number;
  subject_code: string;
  name: string;
  section: string;
  teacher_id: number;
  total_students: number;
  total_classes: number;
}

export interface CreateSubjectPayload {
  subject_code: string;
  name: string;
  section: string;
}

export const subjectService = {
  async getSubjects(): Promise<Subject[]> {
    const { data } = await api.get("/api/subjects");
    return data;
  },

  async createSubject(payload: CreateSubjectPayload): Promise<Subject> {
    const { data } = await api.post("/api/subjects", payload);
    return data;
  },

  async deleteSubject(subjectId: number): Promise<void> {
    await api.delete(`/api/subjects/${subjectId}`);
  },

  async getSubjectStudents(subjectId: number) {
    const { data } = await api.get(`/api/subjects/${subjectId}/students`);
    return data;
  },

  async enrollByCode(subject_code: string) {
    const { data } = await api.post("/api/subjects/enroll", { subject_code });
    return data;
  },

  async unenroll(subjectId: number) {
    await api.delete(`/api/subjects/unenroll/${subjectId}`);
  },

  async getQRInfo(subjectCode: string) {
    const { data } = await api.get(`/api/qr/${subjectCode}/info`);
    return data;
  },

  getQRImageUrl(subjectCode: string): string {
    const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
    return `${base}/api/qr/${subjectCode}`;
  },
};
