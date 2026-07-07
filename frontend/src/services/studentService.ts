import api from "./api";

export const studentService = {
  async getProfile() {
    const { data } = await api.get("/api/students/me");
    return data;
  },

  async getMySubjects() {
    const { data } = await api.get("/api/students/my-subjects");
    return data;
  },

  async addFacePhoto(imageFile: File) {
    const form = new FormData();
    form.append("image", imageFile);
    const { data } = await api.post("/api/students/add-face-photo", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },
};
