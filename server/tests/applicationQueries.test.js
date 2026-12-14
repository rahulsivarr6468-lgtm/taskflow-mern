const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");

const {
  startTestServer,
  stopTestServer,
  api,
  registerUser,
} = require("./helpers/testServer");
const User = require("../models/User");
const Application = require("../models/Application");

let userA;
let userB;

function isoDate(daysFromNow) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString();
}

/** Seed one application directly through the model (fast, deterministic). */
async function seed(userId, overrides = {}) {
  return Application.create({
    user: userId,
    companyName: "Seed Co",
    role: "Engineer",
    applicationDate: new Date("2026-01-01"),
    ...overrides,
  });
}

async function list(token, query = "") {
  const res = await api("GET", `/api/applications${query}`, { token });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return res.body;
}

before(async () => {
  await startTestServer();
  await User.init();
  await Application.init();

  userA = await registerUser({ name: "Query A", email: "qa@example.com" });
  userB = await registerUser({ name: "Query B", email: "qb@example.com" });

  // A: varied dates for sorting.
  await seed(userA.user.id, {
    companyName: "Beta Labs",
    role: "Backend Developer",
    applicationDate: new Date("2026-02-01"),
    status: "Applied",
  });
  await seed(userA.user.id, {
    companyName: "alpha Works",
    role: "Frontend Developer",
    applicationDate: new Date("2026-01-01"),
    status: "Interview",
    jobType: "Internship",
  });
  await seed(userA.user.id, {
    companyName: "Gamma Inc",
    role: "DevOps Engineer",
    applicationDate: new Date("2026-03-01"),
    status: "Selected",
  });

  // Search fixtures: literal regex metacharacters in company names.
  await seed(userA.user.id, {
    companyName: "C++ Systems",
    role: "Compiler Engineer",
    applicationDate: new Date("2026-01-15"),
    status: "Applied",
  });
  await seed(userA.user.id, {
    companyName: "Dot.Net Co",
    role: "Web Developer",
    applicationDate: new Date("2026-01-16"),
    status: "Shortlisted",
  });

  // B: isolation fixtures (must never leak into A's queries).
  await seed(userB.user.id, {
    companyName: "Beta Labs",
    role: "Backend Developer",
    applicationDate: new Date("2026-04-01"),
    status: "Applied",
  });

  // upcoming=true / stats interview fixtures: relative to *today*.
  await seed(userA.user.id, {
    companyName: "Future Interview Co",
    role: "Engineer",
    applicationDate: new Date("2026-01-20"),
    status: "Interview",
    interviewDate: new Date(isoDate(7)),
  });
  await seed(userA.user.id, {
    companyName: "Past Interview Co",
    role: "Engineer",
    applicationDate: new Date("2026-01-20"),
    status: "Interview",
    interviewDate: new Date(isoDate(-7)),
  });
  await seed(userA.user.id, {
    companyName: "Selected Future Co",
    role: "Engineer",
    applicationDate: new Date("2026-01-20"),
    status: "Selected",
    interviewDate: new Date(isoDate(3)),
  });
  await seed(userA.user.id, {
    companyName: "Rejected Future Co",
    role: "Engineer",
    applicationDate: new Date("2026-01-20"),
    status: "Rejected",
    interviewDate: new Date(isoDate(5)),
  });
});

after(async () => {
  await stopTestServer();
});

// --- 2. Listing & user-level isolation ------------------------------------------

test("list returns only the caller's records", async () => {
  const body = await list(userA.token);
  assert.equal(body.success, true);
  assert.ok(body.count >= 9, `expected A's seeds, got count=${body.count}`);
  assert.ok(
    body.applications.every((a) => String(a.user) === userA.user.id),
    "every listed record must belong to A"
  );

  const bodyB = await list(userB.token);
  assert.equal(bodyB.count, 1);
  assert.equal(bodyB.applications[0].companyName, "Beta Labs");
});

test("list for a fresh user is an empty, well-formed result", async () => {
  const fresh = await registerUser({
    name: "Fresh",
    email: "fresh.query@example.com",
  });
  const body = await list(fresh.token);
  assert.equal(body.count, 0);
  assert.deepEqual(body.applications, []);
});

// --- 7. Search, filtering and sorting ---------------------------------------------

test("sort: default is applicationDate newest-first", async () => {
  const body = await list(userA.token);
  const dates = body.applications.map((a) => new Date(a.applicationDate).getTime());
  const sortedDesc = [...dates].sort((x, y) => y - x);
  assert.deepEqual(dates, sortedDesc);
  assert.equal(body.applications[0].companyName, "Gamma Inc"); // 2026-03-01
});

test("sort: applicationDate (oldest first)", async () => {
  const body = await list(userA.token, "?sort=applicationDate");
  const dates = body.applications.map((a) => new Date(a.applicationDate).getTime());
  const sortedAsc = [...dates].sort((x, y) => x - y);
  assert.deepEqual(dates, sortedAsc);
  // The three 2026-01-20 interview fixtures tie at the end; just check the head.
  assert.equal(body.applications[0].companyName, "alpha Works"); // 2026-01-01
});

test("sort: company A–Z and Z–A", async () => {
  const asc = await list(userA.token, "?sort=company&search=works");
  assert.equal(asc.count, 1);
  assert.equal(asc.applications[0].companyName, "alpha Works");

  const all = await list(userA.token, "?sort=company");
  const names = all.applications.map((a) => a.companyName);
  const expected = [...names].sort((a, b) => a.localeCompare(b));
  assert.deepEqual(names, expected);

  const desc = await list(userA.token, "?sort=-company");
  const descNames = desc.applications.map((a) => a.companyName);
  assert.deepEqual(descNames, [...expected].reverse());
});

