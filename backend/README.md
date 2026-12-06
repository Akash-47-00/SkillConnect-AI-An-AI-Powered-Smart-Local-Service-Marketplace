# Backend setup

The backend uses Express and PostgreSQL. Existing frontend connectivity settings remain the same (`PORT=5000`, `FRONTEND_URL=http://localhost:5173`, and `GET /api/health`).

## First-time setup

1. Install Node.js 18+ and PostgreSQL.
2. From `backend/`, install packages with `npm install`.
3. Copy `.env.example` to `.env` and set `DATABASE_URL`, a private `JWT_SECRET`, and the admin email/password.
4. Create a PostgreSQL database named `skillconnect` (or use the name in `DATABASE_URL`).
5. From `backend/`, run `npm run db:init` to create tables and default service categories.
6. Run `npm run seed:admin` to create the admin account.
7. Run `npm run dev`.

The server can still start with the original two-variable setup, so `/api/health` remains available to verify frontend connectivity. Database-backed endpoints require PostgreSQL. Authentication also requires `JWT_SECRET`.

## Scripts

- `npm run dev` starts the server with nodemon.
- `npm start` starts the server normally.
- `npm run db:init` creates schema and inserts default categories.
- `npm run seed:admin` creates the configured admin account.
- `npm test` runs API integration tests. These require PostgreSQL setup, initialized tables, and a seeded admin account.

Do not commit `backend/.env` or real credentials.
