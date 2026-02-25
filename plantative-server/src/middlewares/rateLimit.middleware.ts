import rateLimit from 'express-rate-limit';
import { redis } from '../config/redis.config';
import { AppError } from './error.middleware';

// Custom rate limiter using Redis for distributed systems
export const createRateLimiter = (windowMs: number, maxRequests: number, keyPrefix: string) => {
  return async (req: any, res: any, next: any) => {
    const key = `${keyPrefix}:${req.ip}`;
    
    try {
      const current = await redis.get(key);
      const count = current ? parseInt(current) : 0;

      if (count >= maxRequests) {
        throw new AppError(429, 'RATE_LIMIT_EXCEEDED', 'Too many requests, please try again later');
      }

      await redis.set(key, (count + 1).toString(), Math.floor(windowMs / 1000));
      next();
    } catch (error) {
      next(error);
    }
  };
};

// Specific limiters
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts
  message: 'Too many authentication attempts',
  standardHeaders: true,
  legacyHeaders: false,
});

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // 60 requests per minute
  standardHeaders: true,
  legacyHeaders: false,
});