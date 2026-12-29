import { query } from "../config/db.js";
import AppError from "../utils/AppError.js";
import { getPagination, isNonEmpty, isNumber, isPositiveInt, throwIfInvalid } from "../utils/validators.js";

/**
 * POST /api/services  (Provider)
 * Adds a service listing for the logged-in provider.
 */
export async function createService(req, res) {
  const { category_id: categoryId, title, description, price } = req.body ?? {};

  const errors = [];
  if (!isPositiveInt(categoryId)) errors.push("category_id must be a positive number");
  if (!isNonEmpty(title)) errors.push("title is required");
  if (description !== undefined && description !== null && typeof description !== "string") errors.push("description must be text");
  if (price !== undefined && price !== null && (!isNumber(price) || Number(price) < 0)) errors.push("price must be a number of 0 or more");
  throwIfInvalid(errors);

  const category = await query("SELECT 1 FROM categories WHERE category_id = $1", [Number(categoryId)]);
  if (category.rowCount === 0) throw new AppError("Category not found", 404);

  const provider = await query("SELECT provider_id FROM provider_profiles WHERE user_id = $1", [req.user.id]);
  if (provider.rowCount === 0) throw new AppError("Provider profile not found", 404);

  const { rows } = await query(
    `INSERT INTO service_listings (provider_id, category_id, title, description, price)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING service_id, provider_id, category_id, title, description, price`,
    [provider.rows[0].provider_id, Number(categoryId), title.trim(), description ? description.trim() : null, price == null ? null : Number(price)]
  );
  res.status(201).json({ success: true, message: "Service listing created", data: { service: rows[0] } });
}

/**
 * GET /api/services
 * Lists service listings. Query: category_id, provider_id, keyword, page, limit
 */
export async function listServices(req, res) {
  const { category_id: categoryId, provider_id: providerId, keyword } = req.query;
  const { page, limit, offset } = getPagination(req.query);

  const errors = [];
  if (categoryId !== undefined && !isPositiveInt(categoryId)) errors.push("category_id must be a positive number");
  if (providerId !== undefined && !isPositiveInt(providerId)) errors.push("provider_id must be a positive number");
  throwIfInvalid(errors);

  const where = [];
  const params = [];
  if (categoryId !== undefined) { params.push(Number(categoryId)); where.push(`sl.category_id = $${params.length}`); }
  if (providerId !== undefined) { params.push(Number(providerId)); where.push(`sl.provider_id = $${params.length}`); }
  if (isNonEmpty(keyword)) { params.push(`%${keyword.trim()}%`); where.push(`(sl.title ILIKE $${params.length} OR sl.description ILIKE $${params.length})`); }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const total = await query(`SELECT COUNT(*)::int AS total FROM service_listings sl ${whereSql}`, params);
  const { rows } = await query(
    `SELECT sl.service_id, sl.title, sl.description, sl.price, sl.provider_id, u.full_name AS provider_name,
            c.category_id, c.category_name
     FROM service_listings sl
     JOIN provider_profiles pp ON pp.provider_id = sl.provider_id
     JOIN users u ON u.user_id = pp.user_id
     JOIN categories c ON c.category_id = sl.category_id
     ${whereSql}
     ORDER BY sl.service_id DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );
  res.status(200).json({
    success: true,
    message: "Services fetched",
    data: { services: rows, pagination: { page, limit, total: total.rows[0].total } },
  });
}
