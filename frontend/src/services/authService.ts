import api from "./api";
import { useAuthStore } from "../store/authStore";

export interface TeacherLoginPayload { username: string; password: string; }
export interface TeacherRegisterPayload { username: string; name: string; password: string; password_confirm: string; }

async function setTokens(data: any) {
  const store = useAuthStore.getState();
  const userId = data.user?.teacher_id ?? data.user?.student_id;
  store.setTokens(data.access_token, data.refresh_token, data.role, {
    id: userId,
    name: data.user?.name,
    username: data.user?.username,
    ...data.user,
  });
  return data;
}

export const authService = {
  async teacherLogin(payload: TeacherLoginPayload) {
    const { data } = await api.post("/api/auth/teacher/login", payload);
    return setTokens(data);
  },

  async teacherRegister(payload: TeacherRegisterPayload) {
    const { data } = await api.post("/api/auth/teacher/register", payload);
    return setTokens(data);
  },

  /**
   * Face login — send image as multipart FormData.
   * Returns { recognized: false } if face not in DB.
   */
  async studentFaceLogin(imageFile: File) {
    const form = new FormData();
    form.append("image", imageFile);
    const { data } = await api.post("/api/auth/student/face-login", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    if (data.recognized) {
      await setTokens(data);
    }
    return data;
  },

  async studentRegister(name: string, imageFile: File, voiceFile?: File) {
    const form = new FormData();
    form.append("name", name);
    form.append("image", imageFile);
    if (voiceFile) form.append("voice", voiceFile);
    const { data } = await api.post("/api/auth/student/register", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return setTokens(data);
  },

  async logout() {
    try { await api.post("/api/auth/logout"); } catch { /* no-op */ }
    useAuthStore.getState().clearAuth();
  },
};
