// Database connection
// MONGODB_URI set → connect to it (Atlas / local mongod).
// Not set → start a local MongoDB (mongodb-memory-server) that keeps data in ./.data/db.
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
      instance: { dbPath, storageEngine: 'wiredTiger', port: Number(process.env.LOCAL_MONGO_PORT || 27036) },
    });
    uri = localServer.getUri('campusboard');
    console.log(`[db] MONGODB_URI not set → local MongoDB started (data in ${dbPath})`);
  }
  // Atlas: one cluster for all experiments, each in its own database
  await mongoose.connect(uri, process.env.MONGODB_URI ? { dbName: 'campusboard', serverSelectionTimeoutMS: 15000 } : {});
  console.log(`[db] connected to ${mongoose.connection.name}`);
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (localServer) await localServer.stop({ doCleanup: false });
}

// JWT secret: JWT_SECRET from the environment, otherwise a random secret generated once
// and stored in .data/jwt-secret (so logins survive a restart during development).
export function getJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  const file = path.join(ROOT, '.data', 'jwt-secret');
  if (!fs.existsSync(file)) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, crypto.randomUUID() + crypto.randomUUID());
    console.log('[auth] JWT_SECRET not set → generated a development secret in .data/jwt-secret');
  }
  return fs.readFileSync(file, 'utf8').trim();
}
