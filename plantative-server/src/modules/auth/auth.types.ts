import { z } from 'zod';

export enum UserRole {
  FARMER = 'farmer',
  INSURANCE_AGENT = 'insurance_agent',
  ADMIN = 'admin',
  VERIFIER = 'verifier',
}

export const userSchema = z.object({
  email: z.string().email().optional(),
  password: z.string().min(8).optional(),
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/),
  role: z.nativeEnum(UserRole).default(UserRole.FARMER),
  location: z.object({
    type: z.literal('Point'),
    coordinates: z.tuple([z.number(), z.number()]),
  }).optional(),
  farmDetails: z.object({
    farmSize: z.number().positive(),
    soilType: z.string(),
    primaryCrops: z.array(z.string()),
    irrigationType: z.string(),
  }).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
  deviceId: z.string().optional(),
});

export const otpSendSchema = z.object({
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/),
});

export const otpVerifySchema = z.object({
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/),
  otp: z.string().length(6),
  deviceId: z.string().optional(),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string(),
});

export type UserInput = z.infer<typeof userSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type OtpSendInput = z.infer<typeof otpSendSchema>;
export type OtpVerifyInput = z.infer<typeof otpVerifySchema>;