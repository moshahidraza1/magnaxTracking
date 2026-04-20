import dotenv from 'dotenv';

dotenv.config();

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET || 'replace-me',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  deviceSharedToken: process.env.DEVICE_SHARED_TOKEN || 'replace-me',
  enableWorker: process.env.ENABLE_WORKER !== 'false',
};

export default env;
