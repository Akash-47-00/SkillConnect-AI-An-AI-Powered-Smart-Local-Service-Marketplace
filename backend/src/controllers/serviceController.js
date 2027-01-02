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

  const where = ["sl.is_active = TRUE"];
  const params = [];
  if (categoryId !== undefined) { params.push(Number(categoryId)); where.push(`sl.category_id = $${params.length}`); }
  if (providerId !== undefined) { params.push(Number(providerId)); where.push(`sl.provider_id = $${params.length}`); }
  if (isNonEmpty(keyword)) { params.push(`%${keyword.trim()}%`); where.push(`(sl.title ILIKE $${params.length} OR sl.description ILIKE $${params.length})`); }
  const whereSql = `WHERE ${where.join(" AND ")}`;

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

/**
 * GET /api/services/my  (Provider)
 * Lists all service listings belonging to the logged-in provider (active and hidden).
 */
export async function listMyServices(req, res) {
  const { page, limit, offset } = getPagination(req.query);
  const provider = await query("SELECT provider_id FROM provider_profiles WHERE user_id = $1", [req.user.id]);
  if (provider.rowCount === 0) throw new AppError("Provider profile not found", 404);
  const providerId = provider.rows[0].provider_id;

  const total = await query(
    "SELECT COUNT(*)::int AS total FROM service_listings WHERE provider_id = $1",
    [providerId]
  );
  const { rows } = await query(
    `SELECT sl.service_id, sl.title, sl.description, sl.price, sl.is_active,
            c.category_id, c.category_name
     FROM service_listings sl
     JOIN categories c ON c.category_id = sl.category_id
     WHERE sl.provider_id = $1
     ORDER BY sl.service_id DESC
     LIMIT $2 OFFSET $3`,
    [providerId, limit, offset]
  );
  res.status(200).json({
    success: true,
    message: "My services fetched",
    data: { services: rows, pagination: { page, limit, total: total.rows[0].total } },
  });
}

/**
 * PUT /api/services/:id  (Provider, owner only)
 * Updates a service listing owned by the logged-in provider.
 */
export async function updateService(req, res) {
  if (!isPositiveInt(req.params.id)) throw new AppError("Service id must be a positive number", 400);
  const { category_id: categoryId, title, description, price, is_active: isActive } = req.body ?? {};

  const fields = {};
  const errors = [];

  if (categoryId !== undefined) {
    if (!isPositiveInt(categoryId)) errors.push("category_id must be a positive number");
    else fields.category_id = Number(categoryId);
  }
  if (title !== undefined) {
    if (!isNonEmpty(title)) errors.push("title must be a non-empty string");
    else fields.title = title.trim();
  }
  if (description !== undefined) {
    if (description !== null && typeof description !== "string") errors.push("description must be text");
    else fields.description = description === null ? null : description.trim();
  }
  if (price !== undefined) {
    if (price !== null && (!isNumber(price) || Number(price) < 0)) errors.push("price must be a number of 0 or more");
    else fields.price = price === null ? null : Number(price);
  }
  if (isActive !== undefined) {
    if (typeof isActive !== "boolean") errors.push("is_active must be true or false");
    else fields.is_active = isActive;
  }
  if (Object.keys(fields).length === 0 && errors.length === 0) {
    errors.push("Send at least one field: category_id, title, description, price, is_active");
  }
  throwIfInvalid(errors);

  if (fields.category_id !== undefined) {
    const category = await query("SELECT 1 FROM categories WHERE category_id = $1", [fields.category_id]);
    if (category.rowCount === 0) throw new AppError("Category not found", 404);
  }

  const provider = await query("SELECT provider_id FROM provider_profiles WHERE user_id = $1", [req.user.id]);
  if (provider.rowCount === 0) throw new AppError("Provider profile not found", 404);

  const keys = Object.keys(fields);
  const setClause = keys.map((k, i) => `${k} = $${i + 1}`).join(", ");
  const { rows } = await query(
    `UPDATE service_listings SET ${setClause}
     WHERE service_id = $${keys.length + 1} AND provider_id = $${keys.length + 2}
     RETURNING service_id, provider_id, category_id, title, description, price, is_active`,
    [...keys.map((k) => fields[k]), Number(req.params.id), provider.rows[0].provider_id]
  );
  if (rows.length === 0) throw new AppError("Service not found", 404);

  res.status(200).json({ success: true, message: "Service listing updated", data: { service: rows[0] } });
}

/**
 * DELETE /api/services/:id  (Provider, owner only)
 * Hides a service listing by setting is_active = false.
 */
export async function deleteService(req, res) {
  if (!isPositiveInt(req.params.id)) throw new AppError("Service id must be a positive number", 400);

  const provider = await query("SELECT provider_id FROM provider_profiles WHERE user_id = $1", [req.user.id]);
  if (provider.rowCount === 0) throw new AppError("Provider profile not found", 404);

  const { rowCount } = await query(
    `UPDATE service_listings SET is_active = FALSE
     WHERE service_id = $1 AND provider_id = $2`,
    [Number(req.params.id), provider.rows[0].provider_id]
  );
  if (rowCount === 0) throw new AppError("Service not found", 404);

  res.status(200).json({ success: true, message: "Service listing removed" });
}
