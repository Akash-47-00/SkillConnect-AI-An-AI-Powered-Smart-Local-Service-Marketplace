import { query } from "../config/db.js";
import AppError from "../utils/AppError.js";
import { isNonEmpty, isPhone, throwIfInvalid } from "../utils/validators.js";

const PROFILE_COLUMNS = "user_id, full_name, email, phone, role, created_at";

/**
 * GET /api/users/profile
 * Returns the logged-in user's profile.
 */
export async function getProfile(req, res) {
  const { rows } = await query(`SELECT ${PROFILE_COLUMNS} FROM users WHERE user_id = $1`, [req.user.id]);
  res.status(200).json({ success: true, message: "Profile fetched", data: { user: rows[0] } });
}

/**
 * PUT /api/users/profile
 * Updates full_name and/or phone of the logged-in user.
 */
export async function updateProfile(req, res) {
  const { full_name: fullName, phone } = req.body ?? {};

  const errors = [];
  if (fullName === undefined && phone === undefined) errors.push("Send at least one field: full_name or phone");
  if (fullName !== undefined && !isNonEmpty(fullName)) errors.push("full_name cannot be empty");
  if (phone !== undefined && phone !== null && phone !== "" && !isPhone(phone)) errors.push("phone must contain 7 to 15 digits");
  throwIfInvalid(errors);

  const { rows } = await query(
    `UPDATE users
     SET full_name = COALESCE($1, full_name),
         phone = CASE WHEN $2::boolean THEN $3 ELSE phone END
     WHERE user_id = $4
     RETURNING ${PROFILE_COLUMNS}`,
    [fullName === undefined ? null : fullName.trim(), phone !== undefined, phone ? phone.trim() : null, req.user.id]
  );
  if (rows.length === 0) throw new AppError("User not found", 404);

  res.status(200).json({ success: true, message: "Profile updated", data: { user: rows[0] } });
}
