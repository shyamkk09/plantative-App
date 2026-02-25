import { Server } from 'http';
import { disconnectDB } from '../config/db.config';
import { redis } from '../config/redis.config';
import { env } from '../config/env.config';
import { logger } from './logger';

let isShuttingDown = false;

/**
 * Gracefully shuts down the HTTP server, MongoDB, and Redis.
 * Guards against double-invocation so SIGINT + SIGTERM don't race.
 */
export const gracefulShutdown = (
    server: Server,
    signal: string
) => async (): Promise<void> => {
    if (isShuttingDown) return;
    isShuttingDown = true;

    logger.warn(`[SHUTDOWN] ${signal} received. Closing server gracefully...`);

    // Stop accepting new connections — give in-flight requests 10 s to finish
    server.close(async () => {
        try {
            logger.info('[SHUTDOWN] HTTP server closed');

            await disconnectDB();
            logger.info('[SHUTDOWN] MongoDB disconnected');

            if (env.REDIS_ENABLED === 'true') {
                const client = redis.getClient();
                if (client) {
                    await client.quit();
                    logger.info('[SHUTDOWN] Redis connection closed');
                }
            }

            logger.info('[SHUTDOWN] ✅ Clean exit');
            process.exit(0);
        } catch (err) {
            logger.error('[SHUTDOWN] Error during shutdown', err);
            process.exit(1);
        }
    });

    // Force-kill if shutdown takes too long
    setTimeout(() => {
        logger.error('[SHUTDOWN] ⛔ Graceful shutdown timed out — forcing exit');
        process.exit(1);
    }, 10_000).unref();
};
