// Creates the Admin account from ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env
// Usage (from the backend folder): npm run seed:admin
import "dotenv/config";
import bcrypt from "bcrypt";
import pool from "../config/db.js";

const { ADMIN_NAME = "Platform Admin", ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first.");
  process.exit(1);
}

try {
  const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  const { rowCount } = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES ($1, $2, $3, 'Admin')
     ON CONFLICT (email) DO NOTHING`,
    [ADMIN_NAME, ADMIN_EMAIL.toLowerCase(), hash]
  );
  console.log(rowCount ? `Admin created: ${ADMIN_EMAIL}` : `Admin already exists: ${ADMIN_EMAIL}`);
} catch (err) {
  console.error("Could not create admin:", err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
