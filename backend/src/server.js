import dotenv from 'dotenv';
dotenv.config({ path: new URL('../.env', import.meta.url), quiet: true });
import mongoose from 'mongoose';
import app from './app.js';
import { connectDatabase } from './db.js';

const port = Number(process.env.PORT || 4000);
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be set to at least 32 characters.');
}
if (process.env.JWT_REFRESH_SECRET && process.env.JWT_REFRESH_SECRET.length < 32) {
  throw new Error('JWT_REFRESH_SECRET must be set to at least 32 characters.');
}
if (!process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI must be configured.');
}

mongoose.connection.on('error', (err) => {
  console.error('MongoDB connection error:', err.message);
});

// Bind HTTP port immediately so platform health checks pass while MongoDB warms up
const server = app.listen(port, () => console.log(`Fullness Labs API listening on ${port}`));

connectDatabase(process.env.MONGODB_URI).catch((err) => {
  console.error('Initial MongoDB connection failed:', err.message);
});

async function shutdown() {
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
