import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import mongoSanitize from 'express-mongo-sanitize';
import hpp from 'hpp';

import { errorHandler } from './middlewares/error.middleware';
import { apiLimiter } from './middlewares/rateLimit.middleware';
import { requestTimeout } from './middlewares/timeout.middleware';
import authRoutes from './modules/auth/auth.routes';
import cropRoutes from './modules/crop/crop.routes';
import claimRoutes from './modules/claim/claim.routes';
import insuranceRoutes from './modules/insurance/insurance.routes';
import officerRoutes from './modules/officer/officer.routes';
import { logger } from './utils/logger';
import { env } from './config/env.config';

const app = express();

// ─── Security ────────────────────────────────────────────────────────────────

app.use(helmet());
app.use(
  cors({
    origin: env.NODE_ENV === 'production'
      ? (process.env.CLIENT_URL ?? false)
      : '*',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// ─── Performance ─────────────────────────────────────────────────────────────

app.use(compression());

// ─── Request timeout (30 s) ───────────────────────────────────────────────────

app.use(requestTimeout(30_000));

// ─── Rate limiting ────────────────────────────────────────────────────────────

app.use('/api/', apiLimiter);

// ─── Body parsing (with malformed-JSON guard) ─────────────────────────────────

app.use((req: Request, res: Response, next: NextFunction) => {
  express.json({ limit: '10mb' })(req, res, (err) => {
    if (err) {
      // Express throws a SyntaxError for malformed JSON — catch here
      logger.warn(`[BAD JSON] ${req.method} ${req.path}: ${(err as Error).message}`);
      res.status(400).json({ success: false, message: 'Malformed JSON body' });
      return;
    }
    next();
  });
});
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── Data sanitization ────────────────────────────────────────────────────────

app.use(mongoSanitize());   // prevents NoSQL injection via $-prefixed keys
app.use(hpp());             // prevents HTTP Parameter Pollution

// ─── Request logging ──────────────────────────────────────────────────────────

app.use((req: Request, _res: Response, next: NextFunction) => {
  logger.info(`→ ${req.method} ${req.path}`, {
    ip: req.ip,
    ua: req.get('user-agent'),
  });
  next();
});

// ─── Health check (no auth, no rate-limit) ────────────────────────────────────

app.get('/health', (_req: Request, res: Response) => {
  res.json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: env.NODE_ENV,
    version: process.env.npm_package_version ?? '1.0.0',
  });
});

// ─── API routes ───────────────────────────────────────────────────────────────

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/crops', cropRoutes);
app.use('/api/v1/claims', claimRoutes);
app.use('/api/v1/insurance', insuranceRoutes);
app.use('/api/v1/officer', officerRoutes);

// ─── 404 handler ──────────────────────────────────────────────────────────────

app.use((req: Request, res: Response) => {
  logger.warn(`[404] ${req.method} ${req.path}`);
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found`,
  });
});

// ─── Global error handler (must be last) ─────────────────────────────────────

app.use(errorHandler);

export default app;