import { api } from "./api";

export const cropService = {
  analyzeCrop: async (formData: FormData) => {
    const res = await api.post("/crops/analyze", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res;
  },
  getHistory: async () => {
    const res = await api.get("/crops/history");
    return res.data;
  },
  getOfficerReports: async () => {
    const res = await api.get("/officer/reports");
    return res.data;
  }
};