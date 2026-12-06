<h1 align="center">🤖 SkillConnect AI</h1>
<h2 align="center">An AI-powered smart local service marketplace with intelligent provider matching</h2>

SkillConnect AI is an AI-powered local service marketplace that connects customers with skilled professionals and local service providers. Customers will be able to describe their problems in natural language, and AI will help identify the required service category and skills before recommending suitable professionals.

The platform is designed around three user roles:

1. **Customer**
2. **Service Provider**
3. **Admin**

---

## 🤝 Team Information

| No | Member Name           | Student ID  | Section | Role   |
|:---:|-----------------------|-------------|:-------:|:------:|
| 1   | Tanvir Islam          | 11230321301 | 7B      | Member |
| 2   | Reajul Islam Talukder | 11230321461 | 7B      | Leader |
| 3   | Md. Abdullah          | 11230321473 | 7B      | Member |

---

## ✨ Proposed Features

- **User Authentication:** Registration, login, and role-based access for Customers, Service Providers, and Admins.
- **AI-Powered Problem Understanding:** Natural-language problem analysis using Google Gemini API (planned Bangla and English support).
- **Intelligent Professional Matching:** Recommends providers based on skills, location, ratings, experience, and availability.
- **Service Provider Management:** Manage profiles, skills, categories, availability, and booking requests.
- **Booking Management:** Request services, accept/reject bookings, and track status and history.
- **Ratings and Reviews:** Customers rate completed services and submit feedback.
- **Admin Dashboard:** Manage users, service providers, categories, bookings, and reviews.

---

## 🛠️ Technology Stack

| Category | Technology |
|---|---|
| Frontend | React.js, Vite, JavaScript (JSX), CSS |
| Backend | Node.js, Express.js, JavaScript (ES Modules) |
| Database | PostgreSQL |
| AI Integration (Future) | Google Gemini API |
| Authentication | JSON Web Token (JWT) |
| Version Control | Git and GitHub |

---

## 📁 Project Folder Structure

```text
SkillConnect-AI/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── context/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   │
│   ├── .env.example
│   ├── .gitignore
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── services/
│   │   ├── models/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   │
│   ├── .env.example
│   ├── .gitignore
│   └── package.json
│
├── docs/
│   └── project-notes.md
│
├── .gitignore
└── README.md
```

---

## ⚙️ Installation Instructions

### Prerequisites

- **Node.js** (v18 or newer recommended) and **npm**
- **PostgreSQL** (local server or a PostgreSQL connection string)
- **Git**

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd SkillConnect-AI-An-AI-Powered-Smart-Local-Service-Marketplace
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create your private `backend/.env` from `backend/.env.example`. Set `DATABASE_URL` to your own PostgreSQL credentials, and replace `JWT_SECRET` with a long random value. For a local PostgreSQL installation using the default user and port, the URL format is:

```env
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/skillconnect
```

Create the `skillconnect` database using pgAdmin or `createdb skillconnect`, then initialize its tables and default categories:

```bash
npm run db:init
```

To create the configured admin on a new database, set `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD` in `backend/.env`, then run `npm run seed:admin`. This command does not overwrite an account with the same email.

### 3. Frontend Setup

Open a new terminal in the project root:

```bash
cd frontend
npm install
```

Create your local `frontend/.env` file from `frontend/.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

> **Windows PowerShell note:** If `npm` is blocked by execution policy in PowerShell, use `npm.cmd` (for example, `npm.cmd install` and `npm.cmd run dev`) or use Command Prompt / Git Bash.

---

## ▶️ How to Run Backend

From the `backend/` folder:

- **Development mode (auto-restarts with nodemon):**
  ```bash
  npm run dev
  ```
- **Standard mode:**
  ```bash
  npm start
  ```

Verify that the backend is running at `http://localhost:5000/api/health`. Verify its PostgreSQL connection at `http://localhost:5000/api/health/db`:

- `GET /api/health` checks the Express server.
- `GET /api/health/db` checks the PostgreSQL connection.

The basic health endpoint returns:

- URL: `http://localhost:5000/api/health`
- Expected JSON response:
  ```json
  {
    "success": true,
    "message": "SkillConnect AI backend is running"
  }
  ```

---

## ▶️ How to Run Frontend

From the `frontend/` folder:

- **Start development server:**
  ```bash
  npm run dev
  ```
  Open `http://localhost:5173` in your browser. The starter page will automatically test `GET /api/health` and display whether the backend is connected.

- **Build for production:**
  ```bash
  npm run build
  ```

---

## 🔐 Environment Variables & Security

- **Never commit `.env` files** to GitHub (`.gitignore` excludes `.env` and `.env.*` while keeping `.env.example`).
- **Keep private credentials on the backend** (`backend/.env`) and read them with `process.env`.
- **Never expose API keys in `VITE_*` variables**, because Vite embeds `VITE_*` values into client-side browser code.

---

## 🏗️ Initial System Architecture Diagram

```mermaid
flowchart TB
    Customer[Customer]
    Provider[Service Provider]
    Admin[Admin]

    subgraph FRONTEND["Frontend - React.js + Vite"]
        CD[Customer Dashboard]
        PD[Provider Dashboard]
        AD[Admin Dashboard]
        CI[Chatbot Interface]
    end

    subgraph BACKEND["Backend - Node.js + Express.js"]
        AUTH["Authentication (JWT)"]
        USER[User, Profile & Category Management]
        SEARCH[Search & Filter]
        BOOK[Booking & Notification]
        REC[AI Recommendation]
        CHAT[AI Chatbot]
    end

    DB[(PostgreSQL Database)]
    GEMINI["Google Gemini API<br/>External Service"]

    Customer <--> FRONTEND
    Provider <--> FRONTEND
    Admin <--> FRONTEND
    FRONTEND <-->|HTTPS / REST API<br/>JSON + JWT| BACKEND
    BACKEND <--> DB
    CHAT <--> GEMINI
    REC <--> GEMINI
```

For architectural details on the initial setup, see [docs/project-notes.md](docs/project-notes.md).
