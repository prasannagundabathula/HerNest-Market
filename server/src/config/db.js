const mongoose = require('mongoose');
const env = require('./env');

let memoryServerInstance = null;

function isConnected() {
  return mongoose.connection.readyState === 1;
}

async function connectDB(uriOverride) {
  if (isConnected()) return mongoose.connection;

  const targetUri = uriOverride || env.MONGODB_URI;

  if (env.USE_IN_MEMORY_DB && !uriOverride) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServerInstance = await MongoMemoryServer.create({
      binary: { version: process.env.MONGOMS_VERSION || '6.0.14' },
      instance: { dbName: 'hernest_market' },
    });
    const memUri = memoryServerInstance.getUri();
    await mongoose.connect(memUri, { dbName: 'hernest_market' });
    console.log('Connected to local in-memory MongoDB instance (development mode).');
    return mongoose.connection;
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(targetUri, {
    serverSelectionTimeoutMS: 8000,
  });
  console.log(`Connected to MongoDB database: ${mongoose.connection.name}`);
  return mongoose.connection;
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
}

module.exports = { mongoose, connectDB, disconnectDB, isConnected };
