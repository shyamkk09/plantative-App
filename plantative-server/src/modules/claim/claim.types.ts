import { z } from 'zod';

export enum ClaimStatus {
  DRAFT = 'draft',
  SUBMITTED = 'submitted',
  UNDER_REVIEW = 'under_review',
  VERIFICATION_SCHEDULED = 'verification_scheduled',
  VERIFIED = 'verified',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  PAYOUT_PROCESSING = 'payout_processing',
  PAYOUT_COMPLETED = 'payout_completed',
}

export enum DamageType {
  DROUGHT = 'drought',
  FLOOD = 'flood',
  PEST_ATTACK = 'pest_attack',
  DISEASE = 'disease',
  HAILSTORM = 'hailstorm',
  FIRE = 'fire',
  OTHER = 'other',
}

export const claimSubmissionSchema = z.object({
  insurancePolicyId: z.string(),
  damageType: z.nativeEnum(DamageType),
  damageDate: z.string().datetime(),
  estimatedAreaAffected: z.number().positive(),
  estimatedLossPercentage: z.number().min(0).max(100),
  description: z.string().min(10),
  location: z.object({
    latitude: z.number(),
    longitude: z.number(),
  }),
  images: z.array(z.string().url()).min(1),
});

export type ClaimSubmissionInput = z.infer<typeof claimSubmissionSchema>;