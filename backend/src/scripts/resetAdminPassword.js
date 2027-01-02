// Resets the password_hash of the Admin user matching ADMIN_EMAIL to ADMIN_PASSWORD from backend/.env.
// Refuses to run when NODE_ENV=production. Never prints the password.
// Usage (from the backend folder): node src/scripts/resetAdminPassword.js
import "dotenv/config";
import bcrypt from "bcrypt";
import pool from "../config/db.js";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to reset admin password when NODE_ENV=production.");
  process.exit(1);
}

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first.");
  process.exit(1);
}

try {
  const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  const { rowCount } = await pool.query(
    `UPDATE users
     SET password_hash = $1
     WHERE email = $2 AND role = 'Admin'`,
    [hash, ADMIN_EMAIL.toLowerCase()]
  );
  console.log(rowCount ? `Admin password updated for: ${ADMIN_EMAIL}` : `No Admin user found for: ${ADMIN_EMAIL}`);
} catch (err) {
  console.error("Could not reset admin password:", err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
