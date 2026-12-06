import jwt from "jsonwebtoken";
import AppError from "../utils/AppError.js";
import { isBlacklisted } from "../utils/tokenBlacklist.js";
import { query } from "../config/db.js";

/**
 * Protects a route: requires "Authorization: Bearer <token>".
 * On success it sets req.user = { id, role, jti, exp }.
 */
export async function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) throw new AppError("Authentication token is missing", 401);

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    throw new AppError(err.name === "TokenExpiredError" ? "Token has expired" : "Invalid token", 401);
  }

  if (isBlacklisted(payload.jti)) throw new AppError("Token is no longer valid (logged out)", 401);

  // Make sure the account still exists and use the role stored in the database
  const { rows } = await query("SELECT user_id, role FROM users WHERE user_id = $1", [payload.id]);
  if (rows.length === 0) throw new AppError("User account no longer exists", 401);

  req.user = { id: rows[0].user_id, role: rows[0].role, jti: payload.jti, exp: payload.exp };
  next();
}

/**
 * Role-based access: authorize("Provider") or authorize("Customer", "Admin")
 * Must be used after authenticate.
 */
export const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    throw new AppError("You do not have permission to access this resource", 403);
  }
  next();
};
