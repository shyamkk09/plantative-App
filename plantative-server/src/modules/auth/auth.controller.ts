import { Request, Response } from 'express';
import { authService } from './auth.service';
import { successResponse } from '../../utils/responseFormatter';
import { asyncHandler } from '../../middlewares/error.middleware';
import { UserInput, LoginInput } from './auth.types';

export class AuthController {
  register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await authService.register(req.body as UserInput);
    res.status(201).json(successResponse(result, 'User registered successfully'));
  });

  login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await authService.login(req.body as LoginInput);
    res.json(successResponse(result, 'Login successful'));
  });

  sendOtp = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    await authService.sendOtp(req.body.phone);
    res.json(successResponse(null, 'OTP sent successfully'));
  });

  verifyOtp = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await authService.verifyOtp(req.body);
    res.json(successResponse(result, 'OTP verified, login successful'));
  });

  refreshToken = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { refreshToken } = req.body;
    const tokens = await authService.refreshToken(refreshToken);
    res.json(successResponse(tokens, 'Token refreshed'));
  });

  logout = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.substring(7);
    await authService.logout(req.user!.userId, token!);
    res.json(successResponse(null, 'Logged out successfully'));
  });

  logoutAll = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    await authService.logoutAll(req.user!.userId);
    res.json(successResponse(null, 'Logged out from all devices'));
  });

  getProfile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    // User already attached by auth middleware
    res.json(successResponse(req.user));
  });
}

export const authController = new AuthController();