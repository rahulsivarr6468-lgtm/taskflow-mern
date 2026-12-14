const path = require("path");
const fs = require("fs");
const dotenv = require("dotenv");

// Load the ROOT .env by absolute path so configuration works regardless of
// the current working directory (e.g. `npm run dev` from server/ or root).
// Falls back to server/.env for local convenience.
const rootEnvPath = path.resolve(__dirname, "..", "..", ".env");
const serverEnvPath = path.resolve(__dirname, "..", ".env");

if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
} else if (fs.existsSync(serverEnvPath)) {
  dotenv.config({ path: serverEnvPath });
} else {
  // No file found: dotenv would be a no-op. Load the root path anyway so
  // real environment variables (CI, process env) are still honoured and
  // validation below reports exactly what is missing.
  dotenv.config({ path: rootEnvPath });
}

const DEFAULT_DEV_CORS_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

function parseCorsOrigins(raw, nodeEnv) {
  const list = String(raw || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (list.length > 0) return list;
  return nodeEnv === "production" ? [] : DEFAULT_DEV_CORS_ORIGINS;
}

const nodeEnv = process.env.NODE_ENV || "development";

const config = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || "",
  jwtSecret: process.env.JWT_SECRET || "",
  jwtExpire: process.env.JWT_EXPIRE || "7d",
  nodeEnv,
  corsOrigins: parseCorsOrigins(process.env.CORS_ORIGIN, nodeEnv),
};

// Required in every environment. Test setup injects its own values before
// requiring modules, so this stays satisfiable in tests.
const REQUIRED = ["MONGO_URI", "JWT_SECRET"];

/**
 * Returns the names of required environment variables that are missing or
 * empty. Never returns (or logs) the values themselves.
 */
function missingEnvVars() {
  return REQUIRED.filter((key) => !String(process.env[key] || "").trim());
}

/** Throws naming the missing variables (values are never exposed). */
function validateEnv({ required = REQUIRED } = {}) {
  const missing = required.filter(
    (key) => !String(process.env[key] || "").trim()
  );
  if (missing.length > 0) {
    const err = new Error(
      `Missing required environment variable(s): ${missing.join(", ")}. ` +
        `Copy .env.example to .env at the project root and fill in real values.`
    );
    err.code = "MISSING_ENV";
    err.missing = missing;
    throw err;
  }
  return true;
}

module.exports = { config, validateEnv, missingEnvVars, REQUIRED };
