#!/usr/bin/env node

// Import the worker
import { emailWorker } from '../lib/workers/email-worker';

console.log('🚀 Email worker started');
console.log('📧 Listening for email jobs...');
console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
console.log(`📊 Redis: ${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || '6379'}`);

// The worker will automatically start processing jobs
// Keep the process alive
process.on('SIGINT', async () => {
  console.log('\n📧 Gracefully shutting down email worker...');
  await emailWorker.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n📧 Gracefully shutting down email worker...');
  await emailWorker.close();
  process.exit(0);
}); 