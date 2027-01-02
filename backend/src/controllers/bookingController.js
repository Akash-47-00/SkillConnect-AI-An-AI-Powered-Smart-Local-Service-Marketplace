import { query, withTransaction } from "../config/db.js";
import AppError from "../utils/AppError.js";
import { getPagination, isNonEmpty, isPositiveInt, isValidDate, throwIfInvalid } from "../utils/validators.js";

const STATUSES = ["Pending", "Accepted", "Rejected", "Completed", "Cancelled"];

const ROLE_STATUSES = {
  Provider: ["Accepted", "Rejected", "Completed"],
  Customer: ["Cancelled"],
};

const ALLOWED_TRANSITIONS = {
  Provider: {
    Pending: ["Accepted", "Rejected"],
    Accepted: ["Completed"],
  },
  Customer: {
    Pending: ["Cancelled"],
  },
};

/**
 * POST /api/bookings  (Customer)
 * Sends a booking request for a service. The provider is notified.
 */
export async function createBooking(req, res) {
  const { service_id: serviceId, booking_date: bookingDate, address, note } = req.body ?? {};

  const errors = [];
  if (!isPositiveInt(serviceId)) errors.push("service_id must be a positive number");
  if (!isValidDate(bookingDate)) errors.push("booking_date must be a valid date in YYYY-MM-DD format");
  else if (bookingDate < new Date().toISOString().slice(0, 10)) errors.push("booking_date cannot be in the past");
  if (!isNonEmpty(address)) errors.push("address is required");
  if (note !== undefined && note !== null && typeof note !== "string") errors.push("note must be text");
  throwIfInvalid(errors);

  const booking = await withTransaction(async (client) => {
    const service = await client.query(
      `SELECT sl.service_id, sl.title, sl.provider_id, pp.user_id AS provider_user_id
       FROM service_listings sl JOIN provider_profiles pp ON pp.provider_id = sl.provider_id
       WHERE sl.service_id = $1 AND sl.is_active = TRUE`,
      [Number(serviceId)]
    );
    if (service.rowCount === 0) throw new AppError("Service not found", 404);
    const s = service.rows[0];

    const { rows } = await client.query(
      `INSERT INTO bookings (customer_id, provider_id, service_id, booking_date, address, note)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING booking_id, customer_id, provider_id, service_id, booking_date::text AS booking_date, address, note, status, created_at`,
      [req.user.id, s.provider_id, s.service_id, bookingDate, address.trim(), note ? note.trim() : null]
    );

    // Notify the provider about the new request
    await client.query("INSERT INTO notifications (user_id, message) VALUES ($1, $2)", [
      s.provider_user_id,
      `New booking request for "${s.title}" on ${bookingDate}`,
    ]);
    return rows[0];
  });

  res.status(201).json({ success: true, message: "Booking request sent", data: { booking } });
}

const BOOKING_SELECT = `
  SELECT b.booking_id, b.booking_date::text AS booking_date, b.address, b.note, b.status, b.created_at,
         sl.service_id, sl.title AS service_title, sl.price,
         pp.provider_id, pu.full_name AS provider_name, pu.phone AS provider_phone,
         cu.user_id AS customer_id, cu.full_name AS customer_name, cu.phone AS customer_phone,
         r.rating AS review_rating, r.comment AS review_comment
  FROM bookings b
  JOIN service_listings sl ON sl.service_id = b.service_id
  JOIN provider_profiles pp ON pp.provider_id = b.provider_id
  JOIN users pu ON pu.user_id = pp.user_id
  JOIN users cu ON cu.user_id = b.customer_id
  LEFT JOIN reviews r ON r.booking_id = b.booking_id`;

