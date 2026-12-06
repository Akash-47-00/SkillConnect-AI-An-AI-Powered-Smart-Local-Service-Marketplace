import pg from "pg";

const { Pool } = pg;

// Return DECIMAL / NUMERIC columns (budgets, prices, ratings) as numbers instead of strings
pg.types.setTypeParser(1700, (value) => parseFloat(value));

// One shared connection pool for the whole backend.
// DATABASE_URL is read from backend/.env (never commit the real password).
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Log unexpected errors on idle clients instead of crashing the server
pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL error:", err.message);
});

/**
 * Runs a parameterized SQL query (parameters prevent SQL injection).
 */
export const query = (text, params) => pool.query(text, params);

/**
 * Runs several queries inside one transaction.
 * If the callback throws, everything is rolled back.
 */
export async function withTransaction(callback) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export default pool;
