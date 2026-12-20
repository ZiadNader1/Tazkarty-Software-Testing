/**
 * Database lifecycle helpers.
 *
 * Every suite gets a fresh mongodb-memory-server instance, so a suite can be
 * run alone, in any order, and always starts from an empty database. The
 * environment variables the SUT reads are set before any backend module is
 * imported (import.meta resolution order is handled by the caller: import this
 * module first).
 */
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod = null;

export async function startDb() {
  // Values the SUT reads at import time. Dummy values are enough: payment
  // intents are stubbed in this build (finding G1) and no mail is sent.
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_for_csc411_suite';
  process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || 'sk_test_dummy_for_suite';
  process.env.STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_dummy_for_suite';
  process.env.HUGGING_FACE_API_KEY = process.env.HUGGING_FACE_API_KEY || '';

  mongod = await MongoMemoryServer.create({
    instance: { dbName: 'tazkarty_test' },
  });
  const uri = mongod.getUri('tazkarty_test');
  process.env.MONGO_URI = uri;
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  return uri;
}

export async function stopDb() {
  await mongoose.connection.close().catch(() => {});
  if (mongod) await mongod.stop();
  mongod = null;
}

export async function resetDb() {
  const collections = await mongoose.connection.db.collections();
  for (const c of collections) {
    await c.deleteMany({});
  }
}
