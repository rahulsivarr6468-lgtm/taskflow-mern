const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");

const { startTestServer, stopTestServer, api } = require("./helpers/testServer");
const User = require("../models/User");
const { signToken } = require("../utils/token");

let userToken = null;

before(async () => {
  await startTestServer();
  await User.init();

  const res = await api("POST", "/api/auth/register", {
    body: { name: "Profile User", email: "profile@example.com", password: "secret123" },
  });
  assert.equal(res.status, 201);
  userToken = res.body.token;
});

after(async () => {
  await stopTestServer();
});

test("profile without a token returns 401", async () => {
  const res = await api("GET", "/api/users/profile");
  assert.equal(res.status, 401);
  assert.equal(res.body.success, false);
});

test("profile with a garbage token returns 401", async () => {
  const res = await api("GET", "/api/users/profile", { token: "not-a-real-token" });
  assert.equal(res.status, 401);
});

test("profile with a token for a non-existent user returns 401", async () => {
  const ghostToken = signToken("507f1f77bcf86cd799439011");
  const res = await api("GET", "/api/users/profile", { token: ghostToken });
  assert.equal(res.status, 401);
});

test("profile with a valid token returns the user without a password", async () => {
  const res = await api("GET", "/api/users/profile", { token: userToken });
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.user.email, "profile@example.com");
  assert.equal(res.body.user.name, "Profile User");
  assert.equal(res.body.user.password, undefined);
  assert.equal(JSON.stringify(res.body).includes("secret123"), false);
});
