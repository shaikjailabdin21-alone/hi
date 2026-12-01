import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { clearTestOutbox } from '../src/emails/emailService.js';

let mongoServer;

export async function setupTestDatabase() {
  process.env.NODE_ENV = 'test';
  process.env.VITEST = 'true';

  if (process.env.TEST_MONGODB_URI) {
    await mongoose.connect(process.env.TEST_MONGODB_URI);
    return;
  }

  mongoServer = await MongoMemoryServer.create({
    instance: { launchTimeout: 30000 },
  });
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
}

export async function clearTestDatabase() {
  clearTestOutbox();
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

export async function teardownTestDatabase() {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
}
