import mongoose from 'mongoose';
import { config } from '../src/config/env.js';
import { connectMongo } from '../src/config/db.js';
import { User } from '../src/models/User.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Usage: npm run set-admin -- user@example.com');
  process.exit(1);
}

await connectMongo(config.mongoUri);
const user = await User.findOneAndUpdate({ email }, { $set: { role: 'admin', isActive: true } }, { new: true });

if (!user) {
  console.error(`No user found with email: ${email}`);
  await mongoose.disconnect();
  process.exit(1);
}

console.log(`Updated ${user.email} to role: ${user.role}`);
await mongoose.disconnect();
