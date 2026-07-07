import api from "./api";

export interface AttendanceEntry {
  student_id: number;
  name: string;
  status: "present" | "absent";
  source?: string;
  confidence?: number;
}

export interface AttendanceSession {
  subject_id: number;
  timestamp: string;
  mode: string;
  entries: AttendanceEntry[];
  logs: object[];
  total_present: number;
  total_absent: number;
  total_students: number;
}

export const attendanceService = {
  async processImages(subjectId: number, images: File[]): Promise<AttendanceSession> {
    const form = new FormData();
    form.append("subject_id", String(subjectId));
    images.forEach((img) => form.append("images", img));
    const { data } = await api.post("/api/attendance/image", form, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 120000, // Allow 2 min for AI processing
    });
    return data;
  },

  async processVoice(subjectId: number, audioFile: File): Promise<AttendanceSession> {
    const form = new FormData();
    form.append("subject_id", String(subjectId));
    form.append("audio", audioFile);
    const { data } = await api.post("/api/attendance/voice", form, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 120000,
    });
    return data;
  },

  async confirmAttendance(subjectId: number, timestamp: string, logs: object[]) {
    const { data } = await api.post("/api/attendance/confirm", { subject_id: subjectId, timestamp, logs });
    return data;
  },

  async getHistory() {
    const { data } = await api.get("/api/attendance/history");
    return data;
  },

  async getMyHistory() {
    const { data } = await api.get("/api/attendance/my-history");
    return data;
  },
};
