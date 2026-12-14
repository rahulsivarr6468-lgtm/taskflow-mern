const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const {
  startTestServer,
  stopTestServer,
  api,
  registerUser,
} = require("./helpers/testServer");
const User = require("../models/User");
const Application = require("../models/Application");
const { signToken } = require("../utils/token");

let userA;
let userB;
let appA; // created by user A through the API

const UNAUTHORIZED_ROUTES = [
  ["GET", "/api/applications"],
  ["POST", "/api/applications"],
  ["GET", "/api/applications/stats"],
];

before(async () => {
  await startTestServer();
  await User.init();
  await Application.init();

  userA = await registerUser({ name: "User A", email: "a@example.com" });
  userB = await registerUser({ name: "User B", email: "b@example.com" });

  const created = await api("POST", "/api/applications", {
    token: userA.token,
    body: {
      companyName: "Acme Corp",
      role: "Frontend Developer",
      description: "Build UIs",
      location: "Remote",
      jobType: "Full-time",
      applicationDate: "2026-01-10",
      status: "Applied",
      url: "https://acme.example/jobs/1",
    },
  });
  assert.equal(created.status, 201);
  appA = created.body.application;
});

after(async () => {
  await stopTestServer();
});

// --- 1. Authenticated application creation -----------------------------------

test("create succeeds: 201 and the record is scoped to the caller", async () => {
  assert.equal(appA.companyName, "Acme Corp");
  assert.equal(String(appA.user), userA.user.id);
});

test("create ignores a client-supplied user field (no ownership spoofing)", async () => {
  const res = await api("POST", "/api/applications", {
    token: userA.token,
    body: {
      companyName: "Spoof Co",
      role: "Tester",
      applicationDate: "2026-01-11",
      user: userB.user.id,
    },
  });
  assert.equal(res.status, 201);
  assert.equal(String(res.body.application.user), userA.user.id);
});

