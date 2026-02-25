import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import { env } from '../config/env.config';

// ─── AppError ────────────────────────────────────────────────────────────────

export class AppError extends Error {
  public statusCode: number;
  public code: string;
  public isOperational: boolean;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    isOperational = true
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, AppError.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

// ─── Async wrapper ───────────────────────────────────────────────────────────

/**
 * Wraps async route handlers so errors are forwarded to Express error middleware
 * instead of causing unhandledRejection crashes.
 */
export const asyncHandler =
  (fn: Function) =>
    (req: Request, res: Response, next: NextFunction): void => {
      Promise.resolve(fn(req, res, next)).catch(next);
    };

// ─── Standard error response shape ───────────────────────────────────────────

const buildErrorResponse = (
  message: string,
  stack?: string
): Record<string, unknown> => ({
  success: false,
  message,
  ...(env.NODE_ENV === 'development' && stack ? { stack } : {}),
});

// ─── Global error handler ────────────────────────────────────────────────────

export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // Always log with full context
  logger.error('Request error', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    ip: req.ip,
  });

  // ── Operational (known) errors ────────────────────────────────────────────
  if (err instanceof AppError) {
    res
      .status(err.statusCode)
      .json(buildErrorResponse(err.message, err.stack));
    return;
  }

  // ── Mongoose validation error ─────────────────────────────────────────────
  if (err.name === 'ValidationError') {
    res.status(400).json(buildErrorResponse('Validation failed: ' + err.message));
    return;
  }

  // ── Mongoose duplicate key ─────────────────────────────────────────────────
  if (err.name === 'MongoServerError' && (err as any).code === 11000) {
    const field = Object.keys((err as any).keyValue ?? {})[0] ?? 'field';
    res
      .status(409)
      .json(buildErrorResponse(`Duplicate value for '${field}'`));
    return;
  }

  // ── Mongoose CastError (invalid ObjectId) ─────────────────────────────────
  if (err.name === 'CastError') {
    res.status(400).json(buildErrorResponse('Invalid resource ID format'));
    return;
  }

  // ── JWT errors ────────────────────────────────────────────────────────────
  if (err.name === 'JsonWebTokenError') {
    res.status(401).json(buildErrorResponse('Invalid authentication token'));
    return;
  }
  if (err.name === 'TokenExpiredError') {
    res.status(401).json(buildErrorResponse('Authentication token expired'));
    return;
  }

  // ── Malformed JSON body ───────────────────────────────────────────────────
  if (err.name === 'SyntaxError' && (err as any).status === 400) {
    res.status(400).json(buildErrorResponse('Malformed JSON in request body'));
    return;
  }

  // ── Fallback: unexpected / non-operational error ──────────────────────────
  if (env.NODE_ENV !== 'development') {
    // Never leak internals to client in production
    res.status(500).json(buildErrorResponse('An unexpected error occurred'));
  } else {
    res.status(500).json(buildErrorResponse(err.message, err.stack));
  }
};