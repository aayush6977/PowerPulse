import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { createApp } from './app.js';

async function start(): Promise<void> {
  await connectDatabase(env.mongodbUri);
  const app = createApp();

  const server = app.listen(env.port, () => {
    console.log(`[PowerPulse] API listening on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}

start().catch((err) => {
  console.error('[PowerPulse] Failed to start server:', err);
  process.exit(1);
});
