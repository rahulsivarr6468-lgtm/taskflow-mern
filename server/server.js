const { config, validateEnv } = require("./config/env");
const { connectDB } = require("./config/db");
const app = require("./app");

async function start() {
  try {
    validateEnv();
  } catch (err) {
    console.error(`Configuration error: ${err.message}`);
    process.exit(1);
  }

  try {
    await connectDB();
  } catch (err) {
    console.error(
      "Failed to connect to MongoDB. Exiting instead of running without a database."
    );
    process.exit(1);
  }

  app.listen(config.port, () => {
    console.log(`Server running on port ${config.port}`);
  });
}

start();
