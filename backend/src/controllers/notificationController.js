import { query } from "../config/db.js";
import AppError from "../utils/AppError.js";
import { getPagination, isPositiveInt } from "../utils/validators.js";

/**
 * GET /api/notifications
 * Lists the logged-in user's notifications. Query: is_read (true/false), page, limit
 */
export async function listNotifications(req, res) {
  const { page, limit, offset } = getPagination(req.query);
  const params = [req.user.id];
  let where = "WHERE user_id = $1";
  if (req.query.is_read !== undefined) {
    if (!["true", "false"].includes(req.query.is_read)) throw new AppError("is_read must be true or false", 400);
    params.push(req.query.is_read === "true");
    where += " AND is_read = $2";
  }

  const total = await query(`SELECT COUNT(*)::int AS total FROM notifications ${where}`, params);
  const { rows } = await query(
    `SELECT notification_id, message, is_read, created_at FROM notifications ${where}
     ORDER BY created_at DESC, notification_id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );
  const unread = await query("SELECT COUNT(*)::int AS n FROM notifications WHERE user_id = $1 AND is_read = FALSE", [req.user.id]);

  res.status(200).json({
    success: true,
    message: "Notifications fetched",
    data: {
      notifications: rows,
      unread_count: unread.rows[0].n,
      pagination: { page, limit, total: total.rows[0].total },
    },
  });
}

/**
 * PATCH /api/notifications/read-all
 * Marks all unread notifications of the logged-in user as read.
 */
export async function markAllAsRead(req, res) {
  const { rowCount } = await query(
    "UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE",
    [req.user.id]
  );
  res.status(200).json({
    success: true,
    message: "All notifications marked as read",
    data: { updated: rowCount },
  });
}

/**
 * PATCH /api/notifications/:id/read
 * Marks one of the user's notifications as read.
 */
export async function markAsRead(req, res) {
  if (!isPositiveInt(req.params.id)) throw new AppError("Notification id must be a positive number", 400);
  const { rowCount } = await query(
    "UPDATE notifications SET is_read = TRUE WHERE notification_id = $1 AND user_id = $2",
    [Number(req.params.id), req.user.id]
  );
  if (rowCount === 0) throw new AppError("Notification not found", 404);
  res.status(200).json({ success: true, message: "Notification marked as read" });
}
