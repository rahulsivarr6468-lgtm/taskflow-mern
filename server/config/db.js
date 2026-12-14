const mongoose = require("mongoose");
const { config } = require("./env");

/** Redact credentials from a MongoDB URI for safe logging. */
function redactUri(uri) {
  if (!uri) return "(missing)";
  return String(uri).replace(/\/\/[^@]*@/, "//***@");
}

/**
 * Connect to MongoDB. Fails fast: on error the URI is logged redacted and
 * the promise rejects, so the entry point can exit non-zero instead of
 * silently running without a database.
 */
async function connectDB(uri = config.mongoUri) {
  if (!uri) {
    const err = new Error(
      "MONGO_URI is not set. Copy .env.example to .env at the project root."
    );
    err.code = "MISSING_ENV";
    throw err;
  }
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`MongoDB connected: ${redactUri(mongoose.connection.host ? `mongodb://${mongoose.connection.host}` : uri)}`);
    return mongoose.connection;
  } catch (err) {
    console.error(`MongoDB connection failed (${redactUri(uri)}): ${err.message}`);
    throw err;
  }
}

/** Gracefully disconnect (used by tests and shutdown). */
async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB, redactUri };
