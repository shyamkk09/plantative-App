import { Router } from 'express';
import { authController } from './auth.controller';
import { validate } from '../../middlewares/validation.middleware';
import { authenticate } from '../../middlewares/auth.middleware';
import { z } from 'zod';

const router = Router();

const registerSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8),
    firstName: z.string().min(2),
    lastName: z.string().min(2),
    phone: z.string(),
    role: z.enum(['farmer', 'insurance_agent', 'admin', 'verifier']).optional(),
    location: z.object({
      type: z.literal('Point'),
      coordinates: z.tuple([z.number(), z.number()]),
    }).optional(),
    farmDetails: z.object({
      farmSize: z.number(),
      soilType: z.string(),
      primaryCrops: z.array(z.string()),
      irrigationType: z.string(),
    }).optional(),
  }),
});

const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string(),
    deviceId: z.string().optional(),
  }),
});

const refreshSchema = z.object({
  body: z.object({
    refreshToken: z.string(),
  }),
});

router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.post('/otp/send', validate(z.object({ body: z.object({ phone: z.string() }) })), authController.sendOtp);
router.post('/otp/verify', validate(z.object({ body: z.object({ phone: z.string(), otp: z.string().length(6), deviceId: z.string().optional() }) })), authController.verifyOtp);
router.post('/refresh', validate(refreshSchema), authController.refreshToken);
router.post('/logout', authenticate, authController.logout);
router.post('/logout-all', authenticate, authController.logoutAll);
router.get('/profile', authenticate, authController.getProfile);

export default router;