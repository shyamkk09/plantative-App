export interface LoginInput {
  email: string;
  password: string;
}

export interface OtpSendInput {
  phone: string;
}

export interface OtpVerifyInput {
  phone: string;
  otp: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  data: {
    user: any;
    tokens: {
      accessToken: string;
      refreshToken: string;
    };
  };
}