test("sort: unknown value falls back to newest-first", async () => {
  const body = await list(userA.token, "?sort=bogus");
  assert.equal(body.applications[0].companyName, "Gamma Inc");
});

test("search: matches company name case-insensitively", async () => {
  const body = await list(userA.token, "?search=ALPHA");
  assert.equal(body.count, 1);
  assert.equal(body.applications[0].companyName, "alpha Works");
});

test("search: matches role substring", async () => {
  const body = await list(userA.token, "?search=devops");
  assert.equal(body.count, 1);
  assert.equal(body.applications[0].companyName, "Gamma Inc");
});

test("search: regex metacharacters are matched literally", async () => {
  const cpp = await list(userA.token, `?search=${encodeURIComponent("C++")}`);
  assert.equal(cpp.count, 1);
  assert.equal(cpp.applications[0].companyName, "C++ Systems");

  const dot = await list(userA.token, `?search=${encodeURIComponent("Dot.Net")}`);
  assert.equal(dot.count, 1);
  assert.equal(dot.applications[0].companyName, "Dot.Net Co");

  // "a.b" as a regex would match "alpha"-containing strings; literally it matches none.
  const none = await list(userA.token, `?search=${encodeURIComponent("a.b")}`);
  assert.equal(none.count, 0);
});

test("filter: status narrows results; invalid status -> 400", async () => {
  const body = await list(userA.token, "?status=Interview");
  assert.ok(body.count >= 1);
  assert.ok(body.applications.every((a) => a.status === "Interview"));

  const bad = await api("GET", "/api/applications?status=Pending", {
    token: userA.token,
  });
  assert.equal(bad.status, 400);
  assert.match(bad.body.message, /status must be one of/i);
});

test("filter: jobType narrows results", async () => {
  const body = await list(userA.token, "?jobType=Internship");
  assert.equal(body.count, 1);
  assert.equal(body.applications[0].companyName, "alpha Works");
});

test("filter: search + status + jobType intersect", async () => {
  const body = await list(
    userA.token,
    "?search=engineer&status=Interview&jobType=Full-time"
  );
  assert.ok(body.count >= 1);
  assert.ok(
    body.applications.every(
      (a) =>
        a.status === "Interview" &&
        a.jobType === "Full-time" &&
        /engineer/i.test(`${a.companyName} ${a.role}`)
    )
  );
});

test("upcoming=true: future interviewDate and pipeline statuses only", async () => {
  const body = await list(userA.token, "?upcoming=true");
  const names = body.applications.map((a) => a.companyName);
  assert.ok(names.includes("Future Interview Co"), names.join(", "));
  assert.equal(names.includes("Past Interview Co"), false);
  assert.equal(names.includes("Selected Future Co"), false);
  assert.equal(names.includes("Rejected Future Co"), false);
});

// --- 8. Dashboard statistics and upcoming interviews --------------------------------

test("stats: totals and byStatus reflect only the caller's records", async () => {
  const res = await api("GET", "/api/applications/stats", {
    token: userA.token,
  });
  assert.equal(res.status, 200);
  const { stats } = res.body;

  const expectedTotal = await Application.countDocuments({ user: userA.user.id });
  assert.equal(stats.total, expectedTotal);
  assert.ok(stats.total >= 9);

  // All five status keys are always present.
  for (const s of ["Applied", "Shortlisted", "Interview", "Selected", "Rejected"]) {
    assert.equal(typeof stats.byStatus[s], "number", s);
  }
  const sum = Object.values(stats.byStatus).reduce((a, b) => a + b, 0);
  assert.equal(sum, stats.total);

  // Specific seeded expectations.
  assert.equal(stats.byStatus.Selected, 2); // Gamma Inc + Selected Future Co
  assert.equal(stats.byStatus.Rejected, 1); // Rejected Future Co
  assert.ok(stats.byStatus.Interview >= 3); // alpha Works + 2 interview fixtures

  // B's identically-named record must not inflate A's numbers.
  const statsB = await api("GET", "/api/applications/stats", {
    token: userB.token,
  });
  assert.equal(statsB.body.stats.total, 1);
});

test("stats: recent is capped at 5, newest-first, caller-only", async () => {
  const res = await api("GET", "/api/applications/stats", {
    token: userA.token,
  });
  const { recent } = res.body.stats;
  assert.ok(recent.length <= 5);
  assert.ok(recent.length > 0);
  assert.ok(recent.every((a) => String(a.user) === userA.user.id));

  const dates = recent.map((a) => new Date(a.applicationDate).getTime());
  assert.deepEqual(dates, [...dates].sort((x, y) => y - x));
});

test("stats: upcomingInterviews excludes past/terminal statuses, soonest first", async () => {
  const res = await api("GET", "/api/applications/stats", {
    token: userA.token,
  });
  const { upcomingInterviews, upcomingInterviewsCount } = res.body.stats;
  assert.equal(upcomingInterviewsCount, upcomingInterviews.length);

  const names = upcomingInterviews.map((a) => a.companyName);
  assert.ok(names.includes("Future Interview Co"), names.join(", "));
  assert.equal(names.includes("Past Interview Co"), false);
  assert.equal(names.includes("Selected Future Co"), false);
  assert.equal(names.includes("Rejected Future Co"), false);

  const now = Date.now();
  const times = upcomingInterviews.map((a) => new Date(a.interviewDate).getTime());
  assert.ok(times.every((t) => t >= now - 1000));
  assert.deepEqual(times, [...times].sort((x, y) => x - y));
  assert.ok(upcomingInterviews.every((a) => String(a.user) === userA.user.id));
});
