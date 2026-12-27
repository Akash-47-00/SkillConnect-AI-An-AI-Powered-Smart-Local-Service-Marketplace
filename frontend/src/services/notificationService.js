import { apiRequest } from "./api.js";

export const notificationService = {
  list: (filters = {}) => apiRequest("/notifications", { query: filters }),
  markRead: (id) => apiRequest(`/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH" }),
};
