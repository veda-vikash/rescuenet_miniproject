const mongoose = require('mongoose');

let memoryServer = null;
let dbStatus = {
  connected: false,
  mongoMode: 'disconnected',
  host: '',
  database: '',
};

/**
 * Connects to MongoDB using MONGO_URI.
 * Stores data in local MongoDB (visible in MongoDB Compass) when available.
 * In development, falls back to mongodb-memory-server only if local MongoDB is unreachable.
 */
const connectDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/rescuenet_platform';

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
    });
    dbStatus = {
      connected: true,
      mongoMode: 'local',
      host: conn.connection.host,
      database: conn.connection.name,
    };
    console.log(`MongoDB Connected (${conn.connection.name}): ${conn.connection.host}`);
    return { isMemory: false };
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      try {
        console.warn(`Local MongoDB unavailable (${err.message}). Starting in-memory MongoDB for development...`);
        const { MongoMemoryServer } = require('mongodb-memory-server');
        memoryServer = await MongoMemoryServer.create();
        const memUri = memoryServer.getUri();
        const conn = await mongoose.connect(memUri);
        dbStatus = {
          connected: true,
          mongoMode: 'memory',
          host: conn.connection.host,
          database: conn.connection.name,
        };
        console.log(`In-Memory MongoDB Connected: ${conn.connection.host}`);
        return { isMemory: true };
      } catch (memErr) {
        console.error('Failed to start in-memory MongoDB:', memErr.message);
        process.exit(1);
      }
    }
    console.error(`MongoDB Connection Error: ${err.message}`);
    process.exit(1);
  }
};

const getDbStatus = () => dbStatus;

module.exports = { connectDB, getDbStatus };
