const mongoose = require('mongoose');

let connectionPromise;

async function connectToDatabase() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    const error = new Error('MONGO_URI is required');
    error.name = 'ServerConfigurationError';
    error.code = 'SERVER_CONFIGURATION_ERROR';
    error.statusCode = 503;
    throw error;
  }

  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (connectionPromise) return connectionPromise;

  connectionPromise = mongoose.connect(uri)
    .then(() => mongoose.connection)
    .catch((cause) => {
      const error = new Error('Database connection failed');
      error.name = 'DatabaseConnectionError';
      error.code = 'DATABASE_CONNECTION_FAILED';
      error.statusCode = 503;
      error.cause = cause;
      throw error;
    })
    .finally(() => {
      connectionPromise = null;
    });

  return connectionPromise;
}

module.exports = { connectToDatabase };
