import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { query, withTransaction } from "../config/db.js";
import AppError from "../utils/AppError.js";
import { blacklistToken } from "../utils/tokenBlacklist.js";
import { isEmail, isNonEmpty, isPhone, isStrongPassword, throwIfInvalid } from "../utils/validators.js";

const SALT_ROUNDS = 10;
const ROLES = { customer: "Customer", provider: "Provider" }; // Admin accounts are not self-registered

// Used to keep login timing similar when the email does not exist
const DUMMY_HASH = bcrypt.hashSync("dummy-password-1", SALT_ROUNDS);

/**
 * POST /api/auth/register
 * Creates a Customer or Provider account. Passwords are hashed with bcrypt.
 */
export async function register(req, res) {
  const { email, password, phone, role } = req.body ?? {};
  const fullName = req.body?.full_name ?? req.body?.name;

  const errors = [];
  if (!isNonEmpty(fullName)) errors.push("full_name is required");
  if (!isEmail(email)) errors.push("A valid email is required");
  if (!isStrongPassword(password)) errors.push("password must be at least 8 characters and contain a letter and a number");
  if (phone !== undefined && phone !== null && phone !== "" && !isPhone(phone)) errors.push("phone must contain 7 to 15 digits");
  const dbRole = ROLES[String(role ?? "").toLowerCase()];
  if (!dbRole) errors.push('role must be "customer" or "provider"');
  throwIfInvalid(errors);

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO users (full_name, email, password_hash, phone, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING user_id, full_name, email, phone, role, created_at`,
      [fullName.trim(), email.trim().toLowerCase(), passwordHash, phone ? phone.trim() : null, dbRole]
    );
    // Every provider gets an empty provider profile that can be filled in later
    if (dbRole === "Provider") {
      await client.query("INSERT INTO provider_profiles (user_id) VALUES ($1)", [rows[0].user_id]);
    }
    return rows[0];
  }).catch((err) => {
    if (err.code === "23505") throw new AppError("An account with this email already exists", 409);
    throw err;
  });

  res.status(201).json({ success: true, message: "Registration successful", data: { user } });
}

/**
 * POST /api/auth/login
 * Checks the email and password and returns a JWT token.
 */
export async function login(req, res) {
  const { email, password } = req.body ?? {};
  const errors = [];
  if (!isEmail(email)) errors.push("A valid email is required");
  if (!isNonEmpty(password)) errors.push("password is required");
  throwIfInvalid(errors);

  const { rows } = await query(
    "SELECT user_id, full_name, email, phone, role, password_hash FROM users WHERE email = $1",
    [email.trim().toLowerCase()]
  );
  const user = rows[0];
  const passwordOk = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !passwordOk) throw new AppError("Invalid email or password", 401);

  const token = jwt.sign({ id: user.user_id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    jwtid: randomUUID(),
  });

  delete user.password_hash;
  res.status(200).json({ success: true, message: "Login successful", data: { token, user } });
}

/**
 * POST /api/auth/logout
 * Invalidates the current token on the server. The client must also delete it.
 */
export async function logout(req, res) {
  blacklistToken(req.user.jti, req.user.exp);
  res.status(200).json({ success: true, message: "Logged out successfully" });
}

/**
 * GET /api/auth/me
 * Returns the logged-in user (used to restore the session and the role).
 */
export async function me(req, res) {
  const { rows } = await query(
    "SELECT user_id, full_name, email, phone, role, created_at FROM users WHERE user_id = $1",
    [req.user.id]
  );
  res.status(200).json({ success: true, message: "Current user", data: { user: rows[0] } });
}
