import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import { authRouter } from './routes/authRoutes.js';
import { readingRouter } from './routes/readingRoutes.js';
import { tariffRouter } from './routes/tariffRoutes.js';
import { dashboardRouter } from './routes/dashboardRoutes.js';
import { errorHandler, notFoundHandler } from './utils/errors.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:'],
        },
      },
    })
  );
  const allowedOrigins = new Set(
    env.clientOrigin
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean)
  );
  if (process.env.VERCEL_URL) {
    allowedOrigins.add(`https://${process.env.VERCEL_URL}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    allowedOrigins.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    })
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'powerpulse-api' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/readings', readingRouter);
  app.use('/api/tariff', tariffRouter);
  app.use('/api', dashboardRouter);

  if (process.env.SERVE_CLIENT === 'true') {
    const clientDistDir = path.resolve(__dirname, '../../client/dist');
    const indexFile = path.join(clientDistDir, 'index.html');
    if (fs.existsSync(indexFile)) {
      app.use(express.static(clientDistDir));
      app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
        res.sendFile(indexFile);
      });
    }
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
