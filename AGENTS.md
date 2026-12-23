# AGENTS.md - SkillConnect AI (keep short, follow exactly)

Local service marketplace (Bangladesh). Roles: Customer, Provider, Admin (API returns "Customer" |
"Provider" | "Admin"; register accepts lowercase "customer" | "provider"). AI features (Gemini) come
LATER: do not build them unless the task says so.

## Token-saving rules (free AI: be frugal)
- NEVER open, read or search: documentation/, diagrams/, any PDF or image, node_modules, dist, .git,
  package-lock.json, and every .env file. Everything you need is in the files below.
- Read ONLY: this file, the task the user gave you, and from docs/SkillConnect_Build_Prompts.md ONLY
  "Section 1 MASTER CONTEXT" (API contract, response shapes, design system) and the one step the user names.
  Do not read the rest of that file.
- Then read only the source files the task touches. Do not scan or rewrite the whole repo.

## Stack and folders
Backend: Node.js, Express 5, ES modules, PostgreSQL (pg), JWT, bcrypt -> backend/src (controllers,
routes, middleware, utils, config, scripts), backend/tests. Database SQL -> database/. Frontend: React +
Vite + JavaScript (JSX) + plain CSS -> frontend/src. Frontend libs allowed ONLY: react-router-dom,
lucide-react, react-hot-toast (no Tailwind, UI kits or axios; use fetch). Add no other packages without asking.

## Hard rules
1. Do only the given task. No extra features, refactors, renames or reformatting of other code.
2. Stay in your lane: backend task -> only backend/, database/, docs/. Frontend task -> only frontend/, docs/.
3. NEVER print, copy or commit secrets (.env, DATABASE_URL, JWT_SECRET, passwords, API keys). Never put
   secrets in frontend code or VITE_* variables.
4. CONTRACT LOCK: do not rename, remove, move, re-nest or change the type of any route, method, request
   field, query parameter, status, role or response key in Section 1. You may ADD extra response fields.
   If a change seems needed, STOP and ask. Never invent endpoints, columns or fields.
5. Never weaken, skip or delete tests or data to make something pass. Fix the code.
6. No destructive commands (drop database, rm -rf, git reset --hard, push --force, git clean).
   Do not commit, push or create branches unless the task says so.
7. Do not start a second server on port 5000 (the user may already run it). Frontend uses 5173.
8. If the task is unclear or conflicts with Section 1, ask ONE short question before coding.

## Backend conventions
- Keep existing style: controllers in src/controllers, routes in src/routes, validation in
  src/utils/validators.js, errors via AppError + central errorHandler, multi-step writes in withTransaction,
  parameterized SQL only ($1, $2).
- Envelope: { success:true, message, data } / { success:false, message, errors? }. 201 for create,
  400 validation, 401 not logged in, 403 wrong role, 404, 409.
- Auth header: Authorization: Bearer <token>; use authenticate + authorize(...roles). Check ownership on
  every update. Never return password hashes. No account blocking feature (no users.is_active). Phones are shown only for Accepted/Completed bookings.
- DB changes: update database/schema.sql (fresh DBs) AND an idempotent migration file (ADD COLUMN IF NOT
  EXISTS...). Seeds use ON CONFLICT DO NOTHING.
- Any endpoint added/changed -> update docs/API_REFERENCE.md and backend/tests in the same change.

## Frontend conventions
- All API calls only through frontend/src/services (fetch wrapper). Pages never call fetch directly.
- Auth via context/AuthContext; guard routes with ProtectedRoute({ roles }).
- Use shared components in components/ui and CSS variables in styles/tokens.css; no hard-coded colors/fonts.
- Every data page: loading skeleton, empty state, error + retry. Forms validate first, show server errors,
  disable the button while loading, use toasts. Mobile first (360px), visible focus, simple navigation
  (top navbar + tabs, no sidebars). Money "৳1,200", dates "12 Jan 2027". Ids are numbers.

## Commands (user is on Windows; no bash-only syntax; if PowerShell blocks npm use npm.cmd)
backend/: npm run db:init (safe to repeat) | npm run seed:admin | npm run seed:demo (dev only, from step B4)
| npm run dev | npm test.   frontend/: npm run dev | npm run build.
Health: GET http://localhost:5000/api/health and /api/health/db.

## Before you finish
Run npm test (backend) or npm run build (frontend) and fix failures. Then reply with: files changed,
commands run + results, how to test manually, anything you skipped or were unsure about. Backend tasks
also end with a CONTRACT REPORT: each endpoint touched, exact response data keys, "matches contract: yes/no".
If you cannot finish, deliver complete files (no "..." or TODO placeholders) and list what remains.
