import { query } from "../config/db.js";
import AppError from "../utils/AppError.js";
import { getPagination, isNonEmpty, isNumber, isPositiveInt, throwIfInvalid } from "../utils/validators.js";

const PROVIDER_SELECT = `
  SELECT pp.provider_id, pp.user_id, u.full_name, u.phone, pp.bio, pp.skills, pp.location,
         pp.min_budget, pp.max_budget, pp.availability, pp.avg_rating,
         COALESCE((SELECT array_agg(DISTINCT c.category_name)
                   FROM service_listings sl JOIN categories c ON c.category_id = sl.category_id
                   WHERE sl.provider_id = pp.provider_id AND sl.is_active = TRUE), '{}') AS categories
  FROM provider_profiles pp
  JOIN users u ON u.user_id = pp.user_id`;

/**
 * GET /api/providers/profile  (Provider)
 * Returns the logged-in provider's own profile.
 */
export async function getMyProfile(req, res) {
  const { rows } = await query(`${PROVIDER_SELECT} WHERE pp.user_id = $1`, [req.user.id]);
  if (rows.length === 0) throw new AppError("Provider profile not found", 404);
  res.status(200).json({ success: true, message: "Provider profile fetched", data: { provider: rows[0] } });
}

/**
 * PUT /api/providers/profile  (Provider)
 * Updates bio, skills, location, budget range and availability.
 */
export async function updateMyProfile(req, res) {
  const body = req.body ?? {};
  const fields = {};
  const errors = [];

  for (const key of ["bio", "location", "availability"]) {
    if (body[key] !== undefined) {
      if (typeof body[key] !== "string") errors.push(`${key} must be text`);
      else fields[key] = body[key].trim();
    }
  }
  if (body.skills !== undefined) {
    // Accept either "wiring, fan repair" or ["wiring", "fan repair"]
    const skills = Array.isArray(body.skills) ? body.skills.join(", ") : body.skills;
    if (typeof skills !== "string") errors.push("skills must be text or a list of text");
    else fields.skills = skills.trim();
  }
  for (const key of ["min_budget", "max_budget"]) {
    if (body[key] !== undefined) {
      if (body[key] !== null && (!isNumber(body[key]) || Number(body[key]) < 0)) errors.push(`${key} must be a number of 0 or more`);
      else fields[key] = body[key] === null ? null : Number(body[key]);
    }
  }
  if (fields.min_budget != null && fields.max_budget != null && fields.min_budget > fields.max_budget) {
    errors.push("min_budget cannot be greater than max_budget");
  }
  if (Object.keys(fields).length === 0 && errors.length === 0) {
    errors.push("Send at least one field: bio, skills, location, min_budget, max_budget, availability");
  }
  throwIfInvalid(errors);

  // Column names come from a fixed list above, so building the SET clause is safe
  const keys = Object.keys(fields);
  const setClause = keys.map((k, i) => `${k} = $${i + 1}`).join(", ");
  const { rowCount } = await query(
    `UPDATE provider_profiles SET ${setClause} WHERE user_id = $${keys.length + 1}`,
    [...keys.map((k) => fields[k]), req.user.id]
  );
  if (rowCount === 0) throw new AppError("Provider profile not found", 404);

  const { rows } = await query(`${PROVIDER_SELECT} WHERE pp.user_id = $1`, [req.user.id]);
  res.status(200).json({ success: true, message: "Provider profile updated", data: { provider: rows[0] } });
}

/**
 * GET /api/providers
 * Search and filter providers.
 * Query: keyword, category_id, location, min_budget, max_budget, min_rating, page, limit
 */
export async function listProviders(req, res) {
  const { keyword, category_id: categoryId, location, min_budget: minBudget, max_budget: maxBudget, min_rating: minRating } = req.query;
  const { page, limit, offset } = getPagination(req.query);

  const errors = [];
  if (categoryId !== undefined && !isPositiveInt(categoryId)) errors.push("category_id must be a positive number");
  if (minBudget !== undefined && !isNumber(minBudget)) errors.push("min_budget must be a number");
  if (maxBudget !== undefined && !isNumber(maxBudget)) errors.push("max_budget must be a number");
  if (minRating !== undefined && (!isNumber(minRating) || Number(minRating) < 0 || Number(minRating) > 5)) errors.push("min_rating must be between 0 and 5");
  throwIfInvalid(errors);

  const where = [];
  const params = [];
  const add = (sql, value) => { params.push(value); where.push(sql.replace("?", `$${params.length}`)); };

  if (isNonEmpty(keyword)) {
    params.push(`%${keyword.trim()}%`);
    const n = `$${params.length}`;
    where.push(
      `(u.full_name ILIKE ${n} OR pp.skills ILIKE ${n} OR pp.bio ILIKE ${n}
        OR EXISTS (SELECT 1 FROM service_listings sl WHERE sl.provider_id = pp.provider_id AND sl.is_active = TRUE AND sl.title ILIKE ${n}))`
    );
  }
  if (categoryId !== undefined) add("EXISTS (SELECT 1 FROM service_listings sl WHERE sl.provider_id = pp.provider_id AND sl.is_active = TRUE AND sl.category_id = ?)", Number(categoryId));
  if (isNonEmpty(location)) add("pp.location ILIKE ?", `%${location.trim()}%`);
  if (maxBudget !== undefined) add("(pp.min_budget IS NULL OR pp.min_budget <= ?)", Number(maxBudget));
  if (minBudget !== undefined) add("(pp.max_budget IS NULL OR pp.max_budget >= ?)", Number(minBudget));
  if (minRating !== undefined) add("pp.avg_rating >= ?", Number(minRating));

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const countResult = await query(
    `SELECT COUNT(*)::int AS total FROM provider_profiles pp JOIN users u ON u.user_id = pp.user_id ${whereSql}`,
    params
  );
  const { rows } = await query(
    `${PROVIDER_SELECT} ${whereSql} ORDER BY pp.avg_rating DESC, pp.provider_id ASC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  res.status(200).json({
    success: true,
    message: "Providers fetched",
    data: { providers: rows, pagination: { page, limit, total: countResult.rows[0].total } },
  });
}

/**
 * GET /api/providers/:id
 * Returns one provider with their service listings.
 */
export async function getProvider(req, res) {
  if (!isPositiveInt(req.params.id)) throw new AppError("Provider id must be a positive number", 400);

  const { rows } = await query(`${PROVIDER_SELECT} WHERE pp.provider_id = $1`, [Number(req.params.id)]);
  if (rows.length === 0) throw new AppError("Provider not found", 404);

  const services = await query(
    `SELECT sl.service_id, sl.title, sl.description, sl.price, c.category_id, c.category_name
     FROM service_listings sl JOIN categories c ON c.category_id = sl.category_id
     WHERE sl.provider_id = $1 AND sl.is_active = TRUE ORDER BY sl.service_id`,
    [rows[0].provider_id]
  );

  res.status(200).json({ success: true, message: "Provider fetched", data: { provider: rows[0], services: services.rows } });
}
