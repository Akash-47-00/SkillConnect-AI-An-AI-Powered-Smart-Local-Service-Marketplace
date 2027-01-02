// Creates all tables from database/schema.sql, applies migrations, and inserts default categories.
// Usage (from the backend folder): npm run db:init
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pool from "../config/db.js";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../../database");

try {
  await pool.query(fs.readFileSync(path.join(dir, "schema.sql"), "utf8"));
  console.log("Tables created from database/schema.sql");
  await pool.query(fs.readFileSync(path.join(dir, "migration_001.sql"), "utf8"));
  console.log("Migration applied from database/migration_001.sql");
  await pool.query(fs.readFileSync(path.join(dir, "seed.sql"), "utf8"));
  console.log("Default categories inserted from database/seed.sql");
} catch (err) {
  console.error("Database setup failed:", err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
