# SkillConnect AI — Initial Architecture Notes

## 1. Project Overview

**SkillConnect AI** is an AI-powered smart local service marketplace designed to connect customers with skilled local service providers.

The application is planned around three user roles:

1. **Customer** — describes service needs, discovers providers, books services, and submits reviews.
2. **Service Provider** — manages professional profiles, listed services, availability, and booking requests.
3. **Admin** — oversees users, service providers, categories, bookings, and reviews.

---

## 2. Current Setup Scope (Initial Environment Only)

At this stage, only the foundational frontend and backend development environment is configured:

- **Frontend:** React.js + Vite (JavaScript/JSX) running on `http://localhost:5173`
- **Backend:** Node.js + Express.js (ES Modules) running on `http://localhost:5000`
- **Health Check:** `GET /api/health` returns `{ "success": true, "message": "SkillConnect AI backend is running" }`
- **Connectivity:** Enabled via Express `cors` (`FRONTEND_URL=http://localhost:5173`), frontend environment variable `VITE_API_URL=http://localhost:5000/api`, and a Vite `/api` development proxy.

### Not Yet Implemented (Future Phases)

- PostgreSQL database connection and schema/tables
- JWT authentication and role-based access control
- Google Gemini API integration
- Marketplace UI pages, dashboards, and feature endpoints

---

## 3. Folder Structure & Responsibilities

### Frontend (`frontend/src/`)

| Folder / File | Purpose |
|---|---|
| `assets/` | Images, logos, and static assets |
| `components/` | Reusable UI components (e.g., buttons, cards, navbar) |
| `pages/` | Page-level views (e.g., Home, Login, Dashboards) |
| `layouts/` | Shared page layouts (headers, sidebars, wrappers) |
| `services/` | HTTP client helpers for talking to the backend API (`api.js`) |
| `hooks/` | Custom React hooks |
| `context/` | React Context providers (e.g., future AuthContext) |
| `utils/` | Pure helper functions and formatters |
| `App.jsx` | Root React component (currently verifies `/api/health` connectivity) |
| `main.jsx` | Application entry point that mounts React into `#root` |
| `index.css` | Global base styles and CSS design tokens |

### Backend (`backend/src/`)

| Folder / File | Purpose |
|---|---|
| `config/` | Configuration modules (e.g., future database connection) |
| `controllers/` | Request/response handler functions |
| `routes/` | Express route definitions mounted in `app.js` |
| `middleware/` | Custom Express middleware (e.g., auth, error handling) |
| `services/` | Business logic and external API integrations (e.g., future Gemini service) |
| `models/` | Data models / query helpers |
| `utils/` | Reusable backend utilities |
| `app.js` | Express application setup (CORS, JSON parsing, routes) |
| `server.js` | Loads environment variables and starts the HTTP server |

---

## 4. Request Flow (Initial Connectivity Test)

```text
React Browser App (http://localhost:5173)
        │
        │  fetch(VITE_API_URL + "/health")
        │  -> GET http://localhost:5000/api/health
        ▼
Express Server (http://localhost:5000)
        │  - cors({ origin: FRONTEND_URL }) allows http://localhost:5173
        │  - returns JSON { success: true, message: "SkillConnect AI backend is running" }
        ▼
React UI displays "Connected" or an informative error message
```

---

## 5. Environment Variables & API Security Rules

- Store private secrets (PostgreSQL credentials, `JWT_SECRET`, `GEMINI_API_KEY`) **only** in `backend/.env` and read them via `process.env`.
- Never put private API keys in `frontend/.env` or any variable starting with `VITE_`, because Vite bundles `VITE_*` values into client-side browser code.
- Never commit `.env` files to Git; only commit `.env.example` files with placeholder values.
- If a secret is ever committed to Git, rotate/revoke the key immediately—deleting the file in a later commit does not remove it from Git history.

## 6. Backend Implementation Update

The backend now contains PostgreSQL-backed authentication and role checks, customer and provider profiles, provider/service discovery, booking requests and status updates, notifications, admin category creation, and integration tests. PostgreSQL tables and starter categories are defined in the repository-level `database/` folder. Follow [backend/README.md](../backend/README.md) for environment, database, and admin setup.

The original connectivity contract is retained: the backend defaults to port 5000, allows the frontend origin from `FRONTEND_URL` (default `http://localhost:5173`), and `GET /api/health` returns the same success response. The server starts without `JWT_SECRET` so an existing health-check-only local setup can still run; authenticated endpoints require the new environment configuration. Database-backed endpoints require PostgreSQL.

Google Gemini integration, reviews, and marketplace frontend pages are not implemented by this backend update.
