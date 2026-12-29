# SkillConnect AI — Project Notes

## Overview

SkillConnect AI is a local service marketplace project. Its planned roles are customers, service providers, and admins. The current frontend is a React/Vite connectivity screen; the Express backend already contains PostgreSQL-backed authentication, provider, category, service, booking, notification, and admin routes. Google Gemini integration and the full marketplace UI are still future work.

## Current application setup

- Frontend: React and Vite, normally at `http://localhost:5173`.
- Backend: Node.js and Express, normally at `http://localhost:5000`.
- Database: PostgreSQL, configured by `DATABASE_URL` in the private `backend/.env` file.
- `GET /api/health` checks that the Express server is reachable.
- `GET /api/health/db` runs a PostgreSQL query and returns success only when the database is reachable.
- The Vite development server proxies `/api` requests to the backend.

## Database schema

The source of truth for the current schema is [`database/schema.sql`](../database/schema.sql). It defines these tables:

- `users`
- `provider_profiles`
- `categories`
- `service_listings`
- `bookings`
- `reviews`
- `notifications`

Each review references one booking, and the unique booking reference limits a booking to at most one review. Ratings are constrained to the 1–5 range. [`database/seed.sql`](../database/seed.sql) inserts default service categories with conflict-safe inserts. The categories table permits additional categories, so existing categories beyond the defaults remain valid. `npm run db:init` creates missing tables and inserts the default categories; it does not drop tables or records.

## First-time local database setup

1. Install PostgreSQL and create a database named `skillconnect` (or choose another name and use it in `DATABASE_URL`).
2. In `backend/`, install dependencies with `npm install`.
3. Copy `backend/.env.example` to `backend/.env`. Set `DATABASE_URL` to your own PostgreSQL username, password, host, port, and database. Set a private `JWT_SECRET`.
4. From `backend/`, run `npm run db:init` to create the schema and default categories.
5. For a new database, set `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD`, then run `npm run seed:admin`. The script leaves an account with the same email unchanged.
6. Start the API with `npm run dev` and open `/api/health/db` to check database connectivity.

Do not commit `.env` files or real credentials. Each teammate should use their own local `.env`; share only the `.env.example` template and setup instructions.

## Request flow

```text
React/Vite frontend
  └─ /api requests
       └─ Express routes and controllers
            └─ PostgreSQL connection pool (DATABASE_URL)
```

Private values such as database passwords, `JWT_SECRET`, and future Gemini API keys belong only in `backend/.env`. Never expose them through `VITE_*` variables, which are bundled into browser code.
