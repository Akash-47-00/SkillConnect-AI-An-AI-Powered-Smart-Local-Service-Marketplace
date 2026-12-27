import { apiRequest } from "./api.js";

export const bookingService = {
  create: (fields) => apiRequest("/bookings", { method: "POST", body: fields }),
  mine: (filters = {}) => apiRequest("/bookings/my", { query: filters }),
  requests: (filters = {}) => apiRequest("/bookings/requests", { query: filters }),
  updateStatus: (id, status) => apiRequest(`/bookings/${encodeURIComponent(id)}/status`, { method: "PATCH", body: { status } }),
};