test("create applies schema defaults when optional fields are omitted", async () => {
  const res = await api("POST", "/api/applications", {
    token: userA.token,
    body: {
      companyName: "Defaults Co",
      role: "Analyst",
      applicationDate: "2026-01-12",
    },
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.application.status, "Applied");
  assert.equal(res.body.application.jobType, "Full-time");
  assert.equal(res.body.application.interviewDate, null);
});

test("create without applicationDate falls back to the schema default (today)", async () => {
  const res = await api("POST", "/api/applications", {
    token: userA.token,
    body: { companyName: "NoDate Co", role: "Support" },
  });
  assert.equal(res.status, 201);
  assert.ok(res.body.application.applicationDate, "date should be defaulted");
});

// --- 5. Validation errors ------------------------------------------------------

test("create validation: missing companyName -> 400 field error", async () => {
  const res = await api("POST", "/api/applications", {
    token: userA.token,
    body: { role: "Dev", applicationDate: "2026-01-10" },
  });
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
  assert.ok(res.body.errors.companyName);
});

test("create validation: missing role -> 400 field error", async () => {
  const res = await api("POST", "/api/applications", {
    token: userA.token,
    body: { companyName: "X Co", applicationDate: "2026-01-10" },
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.role);
});

test("create validation: companyName over 150 chars -> 400", async () => {
  const res = await api("POST", "/api/applications", {
    token: userA.token,
    body: {
      companyName: "x".repeat(151),
      role: "Dev",
      applicationDate: "2026-01-10",
    },
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.companyName);
});

test("create validation: invalid status -> 400 field error", async () => {
  const res = await api("POST", "/api/applications", {
    token: userA.token,
    body: {
      companyName: "Bad Status Co",
      role: "Dev",
      applicationDate: "2026-01-10",
      status: "Pending",
    },
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.status);
});

test("create validation: invalid jobType -> 400 field error", async () => {
  const res = await api("POST", "/api/applications", {
    token: userA.token,
    body: {
      companyName: "Bad Type Co",
      role: "Dev",
      applicationDate: "2026-01-10",
      jobType: "Part-time",
    },
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.jobType);
});

test("create validation: malformed url -> 400 field error", async () => {
  const res = await api("POST", "/api/applications", {
    token: userA.token,
    body: {
      companyName: "Bad Url Co",
      role: "Dev",
      applicationDate: "2026-01-10",
      url: "not a url",
    },
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.url);
});

test("create validation: url with embedded credentials -> 400", async () => {
  const res = await api("POST", "/api/applications", {
    token: userA.token,
    body: {
      companyName: "Cred Url Co",
      role: "Dev",
      applicationDate: "2026-01-10",
      url: "https://user:pass@example.com/jobs",
    },
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.url);
});

test("create validation: non-http(s) url scheme -> 400", async () => {
  const res = await api("POST", "/api/applications", {
    token: userA.token,
    body: {
      companyName: "Ftp Co",
      role: "Dev",
      applicationDate: "2026-01-10",
      url: "ftp://example.com/jobs",
    },
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.url);
});

test("create validation: invalid applicationDate -> 400 field error", async () => {
  const res = await api("POST", "/api/applications", {
    token: userA.token,
    body: {
      companyName: "Bad Date Co",
      role: "Dev",
      applicationDate: "not-a-date",
    },
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.applicationDate);
});

test("create validation: invalid interviewDate -> 400 field error", async () => {
  const res = await api("POST", "/api/applications", {
    token: userA.token,
    body: {
      companyName: "Bad Interview Co",
      role: "Dev",
      applicationDate: "2026-01-10",
      interviewDate: "whenever",
    },
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.interviewDate);
});

// --- 3. Retrieve application by ID ---------------------------------------------

test("get by id: owner receives the record", async () => {
  const res = await api("GET", `/api/applications/${appA._id}`, {
    token: userA.token,
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.application._id, appA._id);
  assert.equal(res.body.application.companyName, "Acme Corp");
});

test("get by id: well-formed but unknown ObjectId -> 404", async () => {
  const unknownId = new mongoose.Types.ObjectId().toString();
  const res = await api("GET", `/api/applications/${unknownId}`, {
    token: userA.token,
  });
  assert.equal(res.status, 404);
  assert.match(res.body.message, /not found/i);
});

// --- 6. Invalid MongoDB ObjectIds ----------------------------------------------

test("invalid ObjectIds -> 400 on GET, PATCH and DELETE", async () => {
  for (const badId of ["abc", "123", "zzzzzzzzzzzzzzzzzzzzzzzz"]) {
    const get = await api("GET", `/api/applications/${badId}`, {
      token: userA.token,
    });
    assert.equal(get.status, 400, `GET ${badId}`);

    const patch = await api("PATCH", `/api/applications/${badId}`, {
      token: userA.token,
      body: { status: "Interview" },
    });
    assert.equal(patch.status, 400, `PATCH ${badId}`);

    const del = await api("DELETE", `/api/applications/${badId}`, {
      token: userA.token,
    });
    assert.equal(del.status, 400, `DELETE ${badId}`);
  }
});

// --- 4. Update and delete ---------------------------------------------------------

test("update: PATCH persists changes (verified by re-fetch)", async () => {
  const res = await api("PATCH", `/api/applications/${appA._id}`, {
    token: userA.token,
    body: { status: "Interview", location: "Berlin" },
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.application.status, "Interview");

  const check = await api("GET", `/api/applications/${appA._id}`, {
    token: userA.token,
  });
  assert.equal(check.body.application.status, "Interview");
  assert.equal(check.body.application.location, "Berlin");
});

test("update: PUT behaves like PATCH", async () => {
  const res = await api("PUT", `/api/applications/${appA._id}`, {
    token: userA.token,
    body: { status: "Shortlisted" },
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.application.status, "Shortlisted");
});

test("update: invalid field value -> 400 field error, record unchanged", async () => {
  const res = await api("PATCH", `/api/applications/${appA._id}`, {
    token: userA.token,
    body: { status: "Nope" },
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.errors.status);

  const check = await api("GET", `/api/applications/${appA._id}`, {
    token: userA.token,
  });
  assert.equal(check.body.application.status, "Shortlisted");
});

test("update: empty body -> 400 'No updatable fields provided'", async () => {
  const res = await api("PATCH", `/api/applications/${appA._id}`, {
    token: userA.token,
    body: {},
  });
  assert.equal(res.status, 400);
  assert.match(res.body.message, /no updatable fields/i);
});

test("update: cannot reassign ownership via the user field", async () => {
  const res = await api("PATCH", `/api/applications/${appA._id}`, {
    token: userA.token,
    body: { user: userB.user.id },
  });
  assert.equal(res.status, 400, "no updatable fields after sanitizing");

  const check = await api("GET", `/api/applications/${appA._id}`, {
    token: userA.token,
  });
  assert.equal(check.status, 200);
  assert.equal(String(check.body.application.user), userA.user.id);
});

test("delete: owner removes the record; subsequent GET -> 404", async () => {
  const created = await api("POST", "/api/applications", {
    token: userA.token,
    body: {
      companyName: "Delete Me Co",
      role: "Temp",
      applicationDate: "2026-01-09",
    },
  });
  assert.equal(created.status, 201);
  const id = created.body.application._id;

  const del = await api("DELETE", `/api/applications/${id}`, {
    token: userA.token,
  });
  assert.equal(del.status, 200);

  const gone = await api("GET", `/api/applications/${id}`, {
    token: userA.token,
  });
  assert.equal(gone.status, 404);

  const again = await api("DELETE", `/api/applications/${id}`, {
    token: userA.token,
  });
  assert.equal(again.status, 404);
});

// --- 9. Unauthorized requests ------------------------------------------------------

test("unauthorized: no token -> 401 on list/create/stats and by-id routes", async () => {
  for (const [method, route] of UNAUTHORIZED_ROUTES) {
    const res = await api(method, route, {
      body: method === "POST" ? { companyName: "X", role: "Y" } : undefined,
    });
    assert.equal(res.status, 401, `${method} ${route}`);
    assert.equal(res.body.success, false);
  }

  const byId = await api("GET", `/api/applications/${appA._id}`);
  assert.equal(byId.status, 401);

  const del = await api("DELETE", `/api/applications/${appA._id}`);
  assert.equal(del.status, 401);
});

test("unauthorized: garbage token -> 401", async () => {
  const res = await api("GET", "/api/applications", { token: "not-a-real-token" });
  assert.equal(res.status, 401);
});

test("unauthorized: token for a deleted user -> 401", async () => {
  const ghost = await registerUser({
    name: "Ghost",
    email: "ghost@example.com",
  });
  await User.findByIdAndDelete(ghost.user.id);

  const res = await api("GET", "/api/applications", { token: ghost.token });
  assert.equal(res.status, 401);
});

test("unauthorized: expired token -> 401", async () => {
  const jwt = require("jsonwebtoken");
  const expired = jwt.sign(
    { id: userA.user.id },
    process.env.JWT_SECRET,
    { expiresIn: -10 }
  );
  const res = await api("GET", "/api/applications", { token: expired });
  assert.equal(res.status, 401);
});

// --- 10. Preventing cross-user access ----------------------------------------------

test("cross-user: B cannot read A's application (404, indistinguishable)", async () => {
  const res = await api("GET", `/api/applications/${appA._id}`, {
    token: userB.token,
  });
  assert.equal(res.status, 404);
  assert.match(res.body.message, /not found/i);
});

test("cross-user: B cannot update A's application, and it stays unchanged", async () => {
  const res = await api("PATCH", `/api/applications/${appA._id}`, {
    token: userB.token,
    body: { status: "Rejected", companyName: "Hijacked" },
  });
  assert.equal(res.status, 404);

  const check = await api("GET", `/api/applications/${appA._id}`, {
    token: userA.token,
  });
  assert.equal(check.status, 200);
  assert.equal(check.body.application.companyName, "Acme Corp");
  assert.equal(check.body.application.status, "Shortlisted");
});

test("cross-user: B cannot delete A's application", async () => {
  const res = await api("DELETE", `/api/applications/${appA._id}`, {
    token: userB.token,
  });
  assert.equal(res.status, 404);

  const check = await api("GET", `/api/applications/${appA._id}`, {
    token: userA.token,
  });
  assert.equal(check.status, 200);
});

test("cross-user: B's list and stats never include A's records", async () => {
  const list = await api("GET", "/api/applications", { token: userB.token });
  assert.equal(list.status, 200);
  assert.equal(
    list.body.applications.some((a) => String(a._id) === String(appA._id)),
    false
  );

  const stats = await api("GET", "/api/applications/stats", {
    token: userB.token,
  });
  assert.equal(stats.status, 200);
  const recentIds = stats.body.stats.recent.map((a) => a._id);
  assert.equal(recentIds.includes(appA._id), false);
});

test("cross-user: /stats is not swallowed by the /:id route", async () => {
  const res = await api("GET", "/api/applications/stats", {
    token: userA.token,
  });
  assert.equal(res.status, 200);
  assert.ok(res.body.stats, "stats payload present");
  assert.equal(typeof res.body.stats.total, "number");
});

test("sanity: signToken import used by harness-style tokens verifies", () => {
  // Guards against accidental reliance on a differently-signed token in the
  // unauthorized tests above (protect resolves users by decoded id).
  const token = signToken(userA.user.id);
  assert.equal(typeof token, "string");
  assert.ok(token.split(".").length === 3);
});
