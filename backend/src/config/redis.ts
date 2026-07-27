import {Redis} from 'ioredis';
import { config } from './index.js';
import { logger } from './logger.js';

// BullMQ requires maxRetriesPerRequest: null on the connection it manages
// This is a BullMQ-specific requirement, not a general Redis best practice
export const redisConnection = new Redis(config.REDIS_URL, {
  maxRetriesPerRequest: null,
});

redisConnection.on('error', (err) => {
  logger.error(`Redis connection error: ${err}`);
});

export async function checkRedisConnection(): Promise<void> {
  await redisConnection.ping();
  logger.info('Redis connected');
}
