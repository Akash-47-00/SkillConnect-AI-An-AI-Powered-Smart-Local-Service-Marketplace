import { query, withTransaction } from "../config/db.js";
import AppError from "../utils/AppError.js";
import { getPagination, isNonEmpty, isPositiveInt, isValidDate, throwIfInvalid } from "../utils/validators.js";

const STATUSES = ["Pending", "Accepted", "Rejected"];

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
       WHERE sl.service_id = $1`,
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
         cu.user_id AS customer_id, cu.full_name AS customer_name, cu.phone AS customer_phone
  FROM bookings b
  JOIN service_listings sl ON sl.service_id = b.service_id
  JOIN provider_profiles pp ON pp.provider_id = b.provider_id
  JOIN users pu ON pu.user_id = pp.user_id
  JOIN users cu ON cu.user_id = b.customer_id`;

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
 * PATCH /api/bookings/:id/status  (Provider)
 * Accepts or rejects a pending booking. The customer is notified.
 */
export async function updateBookingStatus(req, res) {
  if (!isPositiveInt(req.params.id)) throw new AppError("Booking id must be a positive number", 400);
  const status = req.body?.status;
  if (!["Accepted", "Rejected"].includes(status)) {
    throw new AppError('status must be "Accepted" or "Rejected"', 400);
  }

  const booking = await withTransaction(async (client) => {
    // Lock the row so two requests cannot change the same booking at once
    const found = await client.query(
      `SELECT b.booking_id, b.status, b.customer_id, b.booking_date::text AS booking_date, sl.title
       FROM bookings b
       JOIN provider_profiles pp ON pp.provider_id = b.provider_id
       JOIN service_listings sl ON sl.service_id = b.service_id
       WHERE b.booking_id = $1 AND pp.user_id = $2
       FOR UPDATE OF b`,
      [Number(req.params.id), req.user.id]
    );
    if (found.rowCount === 0) throw new AppError("Booking not found", 404);
    const b = found.rows[0];
    if (b.status !== "Pending") throw new AppError(`This booking is already ${b.status}`, 409);

    const { rows } = await client.query(
      "UPDATE bookings SET status = $1 WHERE booking_id = $2 RETURNING booking_id, status",
      [status, b.booking_id]
    );
    await client.query("INSERT INTO notifications (user_id, message) VALUES ($1, $2)", [
      b.customer_id,
      `Your booking for "${b.title}" on ${b.booking_date} was ${status.toLowerCase()}`,
    ]);
    return rows[0];
  });

  res.status(200).json({ success: true, message: `Booking ${status.toLowerCase()}`, data: { booking } });
}
