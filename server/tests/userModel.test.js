const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");

const { startTestServer, stopTestServer } = require("./helpers/testServer");
const User = require("../models/User");

before(async () => {
  await startTestServer();
  await User.init(); // ensure the unique email index exists
});

after(async () => {
  await stopTestServer();
});

test("password is hashed on save and never equals the plaintext", async () => {
  const user = await User.create({
    name: "Model Tester",
    email: "model@example.com",
    password: "secret123",
  });

  const stored = await User.findById(user._id).select("+password");
  assert.ok(stored.password, "password hash should be stored");
  assert.notEqual(stored.password, "secret123");
  assert.match(stored.password, /^\$2[aby]\$/); // bcrypt hash prefix

  assert.equal(await stored.comparePassword("secret123"), true);
  assert.equal(await stored.comparePassword("wrong-password"), false);
});

test("email is unique, trimmed and lowercased", async () => {
  await User.create({
    name: "First",
    email: "  Case@Test.COM ",
    password: "secret123",
  });

  const found = await User.findOne({ email: "case@test.com" });
  assert.ok(found, "stored email should be normalized");

  await assert.rejects(
    User.create({
      name: "Second",
      email: "case@test.com",
      password: "secret123",
    }),
    (err) => err.code === 11000,
    "duplicate email should raise duplicate-key error"
  );
});

test("toJSON never exposes the password hash", async () => {
  const user = await User.findOne({ email: "model@example.com" }).select(
    "+password"
  );
  const json = user.toJSON();
  assert.equal(json.password, undefined);
  assert.equal(JSON.stringify(json).includes("secret123"), false);
});

test("required fields and formats are validated", async () => {
  await assert.rejects(
    User.create({ email: "bad-email", password: "123" }),
    (err) => {
      assert.equal(err.name, "ValidationError");
      assert.ok(err.errors.name, "name is required");
      assert.ok(err.errors.email, "email format is validated");
      assert.ok(err.errors.password, "password minlength is validated");
      return true;
    }
  );
});
