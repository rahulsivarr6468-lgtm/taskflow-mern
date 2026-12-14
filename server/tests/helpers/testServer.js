// Shared test harness: in-memory MongoDB (mongodb-memory-server) + the real
// Express app on an ephemeral port. No development server is started and
// nothing is left running after teardown.

const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");

// Throwaway secrets are set BEFORE requiring the app/config so env loading
// picks them up. Real .env values are never used by tests.
process.env.NODE_ENV = "test";
process.env.JWT_SECRET =
  process.env.JWT_SECRET || "test-only-secret-do-not-use-in-production";
process.env.JWT_EXPIRE = process.env.JWT_EXPIRE || "1h";

const app = require("../../app");
const { connectDB, disconnectDB } = require("../../config/db");

let mongoServer = null;
let server = null;
let baseUrl = null;

async function startTestServer() {
  if (baseUrl) return baseUrl;

  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri("taskflow_test");
  await connectDB(uri);

  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
  return baseUrl;
}

/** Minimal JSON client returning { status, body }. */
async function api(method, path, { body, token } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let parsed = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = { raw: text };
  }
  return { status: res.status, body: parsed };
}

async function stopTestServer() {
  if (server) {
    // Force-close keep-alive sockets so the process can exit promptly.
    if (typeof server.closeAllConnections === "function") {
      server.closeAllConnections();
    }
    await new Promise((resolve) => server.close(resolve));
    server = null;
  }
  baseUrl = null;
  await disconnectDB().catch(() => {});
  if (mongoServer) {
    await mongoServer.stop();
    mongoServer = null;
  }
}

/**
 * Register a fresh user through the real API and return { token, user }.
 * Must be called after startTestServer(). Throws if registration fails so
 * seeding problems surface immediately instead of as confusing 401s later.
 */
async function registerUser({
  name = "Test User",
  email,
  password = "secret123",
} = {}) {
  if (!email) throw new Error("registerUser requires an email");
  const res = await api("POST", "/api/auth/register", {
    body: { name, email, password },
  });
  if (res.status !== 201) {
    throw new Error(
      `registerUser(${email}) failed: ${res.status} ${JSON.stringify(res.body)}`
    );
  }
  return { token: res.body.token, user: res.body.user };
}

module.exports = {
  startTestServer,
  stopTestServer,
  api,
  registerUser,
  mongoose,
  getBaseUrl: () => baseUrl,
};
