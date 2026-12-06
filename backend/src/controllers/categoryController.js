import { query } from "../config/db.js";
import { isNonEmpty, throwIfInvalid } from "../utils/validators.js";

/**
 * GET /api/categories  (public)
 * Lists all service categories.
 */
export async function listCategories(req, res) {
  const { rows } = await query("SELECT category_id, category_name, description FROM categories ORDER BY category_name");
  res.status(200).json({ success: true, message: "Categories fetched", data: { categories: rows } });
}

/**
 * POST /api/admin/categories  (Admin)
 * Adds a new service category.
 */
export async function createCategory(req, res) {
  const { category_name: name, description } = req.body ?? {};
  const errors = [];
  if (!isNonEmpty(name)) errors.push("category_name is required");
  if (description !== undefined && description !== null && typeof description !== "string") errors.push("description must be text");
  throwIfInvalid(errors);

  const { rows } = await query(
    "INSERT INTO categories (category_name, description) VALUES ($1, $2) RETURNING category_id, category_name, description",
    [name.trim(), description ? description.trim() : null]
  );
  res.status(201).json({ success: true, message: "Category created", data: { category: rows[0] } });
}
