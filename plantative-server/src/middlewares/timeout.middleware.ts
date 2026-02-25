import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

/**
 * Adds a per-request timeout. If the handler doesn't respond within
 * `timeoutMs`, sends a 503 and prevents the server from hanging forever.
 */
export const requestTimeout = (timeoutMs = 30_000) =>
    (req: Request, res: Response, next: NextFunction): void => {
        const timer = setTimeout(() => {
            if (!res.headersSent) {
                logger.warn(`[TIMEOUT] ${req.method} ${req.path} exceeded ${timeoutMs}ms`);
                res.status(503).json({
                    success: false,
                    message: 'Request timed out — please try again',
                });
            }
        }, timeoutMs);

        // Clear timer as soon as response is finished (no memory leak)
        res.on('finish', () => clearTimeout(timer));
        res.on('close', () => clearTimeout(timer));

        next();
    };
