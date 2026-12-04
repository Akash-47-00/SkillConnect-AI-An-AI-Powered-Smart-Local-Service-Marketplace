import express from "express";
import cors from "cors";

// Create the Express application instance
const app = express();

// Allow requests from the React frontend using the origin in backend/.env
const allowedOrigin = process.env.FRONTEND_URL || "http://localhost:5173";

app.use(
  cors({
    origin: allowedOrigin,
  })
);

// Parse incoming JSON payloads in request bodies
app.use(express.json());

// Basic health check endpoint to verify the backend is reachable
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "SkillConnect AI backend is running",
  });
});

// Future API routes (auth, users, services, bookings, ai) will be mounted here

export default app;
