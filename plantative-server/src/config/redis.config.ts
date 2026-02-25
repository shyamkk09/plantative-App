import { env } from './env.config';
import Redis from 'ioredis';
import { logger } from '../utils/logger';
class RedisClient {
  private client: Redis | null = null;

  constructor() {
    if (env.REDIS_ENABLED !== 'true') {
      logger.info('Redis disabled in development mode');
      return;
    }

    this.client = new Redis(env.REDIS_URL || 'redis://localhost:6379', {
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      maxRetriesPerRequest: 3,
    });

    this.client.on('connect', () => logger.info('Redis connected'));
    this.client.on('error', (err) => logger.error('Redis error:', err));
  }

  async get(key: string): Promise<string | null> {
    if (!this.client) return null;
    return this.client.get(key);
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (!this.client) return;
    if (ttlSeconds) {
      await this.client.setex(key, ttlSeconds, value);
    } else {
      await this.client.set(key, value);
    }
  }

  async del(key: string): Promise<void> {
    if (!this.client) return;
    await this.client.del(key);
  }

  async exists(key: string): Promise<number> {
    if (!this.client) return 0;
    return this.client.exists(key);
  }

  getClient(): Redis | null {
    return this.client;
  }
}

export const redis = new RedisClient();