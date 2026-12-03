import fs from 'node:fs/promises';
import { config } from './config/env.js';
import { connectMongo, redactMongoHost } from './config/db.js';
import app from './app.js';

await fs.mkdir(config.uploadDir, { recursive: true });

try {
  await connectMongo(config.mongoUri);
} catch (err) {
  console.error(`Could not connect to MongoDB (${redactMongoHost(config.mongoUri)}):`, err.message);
  process.exit(1);
}

app.listen(config.port, () => {
  console.log(`MycoShield API listening on http://localhost:${config.port}`);
});
