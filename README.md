# TaskFlow – Smart Task & Project Management System

A MERN stack application for organizing projects, creating tasks, tracking progress,
managing priorities and monitoring deadlines.

> **Status:** Phase 1 scaffolding complete. Authentication and CRUD features are
> implemented in later phases of the approved roadmap.

## Tech Stack
- **Frontend:** React (Vite), JavaScript, React Router, Axios
- **Backend:** Node.js, Express.js (REST API)
- **Database:** MongoDB with Mongoose

## Project Structure
```
client/                 React frontend (Vite)
server/                 Express backend
  config/               Database configuration
  models/               Mongoose models
  controllers/          Request handlers
  routes/               API routes
  middleware/           Auth & error middleware
  validators/           Input validation
  utils/                Helpers
  server.js             Entry point
docs/                   Project documentation
.env.example            Environment variable template
```

## Setup
1. Install dependencies in each app:
   ```bash
   cd client && npm install
   cd ../server && npm install
   ```
2. Configure environment variables:
   ```bash
   cp .env.example .env   # then fill in your own values
   ```
   Variables: `PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRE`.
   Never commit real credentials — `.env` is git-ignored.

## Run
```bash
# Backend (needs server/.env or root .env loaded by dotenv)
cd server && npm run dev        # nodemon, watches for changes
cd server && npm start          # production mode

# Frontend
cd client && npm run dev        # Vite dev server
```

Backend health check: `GET http://localhost:5000/api/health`

## API (planned, under /api)
- Auth: `POST /auth/register`, `POST /auth/login`
- Profile: `GET /users/profile`, `PUT /users/profile`
- Projects: CRUD on `/projects`
- Tasks: CRUD on `/tasks` (filter by status/priority/project, search)
- Dashboard: `GET /dashboard/stats`

See `docs/CODE0_USAGE.md` for the development activity record.
