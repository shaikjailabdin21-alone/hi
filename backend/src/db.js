import mongoose from 'mongoose';

let connectPromise = null;

export async function connectDatabase(uri = process.env.MONGODB_URI) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (!uri) {
    throw new Error('MONGODB_URI must be configured.');
  }
  if (!connectPromise) {
    const isProd = String(process.env.NODE_ENV || '').trim().toLowerCase() === 'production';
    connectPromise = mongoose
      .connect(uri, {
        maxPoolSize: Number(process.env.MONGO_MAX_POOL_SIZE || 10),
        minPoolSize: Number(process.env.MONGO_MIN_POOL_SIZE || 1),
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 10000,
        socketTimeoutMS: 45000,
        family: 4,
        autoIndex: !isProd,
      })
      .catch((err) => {
        connectPromise = null;
        throw err;
      });
  }
  await connectPromise;
  return mongoose.connection;
}

export async function ensureDatabaseConnected() {
  if (mongoose.connection.readyState === 1) {
    return true;
  }
  if (mongoose.connection.readyState === 2 && connectPromise) {
    await connectPromise;
    return mongoose.connection.readyState === 1;
  }
  if (!process.env.MONGODB_URI) {
    return false;
  }
  await connectDatabase(process.env.MONGODB_URI);
  return mongoose.connection.readyState === 1;
}
