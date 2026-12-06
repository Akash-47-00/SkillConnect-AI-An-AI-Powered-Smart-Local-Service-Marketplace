import AppError from "./AppError.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[0-9]{7,15}$/;

export const isEmail = (v) => typeof v === "string" && EMAIL_REGEX.test(v.trim());
export const isPhone = (v) => typeof v === "string" && PHONE_REGEX.test(v.trim());
export const isNonEmpty = (v) => typeof v === "string" && v.trim().length > 0;
export const isPositiveInt = (v) => Number.isInteger(Number(v)) && Number(v) > 0;
export const isNumber = (v) => v !== null && v !== "" && !Number.isNaN(Number(v));

// Password rule: at least 8 characters, with at least one letter and one number
export const isStrongPassword = (v) =>
  typeof v === "string" && v.length >= 8 && /[A-Za-z]/.test(v) && /[0-9]/.test(v);

// Valid calendar date in YYYY-MM-DD format
export function isValidDate(v) {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/**
 * Throws a 400 AppError containing every validation message if the list is not empty.
 */
export function throwIfInvalid(errors) {
  if (errors.length > 0) throw new AppError("Validation failed", 400, errors);
}

/**
 * Reads page and limit query values safely (defaults: page 1, limit 10, max 50).
 */
export function getPagination(query) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 50);
  return { page, limit, offset: (page - 1) * limit };
}
