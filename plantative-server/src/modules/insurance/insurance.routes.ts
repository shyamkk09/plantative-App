import { Router } from 'express';
import { insuranceController } from './insurance.controller';
import { authenticate } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validation.middleware';
import { z } from 'zod';

const router = Router();

const premiumSchema = z.object({
  body: z.object({
    cropType: z.string(),
    coverageArea: z.number().positive(),
    location: z.object({
      latitude: z.number(),
      longitude: z.number(),
    }),
    coverageType: z.enum(['weather_index', 'multi_peril', 'area_yield', 'individual_yield']).optional(),
  }),
});

const policySchema = z.object({
  body: z.object({
    coverageType: z.enum(['weather_index', 'multi_peril', 'area_yield', 'individual_yield']),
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
  }),
});

router.use(authenticate);

router.post('/calculate-premium', validate(premiumSchema), insuranceController.calculatePremium);
router.post('/policies', validate(policySchema), insuranceController.createPolicy);
router.get('/policies', insuranceController.getMyPolicies);
router.get('/policies/:id', insuranceController.getPolicyDetails);
router.patch('/policies/:id/status', ...insuranceController.updatePolicyStatus);

export default router;