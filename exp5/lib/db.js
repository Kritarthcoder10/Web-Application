// Database connection
// - If MONGODB_URI is set (e.g. MongoDB Atlas or a local mongod), connect to it.
// - Otherwise start a local MongoDB with mongodb-memory-server that stores data in
//   ./.data/db, so the demo needs no MongoDB installation and data survives restarts.
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';

let localServer = null;

export async function connectDB() {
  let uri = process.env.MONGODB_URI;

  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const dbPath = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..', '.data', 'db');
    fs.mkdirSync(dbPath, { recursive: true });
    localServer = await MongoMemoryServer.create({
      instance: { dbPath, storageEngine: 'wiredTiger', port: Number(process.env.LOCAL_MONGO_PORT || 27035) },
    });
    uri = localServer.getUri('librarydesk');
    console.log(`[db] MONGODB_URI not set → local MongoDB started (data in ${dbPath})`);
  }

  // Atlas: one cluster for all experiments, each in its own database
  await mongoose.connect(uri, process.env.MONGODB_URI ? { dbName: 'librarydesk', serverSelectionTimeoutMS: 15000 } : {});
  console.log(`[db] connected to ${mongoose.connection.name}`);
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (localServer) await localServer.stop({ doCleanup: false });
}
