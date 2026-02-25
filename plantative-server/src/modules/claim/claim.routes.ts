import { Router } from 'express';
import { cropController } from '../crop/crop.controller';
import { authenticate } from '../../middlewares/auth.middleware';
import { upload } from '../../middlewares/upload.middleware';
import { validate } from '../../middlewares/validation.middleware';
import { z } from 'zod';

const router = Router();

const analysisSchema = z.object({
  body: z.object({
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
  }),
});

router.use(authenticate);

router.post(
  '/analyze',
  upload.single('image'),
  validate(analysisSchema),
  cropController.analyzeCrop
);

router.get('/history', cropController.getHistory);
router.get('/trends', cropController.getTrends);
router.get('/:id', cropController.getAnalysis);

export default router;