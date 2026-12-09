import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;

export async function connectDB(uriOverride = null) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  let uri = uriOverride || env.mongodbUri;

  if (env.useInMemoryDb && !uriOverride) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.log('Using in-memory MongoDB instance for local development/testing');
  }

  await mongoose.connect(uri);
  console.log('MongoDB connected successfully');
  return mongoose.connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
