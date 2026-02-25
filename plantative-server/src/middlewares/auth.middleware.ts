import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.config';
import { redis } from '../config/redis.config';
import { AppError } from './error.middleware';
import { UserRole } from '../modules/auth/auth.types';

interface JwtPayload {
  userId: string;
  role: UserRole;
  type: 'access' | 'refresh';
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      throw new AppError(401, 'UNAUTHORIZED', 'No token provided');
    }

    const token = authHeader.substring(7);

    // Check blacklist
    if (env.REDIS_ENABLED === 'true') {
      const isBlacklisted = await redis.exists(`blacklist:${token}`);
      if (isBlacklisted) {
        throw new AppError(401, 'TOKEN_REVOKED', 'Token has been revoked');
      }
    }

    try {
      const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;
      req.user = decoded;
      next();
    } catch (err: any) {
      console.error('JWT Verification Error:', {
        message: err.message,
        secretPrefix: env.JWT_ACCESS_SECRET?.substring(0, 5),
        tokenPrefix: token.substring(0, 10),
      });

      if (err instanceof jwt.TokenExpiredError) {
        next(new AppError(401, 'TOKEN_EXPIRED', 'Token has expired'));
      } else {
        next(new AppError(401, 'INVALID_TOKEN', `Invalid token: ${err.message}`));
      }
    }
  } catch (error) {
    next(error);
  }
};

export const authorize = (...roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(new AppError(403, 'FORBIDDEN', 'Insufficient permissions'));
      return;
    }

    next();
  };
};