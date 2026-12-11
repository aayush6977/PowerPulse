import { connectDatabase } from '../server/dist/config/db.js';
import { env } from '../server/dist/config/env.js';
import { createApp } from '../server/dist/app.js';

const app = createApp();

export default async function handler(req, res) {
  await connectDatabase(env.mongodbUri);
  return app(req, res);
}
