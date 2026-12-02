import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let memoryServer = null;

export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  const uri = process.env.MONGODB_URI;
  const forceMemory = process.env.USE_MEMORY_DB === 'true' || process.env.NODE_ENV === 'test';

  if (!forceMemory && uri) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
      return;
    } catch {
      await mongoose.disconnect().catch(() => {});
    }
  }

  memoryServer = await MongoMemoryServer.create();
  const memoryUri = memoryServer.getUri();
  await mongoose.connect(memoryUri);
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
