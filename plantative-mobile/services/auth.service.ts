import { api } from "./api";
import { LoginInput, AuthResponse, OtpSendInput, OtpVerifyInput } from "../types/auth.types";

export const authService = {
  login: async (data: LoginInput): Promise<AuthResponse> => {
    const res = await api.post<AuthResponse>("/auth/login", data);
    return res.data;
  },
  sendOtp: async (data: OtpSendInput): Promise<{ success: boolean; message: string }> => {
    const res = await api.post("/auth/otp/send", data);
    return res.data;
  },
  verifyOtp: async (data: OtpVerifyInput): Promise<AuthResponse> => {
    const res = await api.post<AuthResponse>("/auth/otp/verify", data);
    return res.data;
  },
};