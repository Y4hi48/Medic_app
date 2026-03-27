import { ConnectionOptions } from 'bullmq';

// Check if Redis is available/configured
const isRedisConfigured = () => {
  // In build mode or when Next.js is building, disable Redis entirely
  if (process.env.NODE_ENV === 'test' || process.env.NODE_ENV === undefined || process.env.NEXT_PHASE === 'phase-production-build') {
    return false;
  }
  
  // If no Redis host is configured, don't enable queue
  if (!process.env.REDIS_HOST || process.env.REDIS_HOST.trim() === '') {
    return false;
  }
  
  // Additional checks for build/CI environments
  if (process.env.CI === 'true' || process.env.VERCEL === '1' || process.env.NETLIFY === 'true') {
    return false;
  }
  
  return true;
};

export const redisConnection: ConnectionOptions = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '0'),
  maxRetriesPerRequest: null, // Disable retries for faster build
  retryDelayOnFailover: 100,
  enableReadyCheck: false,
  // Add connection timeout to fail faster during build
  connectTimeout: 1000, // Reduced timeout
  lazyConnect: true, // Don't connect immediately
};

export const queueConfig = {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: 100, // Keep last 100 completed jobs
    removeOnFail: 50,      // Keep last 50 failed jobs
    attempts: 3,
    backoff: {
      type: 'exponential' as const,
      delay: 2000,
    },
  },
};

export const isQueueEnabled = isRedisConfigured();

// Console log for debugging
if (process.env.NODE_ENV !== 'production') {
  console.log(`📧 Email Queue Status: ${isQueueEnabled ? 'ENABLED' : 'DISABLED'} (Redis: ${process.env.REDIS_HOST || 'not configured'})`);
} 