import AppError from "../utils/AppError.js";

// Handles any request that did not match a route
export function notFound(req, res) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Central error handler: the server never crashes because of a bad request
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // Expected errors thrown by our own code
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
  }

  // Invalid JSON in the request body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Invalid JSON in request body" });
  }

  // PostgreSQL errors
  switch (err.code) {
    case "23505": // unique violation
      return res.status(409).json({ success: false, message: "This value already exists" });
    case "23503": // foreign key violation
      return res.status(400).json({ success: false, message: "Related record does not exist or is still in use" });
    case "23502": // not null violation
    case "23514": // check violation
    case "22P02": // invalid text representation (for example a bad id)
    case "22007": // invalid date format
      return res.status(400).json({ success: false, message: "Invalid data supplied" });
    case "ECONNREFUSED":
    case "28P01": // wrong database password
    case "3D000": // database does not exist
      console.error("Database connection problem:", err.message);
      return res.status(503).json({ success: false, message: "Database is not available" });
    default:
      break;
  }

  console.error("Unhandled error:", err);
  res.status(500).json({ success: false, message: "Internal server error" });
}
