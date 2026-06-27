import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { createClient } from 'redis';
import { config } from './config';
import authRoutes from './routes/auth';
import componentRoutes from './routes/components';
import searchRoutes from './routes/search';
import starRoutes from './routes/stars';
import resolveRoutes from './routes/resolve';

export async function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  const limiter = rateLimit({
    windowMs: 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api/', limiter);

  app.use('/api/auth', authRoutes);
  app.use('/api/components', componentRoutes);
  app.use('/api/search', searchRoutes);
  app.use('/api/stars', starRoutes);
  app.use('/api/resolve', resolveRoutes);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  app.get('/api/version', (_req, res) => {
    res.json({ version: '1.0.0', name: 'nodenest-registry' });
  });

  return app;
}

export async function startServer() {
  try {
    await mongoose.connect(config.mongodbUri);
    console.log('Connected to MongoDB');

    let redisClient = null;
    try {
      redisClient = createClient({ url: config.redisUrl });
      await redisClient.connect();
      console.log('Connected to Redis');
    } catch {
      console.warn('Redis unavailable, running without cache');
    }

    const app = await createApp();

    app.locals.redis = redisClient;

    app.listen(config.port, config.host, () => {
      console.log(`NodeNest Registry running at http://${config.host}:${config.port}`);
    });

    return app;
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}
