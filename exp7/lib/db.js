// Database connection
// MONGODB_URI set → connect to it. Not set → local MongoDB (mongodb-memory-server), data in ./.data/db.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let localServer = null;

export async function connectDB() {
  let uri = process.env.MONGODB_URI;
  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const dbPath = path.join(ROOT, '.data', 'db');
    fs.mkdirSync(dbPath, { recursive: true });
    localServer = await MongoMemoryServer.create({
      instance: { dbPath, storageEngine: 'wiredTiger', port: Number(process.env.LOCAL_MONGO_PORT || 27037) },
    });
    uri = localServer.getUri('placementhub');
    console.log(`[db] MONGODB_URI not set → local MongoDB started (data in ${dbPath})`);
  }
  // Atlas: one cluster for all experiments, each in its own database
  await mongoose.connect(uri, process.env.MONGODB_URI ? { dbName: 'placementhub', serverSelectionTimeoutMS: 15000 } : {});
  console.log(`[db] connected to ${mongoose.connection.name}`);
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (localServer) await localServer.stop({ doCleanup: false });
}
