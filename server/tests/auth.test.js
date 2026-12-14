const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");

const { startTestServer, stopTestServer, api } = require("./helpers/testServer");
const User = require("../models/User");

let registeredToken = null;

before(async () => {
  await startTestServer();
  await User.init();
});

after(async () => {
  await stopTestServer();
});

test("GET /api/health still responds 200", async () => {
  const res = await api("GET", "/api/health");
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
});

test("register succeeds: 201, token issued, no password in response", async () => {
  const res = await api("POST", "/api/auth/register", {
    body: { name: "Ada Lovelace", email: "ada@example.com", password: "secret123" },
  });

  assert.equal(res.status, 201);
  assert.equal(res.body.success, true);
  assert.ok(typeof res.body.token === "string" && res.body.token.length > 0);
  assert.equal(res.body.user.email, "ada@example.com");
  assert.equal(res.body.user.password, undefined);
  assert.equal(JSON.stringify(res.body).includes("secret123"), false);
  registeredToken = res.body.token;

  // The stored value really is a bcrypt hash, not the plaintext.
  const stored = await User.findOne({ email: "ada@example.com" }).select("+password");
  assert.ok(stored);
  assert.notEqual(stored.password, "secret123");
  assert.match(stored.password, /^\$2[aby]\$/);
});

test("register with missing fields returns 400 with field errors", async () => {
  const res = await api("POST", "/api/auth/register", { body: {} });
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
  assert.ok(res.body.errors.name);
  assert.ok(res.body.errors.email);
  assert.ok(res.body.errors.password);
});

test("register with an invalid email returns 400", async () => {
  const res = await api("POST", "/api/auth/register", {
    body: { name: "Bad Email", email: "not-an-email", password: "secret123" },
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.email);
});

test("register with a short password returns 400", async () => {
  const res = await api("POST", "/api/auth/register", {
    body: { name: "Short Pass", email: "short@example.com", password: "123" },
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.password);
});

test("register with a duplicate email returns 409", async () => {
  const res = await api("POST", "/api/auth/register", {
    body: { name: "Ada Again", email: "ADA@example.com", password: "secret123" },
  });
  assert.equal(res.status, 409);
  assert.equal(res.body.success, false);
});

test("login succeeds with correct credentials and returns a token", async () => {
  const res = await api("POST", "/api/auth/login", {
    body: { email: "ada@example.com", password: "secret123" },
  });
  assert.equal(res.status, 200);
  assert.ok(res.body.token);
  assert.equal(res.body.user.email, "ada@example.com");
  assert.equal(res.body.user.password, undefined);
});

test("login with a wrong password returns generic 401", async () => {
  const res = await api("POST", "/api/auth/login", {
    body: { email: "ada@example.com", password: "wrong-password" },
  });
  assert.equal(res.status, 401);
  assert.equal(res.body.message, "Invalid email or password");
});

test("login with an unknown email returns the SAME generic 401", async () => {
  const res = await api("POST", "/api/auth/login", {
    body: { email: "nobody@example.com", password: "secret123" },
  });
  assert.equal(res.status, 401);
  assert.equal(res.body.message, "Invalid email or password");
});

test("login with missing fields returns 400", async () => {
  const res = await api("POST", "/api/auth/login", { body: {} });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.email);
  assert.ok(res.body.errors.password);
});

test("unknown routes return the consistent 404 shape", async () => {
  const res = await api("GET", "/api/does-not-exist");
  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
});
