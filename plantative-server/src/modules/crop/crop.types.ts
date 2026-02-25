import { z } from 'zod';

export enum CropStage {
  GERMINATION = 'germination',
  VEGETATIVE = 'vegetative',
  FLOWERING = 'flowering',
  FRUITING = 'fruiting',
  HARVEST = 'harvest',
}

export enum CropHealthStatus {
  HEALTHY = 'healthy',
  STRESSED = 'stressed',
  DISEASED = 'diseased',
  PEST_INFESTED = 'pest_infested',
  NUTRIENT_DEFICIENT = 'nutrient_deficient',
}

export const cropAnalysisSchema = z.object({
  imageUrl: z.string().url(),
  location: z.object({
    latitude: z.number(),
    longitude: z.number(),
    accuracy: z.number().optional(),
  }),
  capturedAt: z.string().datetime().optional(),
  metadata: z.object({
    deviceId: z.string().optional(),
    appVersion: z.string().optional(),
  }).optional(),
});

export type CropAnalysisInput = z.infer<typeof cropAnalysisSchema>;