import express from "express";
import cors from "cors";
import { query } from "./config/db.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import providerRoutes from "./routes/providerRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import serviceRoutes from "./routes/serviceRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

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

// Health check that also verifies the PostgreSQL connection
app.get("/api/health/db", async (req, res) => {
  await query("SELECT 1");
  res.status(200).json({ success: true, message: "Database connection is working" });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/providers", providerRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin", adminRoutes);

// 404 for unknown routes, then the central error handler (must be last)
app.use(notFound);
app.use(errorHandler);

export default app;
