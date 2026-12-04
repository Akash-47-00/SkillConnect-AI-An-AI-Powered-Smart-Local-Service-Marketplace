// Load environment variables from backend/.env before importing app.js
import "dotenv/config";
import app from "./app.js";

const PORT = process.env.PORT || 5000;

// Start the HTTP server
app.listen(PORT, () => {
  console.log(`SkillConnect AI backend server running on http://localhost:${PORT}`);
});
