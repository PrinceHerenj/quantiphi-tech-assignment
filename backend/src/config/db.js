import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

const DEFAULT_URI = 'mongodb://127.0.0.1:27017/news_aggregator';

let memoryServer = null;
let connectionMode = 'disconnected';

/**
 * Connect to MongoDB using MONGODB_URI (or the local default).
 * If the real connection fails, transparently fall back to an
 * in-memory mongodb-memory-server instance so the app always boots.
 */
export async function connectDB(uri = process.env.MONGODB_URI || DEFAULT_URI) {
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
    connectionMode = 'mongodb';
    console.log(`[db] connected to ${uri}`);
  } catch (err) {
    console.warn(`[db] primary connection failed (${err.message}); falling back to mongodb-memory-server`);
    memoryServer = await MongoMemoryServer.create();
    const fallbackUri = memoryServer.getUri();
    await mongoose.connect(fallbackUri, { serverSelectionTimeoutMS: 5000 });
    connectionMode = 'memory';
    console.log(`[db] connected to in-memory MongoDB at ${fallbackUri}`);
  }

  mongoose.connection.on('error', (err) => {
    console.error('[db] connection error:', err.message);
  });

  return mongoose.connection;
}

export function isDBConnected() {
  return mongoose.connection.readyState === 1;
}

export function getConnectionMode() {
  return connectionMode;
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  connectionMode = 'disconnected';
}
