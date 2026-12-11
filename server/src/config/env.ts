import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load root .env if present (useful when running inside npm workspace)
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

function requireEnv(name: string, fallbackInDev?: string): string {
  const val = process.env[name]?.trim();
  if (val) return val;
  if (process.env.NODE_ENV !== 'production' && fallbackInDev !== undefined) {
    return fallbackInDev;
  }
  throw new Error(`Missing required environment variable: ${name}`);
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  mongodbUri: requireEnv('MONGODB_URI', 'mongodb://127.0.0.1:27017/powerpulse'),
  jwtSecret: requireEnv('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
};

if (env.jwtSecret.length < 16) {
  throw new Error('JWT_SECRET must be at least 16 characters long.');
}
