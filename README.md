# JobTrack – Full Stack MERN Job Application Tracker

A single-user web app that helps students, fresh graduates and job seekers
manage their job search in one place: a dashboard with status statistics,
complete CRUD on job applications, search/filter/sort, and interview tracking.
All records are stored in MongoDB and accessed through Express REST APIs.

> **Status:** Core implementation complete; final end-to-end verification
> pending. Verified on
> 14 Dec 2026: MongoDB Atlas connection successful, backend
> `GET /api/health` returned HTTP 200, and the frontend production build
> (`client/dist`) completed successfully. **Not yet verified:** the full
> frontend CRUD workflow (create → list → search/filter → edit → delete)
> against the live database. Backend test suites were **interrupted, not
> passed** — see "Known limitations".

## Tech Stack

- **Frontend:** React (Vite), JavaScript, React Router, Axios, Tailwind CSS, Lucide icons
- **Backend:** Node.js, Express.js (REST API), Mongoose
- **Database:** MongoDB (Atlas connection string via `.env`)

No authentication by design (single-user tracker, opens straight to the
dashboard). The backend routes are separated so auth can be added later
without restructuring.

## Project Structure

```
client/                     React frontend (Vite)
  src/
    components/layout/      AppLayout (header nav + outlet)
    components/common/      Button, Card, FormField, Alert, EmptyState,
                            LoadingSpinner, StatusBadge
    pages/                  Dashboard, ApplicationForm (create/edit),
                            SearchFilterPage, Interviews
    services/api.js         Axios layer (all API calls live here)
    utils/format.js         Date formatting helpers
server/                     Express backend
  config/                   env.js (dotenv, root .env), db.js (Mongoose)
  models/                   Application.js, User.js
  controllers/              applicationController.js, auth/user controllers
  routes/                   applicationRoutes.js, authRoutes.js, userRoutes.js
  middleware/               errorHandler.js, errorMiddleware.js, auth.js
  validators/               applicationValidator.js
  utils/                    token.js
  server.js                 Entry point (validates env -> connects DB -> listens)
  app.js                    Express app (CORS, JSON, routes, 404, errors)
docs/                       CODE0_USAGE.md (development activity record)
.env.example                Environment template (placeholders only)
package.json                Root convenience scripts (see below)
```

## Prerequisites (Windows)

- **Node.js 18+** and npm — verify with `node --version` and `npm --version`
- **Git** (for version control)
- **MongoDB Atlas** account (free tier is enough) *or* a local MongoDB.
  No local `mongod` is required if you use Atlas.

## Setup (Windows / PowerShell)

```powershell
# 1. Install dependencies (root scripts delegate to client/ and server/)
npm run install:all
#    …or individually:
#    npm --prefix client install
#    npm --prefix server install

# 2. Create your environment file from the template
Copy-Item .env.example .env
#    then edit .env (see "MongoDB Atlas configuration" below)
```

The root `.env` is loaded by the backend regardless of which folder you
start it from (`server/config/env.js` resolves it by absolute path).

## Run

Two terminals, one per app:

```powershell
# Terminal 1 — backend (nodemon, http://localhost:5000)
npm run server
#   equivalent: cd server; npm run dev

# Terminal 2 — frontend (Vite, http://localhost:5173)
npm run client
#   equivalent: cd client; npm run dev
```

Other root commands:

```powershell
npm run build    # build the frontend (client/dist)
npm test         # run backend tests (server/, node --test, 120s timeout)
```

The Vite dev server proxies `/api` to `http://localhost:5000`, so the
frontend can call relative `/api/...` URLs with no CORS setup in dev.

Backend health check: `GET http://localhost:5000/api/health`

> **Known local limitation:** on this development machine, the unsigned
> `mongod` binary used by `mongodb-memory-server` (test helper) is blocked
> from spawning (Windows Smart App Control). Real MongoDB connection via
> Atlas is unaffected — point `MONGO_URI` at Atlas and the app runs normally.
> Do **not** disable Windows security features to work around this.

## MongoDB Atlas configuration

1. Create a free cluster at [cloud.mongodb.com](https://cloud.mongodb.com).
2. Create a database user and whitelist your IP (Network Access).
3. Copy the connection string (Drivers → Node.js), e.g.:
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/<db>?retryWrites=true&w=majority`
4. Put it in the root `.env` (never commit this file — it is git-ignored):

```
PORT=5000
MONGO_URI=mongodb+srv://your_user:your_password@your_cluster.mongodb.net/jobtrack?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_secure_secret
JWT_EXPIRE=7d
```

`server/server.js` validates `MONGO_URI` + `JWT_SECRET` at startup and
exits with a clear message if either is missing — the server never runs
without a database. Connection errors are logged with credentials redacted.

## API (base: `/api`)

Job applications:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/applications` | List; query: `search`, `status`, `jobType`, `sort`, `upcoming=true` |
| POST | `/applications` | Create (201) |
| GET | `/applications/stats` | Dashboard stats: totals per status, upcoming interviews, recent |
| GET | `/applications/:id` | One application |
| PATCH / PUT | `/applications/:id` | Partial update |
| DELETE | `/applications/:id` | Delete |

Also present from the earlier backend foundation: `/api/health`,
`/api/auth/*`, `/api/users/*` (not used by the JobTrack UI, which is
single-user by design).

All errors share one shape: `{ success: false, message, errors? }`
(400 validation with per-field messages, 404 not found, 500 otherwise).

## Features

- **Dashboard** — total applications; Applied / Shortlisted / Interview /
  Selected counts (Rejected shown in the breakdown); status statistics
  with progress bars; recent applications; upcoming interviews.
- **CRUD** — add, view, edit and delete applications (company, role,
  description, location, job type, application date, status, interview
  date, application URL) with form + API validation.
- **Search & filter** — by company name or role, filter by status,
  sort by application date (newest/oldest).
- **Interview tracking** — upcoming interviews list with dates and
  pending states; empty/loading/error states throughout.

## Known limitations (honest status)

- **Verified (14 Dec 2026):** MongoDB Atlas connection successful
  (`connectDB()` via `server/config/db.js`); backend `GET /api/health`
  returned HTTP 200; frontend production build (`npm run build` in
  `client/`, output `client/dist`) completed successfully; backend modules
  load and validate (validator/schema spot-checks).
- **Full frontend CRUD workflow not yet verified.** Create → list →
  search/filter → edit → delete plus the dashboard/stats endpoints have
  not been exercised end-to-end in the browser against the live database.
  To complete verification: start the stack (backend on port 5000, then
  frontend) and exercise the flow, e.g. in the browser or with
  Postman/curl.
- **Backend test suites interrupted, not passed.** The suite
  (`npm test` in `server/` — `auth.test.js`, `profile.test.js`,
  `userModel.test.js`) requires a reachable MongoDB; the in-memory test
  database binary is blocked locally (see above), so the runs were stopped
  and recorded as interrupted in `docs/CODE0_USAGE.md` — not as passes.
- No authentication (intentional, single-user). Authorization can be added
  later on the existing route structure.

See `docs/CODE0_USAGE.md` for the development activity record.
