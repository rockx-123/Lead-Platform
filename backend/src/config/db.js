const mongoose = require('mongoose');

let isConnected = false;

async function connectDB(uri) {
  if (isConnected) return mongoose.connection;

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, {
    autoIndex: true,
  });

  isConnected = true;

  mongoose.connection.on('error', (err) => {
    // eslint-disable-next-line no-console
    console.error('[mongodb] connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    isConnected = false;
  });

  return conn;
}

async function disconnectDB() {
  await mongoose.disconnect();
  isConnected = false;
}

module.exports = { connectDB, disconnectDB };
