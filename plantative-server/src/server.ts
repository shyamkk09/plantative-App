import http from 'http';
import net from 'net';
import app from './app';
import { connectDB } from './config/db.config';
import { env } from './config/env.config';
import { logger } from './utils/logger';
import { gracefulShutdown } from './utils/shutdown';

// ─── Port helpers ───────────────────────────────────────────────────────────

/**
 * Checks whether a TCP port is free on localhost.
 */
const isPortFree = (port: number): Promise<boolean> =>
  new Promise((resolve) => {
    const tester = net
      .createServer()
      .once('error', () => resolve(false))
      .once('listening', () => tester.close(() => resolve(true)))
      .listen(port, '0.0.0.0');
  });

/**
 * Finds the next free port starting from `startPort`.
 * In production we never auto-switch — we fail fast instead.
 */
const findAvailablePort = async (startPort: number): Promise<number> => {
  let port = startPort;
  while (!(await isPortFree(port))) {
    if (env.NODE_ENV !== 'development') {
      logger.error(
        `[FATAL] Port ${port} is in use and auto-switching is disabled in production.`
      );
      process.exit(1);
    }
    logger.warn(
      `⚠️  Port ${port} is already in use. Trying ${port + 1}...`
    );
    port += 1;
    if (port > startPort + 10) {
      logger.error('[FATAL] Could not find a free port in range. Exiting.');
      process.exit(1);
    }
  }
  return port;
};

// ─── Startup ─────────────────────────────────────────────────────────────────

const startServer = async (): Promise<void> => {
  // 1. Connect to MongoDB first — fail fast if unavailable
  await connectDB();

  // 2. Resolve a free port
  const desiredPort = parseInt(env.PORT, 10);
  const port = await findAvailablePort(desiredPort);

  if (port !== desiredPort) {
    logger.warn(`⚠️  [PORT SWITCH] Using port ${port} instead of ${desiredPort}`);
  }

  // 3. Create HTTP server from Express app
  const server = http.createServer(app);

  // 4. Set keep-alive timeout to avoid lingering connections in prod
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;

  // 5. Start listening — handles race condition between isPortFree() and listen()
  const tryListen = (listenPort: number): void => {
    server.removeAllListeners('error');

    server.on('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'EADDRINUSE') {
        if (env.NODE_ENV !== 'development') {
          logger.error(`[FATAL] Port ${listenPort} is in use in production — exiting.`);
          process.exit(1);
        }
        const nextPort = listenPort + 1;
        logger.warn(`⚠️  Port ${listenPort} race-conflict — retrying on ${nextPort}...`);
        tryListen(nextPort);
      } else {
        logger.error('[FATAL] HTTP server error', { code: err.code, message: err.message });
        process.exit(1);
      }
    });

    server.listen(listenPort, () => {
      logger.info('─────────────────────────────────────────');
      logger.info(`🚀  Server started`);
      logger.info(`    Environment : ${env.NODE_ENV}`);
      logger.info(`    Port        : ${listenPort}`);
      logger.info(`    MongoDB     : connected`);
      logger.info(`    Redis       : ${env.REDIS_ENABLED === 'true' ? 'enabled' : 'disabled'}`);
      logger.info('─────────────────────────────────────────');
    });
  };

  tryListen(port);


  // 6. Graceful shutdown on OS signals
  process.on('SIGTERM', gracefulShutdown(server, 'SIGTERM'));
  process.on('SIGINT', gracefulShutdown(server, 'SIGINT'));

  // 7. Process-level safety guards (prevent zombie crash)
  process.on('uncaughtException', (err) => {
    logger.error('[FATAL] Uncaught Exception — shutting down', {
      error: err.message,
      stack: err.stack,
    });
    gracefulShutdown(server, 'uncaughtException')();
  });

  process.on('unhandledRejection', (reason) => {
    logger.error('[FATAL] Unhandled Promise Rejection — shutting down', {
      reason,
    });
    gracefulShutdown(server, 'unhandledRejection')();
  });
};

// ─── Boot ────────────────────────────────────────────────────────────────────

startServer().catch((err) => {
  logger.error('[FATAL] Failed to start server', {
    error: err.message,
    stack: err.stack,
  });
  process.exit(1);
});