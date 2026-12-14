# Code0 Usage Record

Development activities where Code0 assisted. Entries are recorded only for work
actually performed and verified — never invented retroactively.

## Activity template

Copy this block per activity and fill every field with what actually happened.

### Activity N — <short title>
- **Development activity:** What was being done.
- **CodeZero assistance:** How Code0 helped (planning, scaffolding, writing a file, debugging, review, …).
- **Files/components developed:** Exact files created or modified.
- **Independent verification:** What was checked by hand or by running commands (exact commands and outcomes).
- **Final outcome:** Result, including anything that failed or is still pending.

---

## Activities

### Activity 1 — Workspace & environment inspection (TaskFlow Phase 1 planning)
- **Development activity:** Inspected the selected workspace (`C:\Figgag`, initially empty) and environment before creating any files.
- **CodeZero assistance:** Listed workspace contents, checked Node.js/npm/Git/MongoDB availability, and drafted the architecture plan (pages, schemas, endpoints, roadmap) for review.
- **Files/components developed:** None — inspection and planning only, by instruction.
- **Independent verification:** Confirmed empty workspace; Node v24.19.0, npm 11.17.0, Git available; no local MongoDB (Atlas planned via `.env`).
- **Final outcome:** Architecture approved by the developer before scaffolding began.

### Activity 2 — Phase 1 scaffolding in the recognized checkout
- **Development activity:** Completed Phase 1 scaffolding: root `.env.example` and `README.md`, backend entry point `server/server.js` (Express + dotenv + CORS + JSON parsing, `GET /api/health`, 404 and centralized error handling — MongoDB deliberately not connected yet), backend `package.json` (`main`, `start`, `dev` scripts), and this document.
- **CodeZero assistance:** Created the files above with repository-relative paths and updated `server/package.json` scripts while preserving all existing dependencies.
- **Files/components developed:** `.env.example`, `README.md`, `server/server.js`, `server/package.json` (scripts only), `docs/CODE0_USAGE.md`.
- **Independent verification:** To be recorded from the actual verification run (file listing, `npm run dev` startup, `GET /api/health` response, `git status`) — see Final outcome.
- **Final outcome:** Pending verification results at time of writing; will be updated with the real outcome, including any errors.

### Activity 3 — Backend test suites stopped (auth, profile, User model)
- **Development activity:** Running backend test suites (auth.test.js, profile.test.js, userModel.test.js) were stopped and recorded as interrupted, not passed.
- **CodeZero assistance:** Test processes were terminated; no tests were restarted or re-run; all existing project changes preserved; frontend build (`npm run build` in client/) completed successfully.
- **Files/components developed:** No new files or modifications — only test execution was stopped and documentation updated.
- **Independent verification:** Confirmed no node test processes remain running (`ps` / `tasklist` verification); `npm run build` in client/ succeeded; git status confirms all source changes preserved.
- **Final outcome:** Test suites (auth, profile, User model) recorded as **interrupted** — not passed. Frontend build verified.

### Activity 4 — Backend startup diagnostics (14 Dec 2026)
- **Development activity:** A temporary backend startup was reported running for 655 seconds. By instruction: cancel it, do not restart the backend, do not run CRUD tests or additional test suites, check port 5000, identify the exact hang reason, check whether MongoDB was waiting/timing out, do not terminate unrelated Node.js processes, do not modify source files, preserve the frontend production build, then stop and report.
- **CodeZero assistance:** Identified the listener on port 5000 as PID 36856 (`node server/server.js`, started 14 Dec 2026 12:59:48) via `netstat -ano`; confirmed its parent PID 17840 no longer existed (orphaned process); verified `GET http://localhost:5000/api/health` returned HTTP 200 (`{"success":true,"message":"TaskFlow API is running"}`); confirmed 8 ESTABLISHED TCP sockets from PID 36856 to MongoDB Atlas port 27017; ran a one-off throwaway probe (created and deleted, not a source change) showing `connectDB()` to Atlas succeeds in under 5 seconds with `serverSelectionTimeoutMS: 5000`; stopped only PID 36856 and verified port 5000 free, no `node.exe` processes remaining, `client/dist` untouched, and `git status` unchanged. No restart, no tests.
- **Files/components developed:** None — diagnostics only. (A temporary probe script was created for the MongoDB check and deleted in the same step.)
- **Independent verification:** `netstat -ano` before/after (5000 LISTENING 36856 → not listening); `Get-Process node` (36856 only, then none); HTTP health check HTTP 200; fresh `connectDB()` succeeded; `git status --short` identical before/after.
- **Final outcome:** Root cause = orphaned, successfully-started long-running server (`node server/server.js` ends in `app.listen()` and never exits on its own), not a MongoDB connection wait/timeout. PID 36856 cancelled; backend left stopped; port 5000 free; frontend build preserved.

