// Load environment variables from backend/.env before importing app.js
import "dotenv/config";
import app from "./app.js";
import { query } from "./config/db.js";

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.warn("JWT_SECRET is not set. Health checks remain available; authentication requires backend/.env configuration.");
}

// Start the HTTP server
app.listen(PORT, async () => {
  console.log(`SkillConnect AI backend server running on http://localhost:${PORT}`);

  // Report the database status at startup (the server keeps running either way)
  try {
    await query("SELECT 1");
    console.log("PostgreSQL connection successful");
  } catch (err) {
    console.error("PostgreSQL connection failed:", err.message);
  }
});
