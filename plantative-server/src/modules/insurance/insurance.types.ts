import { z } from 'zod';

export enum InsuranceStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  EXPIRED = 'expired',
  CANCELLED = 'cancelled',
  CLAIMED = 'claimed',
}

export enum CoverageType {
  WEATHER_INDEX = 'weather_index',
  MULTI_PERIL = 'multi_peril',
  AREA_YIELD = 'area_yield',
  INDIVIDUAL_YIELD = 'individual_yield',
}

export const insurancePolicySchema = z.object({
  farmerId: z.string(),
  coverageType: z.nativeEnum(CoverageType),
  cropTypes: z.array(z.string()).min(1),
  coverageArea: z.number().positive(),
  sumInsured: z.number().positive(),
  premium: z.number().positive(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  location: z.object({
    latitude: z.number(),
    longitude: z.number(),
    village: z.string(),
    district: z.string(),
    state: z.string(),
  }),
  riskScore: z.number().min(0).max(100),
});

export const premiumCalculationSchema = z.object({
  cropType: z.string(),
  coverageArea: z.number().positive(),
  location: z.object({
    latitude: z.number(),
    longitude: z.number(),
  }),
  coverageType: z.nativeEnum(CoverageType).default(CoverageType.WEATHER_INDEX),
});

export type InsurancePolicyInput = z.infer<typeof insurancePolicySchema>;
export type PremiumCalculationInput = z.infer<typeof premiumCalculationSchema>;