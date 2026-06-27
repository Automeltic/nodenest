import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env.example') });

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  host: process.env.HOST || '0.0.0.0',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/nodenest',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  registryUrl: process.env.REGISTRY_URL || 'http://localhost:4000',
  cdnUrl: process.env.CDN_URL || 'http://localhost:4001',
  storageDir: process.env.STORAGE_DIR || './data',
  maxComponentSize: parseInt(process.env.MAX_COMPONENT_SIZE || '10485760', 10),
  logLevel: process.env.LOG_LEVEL || 'info',
};