async function listBookings(column, value, req) {
  const { page, limit, offset } = getPagination(req.query);
  const { status } = req.query;
  if (status !== undefined && !STATUSES.includes(status)) {
    throw new AppError(`status must be one of: ${STATUSES.join(", ")}`, 400);
  }

  const params = [value];
  let where = `WHERE ${column} = $1`;
  if (status) { params.push(status); where += ` AND b.status = $2`; }

  const total = await query(`SELECT COUNT(*)::int AS total FROM bookings b ${where}`, params);
  const { rows } = await query(
    `${BOOKING_SELECT} ${where} ORDER BY b.created_at DESC, b.booking_id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );
  return { bookings: rows, pagination: { page, limit, total: total.rows[0].total } };
}

/**
 * GET /api/bookings/my  (Customer)
 * Booking history and status of the logged-in customer. Query: status, page, limit
 */
export async function myBookings(req, res) {
  const data = await listBookings("b.customer_id", req.user.id, req);
  res.status(200).json({ success: true, message: "Bookings fetched", data });
}

/**
 * GET /api/bookings/requests  (Provider)
 * Incoming booking requests of the logged-in provider. Query: status, page, limit
 */
export async function incomingRequests(req, res) {
  const provider = await query("SELECT provider_id FROM provider_profiles WHERE user_id = $1", [req.user.id]);
  if (provider.rowCount === 0) throw new AppError("Provider profile not found", 404);

  const data = await listBookings("b.provider_id", provider.rows[0].provider_id, req);
  res.status(200).json({ success: true, message: "Booking requests fetched", data });
}

/**
 * PATCH /api/bookings/:id/status  (Provider, Customer)
 * Provider: Pending -> Accepted | Rejected, Accepted -> Completed.
 * Customer: Pending -> Cancelled.
 * The other person is notified.
 */
export async function updateBookingStatus(req, res) {
  if (!isPositiveInt(req.params.id)) throw new AppError("Booking id must be a positive number", 400);
  const status = req.body?.status;
  const targetStatuses = ["Accepted", "Rejected", "Completed", "Cancelled"];
  if (!targetStatuses.includes(status)) {
    throw new AppError(`status must be one of: ${targetStatuses.join(", ")}`, 400);
  }
  const role = req.user.role;
  if (!ROLE_STATUSES[role]?.includes(status)) {
    throw new AppError(`You are not allowed to set booking status to ${status}`, 403);
  }

  const booking = await withTransaction(async (client) => {
    const ownerClause = role === "Provider" ? "pp.user_id = $2" : "b.customer_id = $2";
    // Lock the row so two requests cannot change the same booking at once
    const found = await client.query(
      `SELECT b.booking_id, b.status, b.customer_id, pp.user_id AS provider_user_id,
              b.booking_date::text AS booking_date, sl.title
       FROM bookings b
       JOIN provider_profiles pp ON pp.provider_id = b.provider_id
       JOIN service_listings sl ON sl.service_id = b.service_id
       WHERE b.booking_id = $1 AND ${ownerClause}
       FOR UPDATE OF b`,
      [Number(req.params.id), req.user.id]
    );
    if (found.rowCount === 0) throw new AppError("Booking not found", 404);
    const b = found.rows[0];
    const allowedNext = ALLOWED_TRANSITIONS[role]?.[b.status] ?? [];
    if (!allowedNext.includes(status)) {
      throw new AppError(`Cannot change booking from ${b.status} to ${status}`, 409);
    }

    const { rows } = await client.query(
      "UPDATE bookings SET status = $1 WHERE booking_id = $2 RETURNING booking_id, status",
      [status, b.booking_id]
    );

    const recipientId = role === "Provider" ? b.customer_id : b.provider_user_id;
    const message =
      role === "Provider"
        ? `Your booking for "${b.title}" on ${b.booking_date} was ${status.toLowerCase()}`
        : `Booking for "${b.title}" on ${b.booking_date} was cancelled by the customer`;

    await client.query("INSERT INTO notifications (user_id, message) VALUES ($1, $2)", [recipientId, message]);
    return rows[0];
  });

  res.status(200).json({ success: true, message: `Booking ${status.toLowerCase()}`, data: { booking } });
}
