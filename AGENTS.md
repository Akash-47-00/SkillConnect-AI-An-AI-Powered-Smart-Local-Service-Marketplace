# AGENTS.md - SkillConnect AI (short on purpose, follow exactly)

Local service marketplace (Bangladesh). Roles: "Customer", "Provider", "Admin" (register accepts lowercase
"customer" | "provider"). The user is NOT a programmer: explain in simple words, give exact commands, keep changes small.

## Token-saving rules (free AI: be frugal)
- NEVER open or search: documentation/, diagrams/, any PDF or image, node_modules, dist, .git, package-lock.json, any .env file.
- Read ONLY: this file, the task, and from docs/skill.md ONLY "MASTER CONTEXT" plus the ONE step the user names.
  Read "SECTION 2 - LATER API" only if that step says "needs Section 2". Do not read the rest of skill.md.
- Then read only the source files the task touches. Never scan or rewrite the whole repo.

## Stack and folders
Backend: Node.js, Express 5, ES modules, PostgreSQL (pg), JWT, bcrypt -> backend/src (controllers, routes, middleware, utils,
config, scripts), backend/tests. SQL -> database/. Frontend: React + Vite + JavaScript (JSX) + plain CSS -> frontend/src.
Frontend libraries ONLY: react-router-dom, lucide-react, react-hot-toast (no Tailwind, UI kits or axios; use fetch).
Add no other package without asking.

## Hard rules
1. Do only the given step. No extra features, refactors, renames or reformatting of other code.
2. Stay in your lane: backend step -> only backend/, database/, docs/. Frontend step -> only frontend/, docs/.
3. NEVER print, copy or commit secrets (.env, DATABASE_URL, JWT_SECRET, passwords, GEMINI_API_KEY). Secrets live only in
   backend/.env; never in frontend code or VITE_* variables.
4. API LOCK: do not rename, remove, move or re-nest any route, request field, query name, status, role or response key from
   MASTER CONTEXT / SECTION 2. You may ADD extra response fields. Never invent endpoints, columns or fields: if something is
   missing, STOP and ask. Build only against the CURRENT API unless the step says "needs Section 2".
5. Never weaken, skip or delete tests or data to make something pass. Fix the code.
6. No destructive commands (drop database, rm -rf, git reset --hard, push --force, git clean). Do not commit, push or create
   branches unless told to.
7. Do not start a second server on port 5000 (the user may already run it). Frontend uses port 5173.
8. Keep security SIMPLE: do not add account blocking, rate limiting or email verification, and do NOT remove the existing
   bcrypt/JWT/role checks.
9. If the step is unclear or conflicts with the context, ask ONE short question before coding.

## Backend conventions
Keep the existing style: controllers in src/controllers, routes in src/routes, validation in src/utils/validators.js, errors
via AppError + errorHandler, multi-step writes with withTransaction, parameterized SQL only ($1, $2).
Envelope { success, message, data } / { success:false, message, errors? }. IDs are BIGINT (JSON strings). Database changes:
update database/schema.sql AND add an idempotent migration file (ADD COLUMN IF NOT EXISTS...), run by src/scripts/initDb.js.
Seeds use ON CONFLICT DO NOTHING. Add or update tests in backend/tests for every endpoint you add or change.

## Frontend conventions
All API calls go only through frontend/src/services (fetch wrapper); pages never call fetch directly. Login state from
context/AuthContext; guard pages with ProtectedRoute({ roles }). Use components/ui and CSS variables in styles/tokens.css; no
hard-coded colours or fonts. Every data page has loading skeleton, empty state and error + Retry; forms validate first, show
server errors, disable the button while loading and use toasts. Mobile first (360px), simple navigation (top navbar + tabs, no
sidebars). Money "৳1,200", dates "12 Jan 2027". Compare ids with String(a) === String(b). Show phone numbers only for Accepted bookings.

## Commands (user is on Windows; no bash-only syntax; if PowerShell blocks npm use npm.cmd)
backend/: npm run db:init (safe to repeat) | npm run seed:admin | npm run seed:demo (dev only) | npm run dev | npm test
frontend/: npm run dev | npm run build.   Health: http://localhost:5000/api/health and /api/health/db

## Before you finish
Run npm test (backend) or npm run build (frontend) and fix failures. Reply in simple words with: files changed, commands run and
results, how I test it by clicking, and anything skipped or unsure. Backend steps also end with a list of every endpoint touched
and its exact response keys. No "..." or TODO placeholders in delivered code; if you cannot finish, deliver complete files and
list what remains.
