import jwt from 'jsonwebtoken';
import { env } from '../../config/env.config';
import { redis } from '../../config/redis.config';
import { User, IUser } from './auth.model';
import { UserInput, LoginInput, UserRole, OtpVerifyInput } from './auth.types';
import { AppError } from '../../middlewares/error.middleware';
import { logger } from '../../utils/logger';

interface TokenPayload {
  userId: string;
  role: UserRole;
  type: 'access' | 'refresh';
}

export class AuthService {
  private generateTokens(userId: string, role: UserRole) {
    const accessPayload: TokenPayload = { userId, role, type: 'access' };
    const refreshPayload: TokenPayload = { userId, role, type: 'refresh' };

    const accessToken = jwt.sign(accessPayload, env.JWT_ACCESS_SECRET, {
      expiresIn: env.JWT_ACCESS_EXPIRATION as any,
    });

    const refreshToken = jwt.sign(refreshPayload, env.JWT_REFRESH_SECRET, {
      expiresIn: env.JWT_REFRESH_EXPIRATION as any,
    });

    return { accessToken, refreshToken };
  }

  async register(userData: UserInput): Promise<{ user: Partial<IUser>; tokens: { accessToken: string; refreshToken: string } }> {
    const existingUser = await User.findOne({
      $or: [{ email: userData.email }, { phone: userData.phone }]
    });

    if (existingUser) {
      throw new AppError(409, 'USER_EXISTS', 'User with this email or phone already exists');
    }

    const user = new User(userData);
    await user.save();

    const tokens = this.generateTokens(user._id.toString(), user.role);

    // Store refresh token
    user.refreshTokens.push({ token: tokens.refreshToken, createdAt: new Date() });
    await user.save();

    logger.info(`New user registered: ${user.email}`);

    const userResponse = user.toObject();
    delete (userResponse as any).password;
    delete (userResponse as any).refreshTokens;

    return { user: userResponse, tokens };
  }

  async login(credentials: LoginInput): Promise<{ user: Partial<IUser>; tokens: { accessToken: string; refreshToken: string } }> {
    const user = await User.findOne({ email: credentials.email }).select('+password');

    if (!user || !(await user.comparePassword(credentials.password))) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    const tokens = this.generateTokens(user._id.toString(), user.role);

    // Add new refresh token, limit to 5 per user
    user.refreshTokens.push({
      token: tokens.refreshToken,
      deviceId: credentials.deviceId,
      createdAt: new Date()
    });

    if (user.refreshTokens.length > 5) {
      user.refreshTokens = user.refreshTokens.slice(-5);
    }

    user.lastLogin = new Date();
    await user.save();

    logger.info(`User logged in: ${user.email}`);

    const userResponse = user.toObject();
    delete (userResponse as any).password;
    delete (userResponse as any).refreshTokens;

    return { user: userResponse, tokens };
  }

  async sendOtp(phone: string): Promise<void> {
    let user = await User.findOne({ phone });
    if (!user) {
      // Create a default farmer user if it doesn't exist
      user = new User({
        firstName: 'Farmer',
        lastName: 'User',
        phone,
        role: UserRole.FARMER,
      });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.otpCode = otp;
    user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry

    await user.save();

    // In a real app, integrate Twilio or similar SMS gateway here
    logger.info(`[MOCK SMS] OTP for ${phone} is: ${otp}`);
    console.log(`[MOCK SMS] OTP for ${phone} is: ${otp}`);
  }

  async verifyOtp(data: OtpVerifyInput): Promise<{ user: Partial<IUser>; tokens: { accessToken: string; refreshToken: string } }> {
    const user = await User.findOne({ phone: data.phone }).select('+otpCode +otpExpiry');

    if (!user || user.otpCode !== data.otp) {
      throw new AppError(401, 'INVALID_OTP', 'Invalid or expired OTP');
    }

    if (!user.otpExpiry || user.otpExpiry < new Date()) {
      throw new AppError(401, 'EXPIRED_OTP', 'OTP has expired. Please request a new one.');
    }

    // Mark as verified
    user.isPhoneVerified = true;
    user.otpCode = undefined;
    user.otpExpiry = undefined;

    const tokens = this.generateTokens(user._id.toString(), user.role);

    user.refreshTokens.push({
      token: tokens.refreshToken,
      deviceId: data.deviceId,
      createdAt: new Date()
    });

    if (user.refreshTokens.length > 5) {
      user.refreshTokens = user.refreshTokens.slice(-5);
    }

    user.lastLogin = new Date();
    await user.save();

    logger.info(`User logged in via OTP: ${user.phone}`);

    const userResponse = user.toObject();
    delete (userResponse as any).password;
    delete (userResponse as any).refreshTokens;
    delete (userResponse as any).otpCode;
    delete (userResponse as any).otpExpiry;

    return { user: userResponse, tokens };
  }

  async refreshToken(token: string): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET) as TokenPayload;

      const user = await User.findById(decoded.userId);
      if (!user) throw new AppError(401, 'USER_NOT_FOUND', 'User not found');

      const tokenExists = user.refreshTokens.some(t => t.token === token);
      if (!tokenExists) {
        throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Token not found or revoked');
      }

      // Rotate refresh token
      const tokens = this.generateTokens(user._id.toString(), user.role);

      user.refreshTokens = user.refreshTokens.filter(t => t.token !== token);
      user.refreshTokens.push({ token: tokens.refreshToken, createdAt: new Date() });
      await user.save();

      return tokens;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new AppError(401, 'REFRESH_TOKEN_EXPIRED', 'Refresh token has expired');
      }
      throw error;
    }
  }

  async logout(userId: string, token: string): Promise<void> {
    await User.findByIdAndUpdate(userId, {
      $pull: { refreshTokens: { token } }
    });

    // Blacklist token for remaining access token lifetime
    await redis.set(`blacklist:${token}`, 'true', 15 * 60); // 15 minutes

    logger.info(`User logged out: ${userId}`);
  }

  async logoutAll(userId: string): Promise<void> {
    const user = await User.findById(userId);
    if (user) {
      // Blacklist all refresh tokens
      for (const rt of user.refreshTokens) {
        await redis.set(`blacklist:${rt.token}`, 'true', 7 * 24 * 60 * 60);
      }
      user.refreshTokens = [];
      await user.save();
    }
  }
}

export const authService = new AuthService();