### Activity 5 — Final security & documentation cleanup (14 Dec 2026)
- **Development activity:** Pre-submission cleanup only: inspect `.env.example` for real credentials (never printing secret values), replace any real `MONGO_URI`/`JWT_SECRET` values with safe placeholders, preserve the actual root `.env` unmodified, update `README.md` status to reflect verified vs unverified items, append today's diagnostics to this record, verify `.env` stays git-ignored, and scan tracked diffs for remaining secrets. No tests run, no servers started, no commit/push.
- **CodeZero assistance:** Redacted inspection showed `.env.example` (tracked, 4 lines) held a real-looking `MONGO_URI` (120 chars) and `JWT_SECRET` (128 chars) — the JWT value matched the root `.env`, the Mongo URI differed from root `.env`; replaced both with placeholders (`your_user:your_password@your_cluster…`, `replace_with_a_secure_secret`); updated the README status banner and Known limitations to record Atlas connection verified, `/api/health` HTTP 200, frontend build successful, full CRUD workflow not yet verified, and backend suites interrupted not passed; recorded Activity 4 above.
- **Files/components developed:** `.env.example` (values redacted to placeholders), `README.md` (status + Known limitations), `docs/CODE0_USAGE.md` (Activities 4–5 appended). Root `.env` intentionally not modified.
- **Independent verification:** Root `.env` SHA-256 hash identical before/after; `git check-ignore -v .env` confirms ignored; `git diff` (including untracked-file secret scan) checked for `mongodb+srv://…@`, long JWT-shaped values, and exact matches against root `.env` values (reported as match/no-match only); `git status` reviewed; post-change config load spot-checks used env key names only.
- **Final outcome:** `.env.example` safe for submission; root `.env` preserved and untracked; README/docs accurate. No commit or push performed.

### Activity 6 — Phase 2 CI fixes (14 Dec 2026)
- **Development activity:** First GitHub Actions run (`111b510`): 68 tests, 52 passed, 16 failed. Fixed: (1) validation-error responses dropped `errors` (`errorHandler.js` only passed `err.errors` through for native Mongoose `ValidationError`s; controller-built 400s lost field errors → 15 test TypeErrors); (2) company sorting used MongoDB binary collation (uppercase before lowercase) instead of case-insensitive order (1 failure).
- **CodeZero assistance:** Inspected validator/controllers/error middleware, reproduced the handler behaviour directly, added an `err.errors` passthrough branch in `server/middleware/errorHandler.js`, and applied `collation({locale:"en",strength:2})` for `company`/`-company` sorts in `server/controllers/applicationController.js`. No test files changed; no validation rules weakened.
- **Files/components developed:** `server/middleware/errorHandler.js`, `server/controllers/applicationController.js` (2 files, +14/−3). Committed as `316f51f` and pushed to `phase-2-backend-foundation` on approval.
- **Independent verification:** Direct handler exercise (controller-style 400 now returns `{success:false,message,errors:{…}}`; Mongoose 400 unchanged; 401 passthrough has no `errors` key); query-construction check (collation attaches only to company sorts). Local `npm --prefix server test`: 0 executed — unsigned `mongod` spawn blocked on this Windows machine (`spawn UNKNOWN`), as previously diagnosed. CI re-run on `316f51f` reported green by the developer (not independently re-verified locally).
- **Final outcome:** Both root causes fixed; CI green (developer-reported). Backend suite locally **blocked, not passed**.

### Activity 7 — Phase 3 frontend authentication (14 Dec 2026)
- **Development activity:** Connected the React frontend to the existing authenticated backend: Login/Register pages, localStorage token handling, Bearer attachment, auth context with route guards and redirects, logout + expired-session handling. Frontend-only; no backend changes.
- **CodeZero assistance:** Created `client/src/services/authStorage.js` (sole, guarded storage access), added interceptors + `registerUser/loginUser/getProfile` to `client/src/services/api.js`, created `client/src/context/AuthContext.jsx` (hydration + profile validation + unauthorized-event clearing), `client/src/pages/Login.jsx` and `Register.jsx` (existing design system, backend-mirrored validation, inline field errors, generic-401 handling), `client/src/components/guards/{ProtectedRoute,PublicOnlyRoute}.jsx` (intended-location redirects, spinner while hydrating), wired them in `client/src/App.jsx` (all existing routes protected, incl. standalone form pages), and added user chip + Logout to `AppLayout.jsx` and the `ApplicationForm.jsx` header.
- **Files/components developed:** New: `client/src/services/authStorage.js`, `client/src/context/AuthContext.jsx`, `client/src/pages/Login.jsx`, `client/src/pages/Register.jsx`, `client/src/components/guards/ProtectedRoute.jsx`, `client/src/components/guards/PublicOnlyRoute.jsx`. Modified: `client/src/services/api.js`, `client/src/App.jsx`, `client/src/components/layout/AppLayout.jsx`, `client/src/pages/ApplicationForm.jsx`. Left uncommitted for review, per instruction.
- **Independent verification:** `npm --prefix client run lint` → 0 errors (2 warnings: 1 pre-existing `set-state-in-effect`; 1 cosmetic `only-export-components` on the `useAuth` export). `npm --prefix client run build` → success (354.63 kB JS / 112.65 kB gzip). Diff secret-scan: no credential patterns; token/password never logged (verified by scan). `npm --prefix server test` → 68 tests, 0 executed: all fail at setup with `spawn UNKNOWN` (unsigned `mongod` binary blocked locally) — recorded as **blocked, not passed**. Browser E2E (register→Dashboard, logout, wrong-password, guards, authenticated CRUD) **not executed** — no live stack was started in this phase; backend auth/isolation behaviour is CI-proven from Phase 2.
- **Final outcome:** Frontend auth implemented and building cleanly; backend untouched; changes uncommitted for review. E2E verification pending a runnable stack (local `mongod` spawn block; CI/browser check recommended).
