import { apiRequest } from "./api.js";

export const providerService = {
  list: (filters = {}) => apiRequest("/providers", { query: filters }),
  get: (id) => apiRequest(`/providers/${encodeURIComponent(id)}`),
  getProfile: () => apiRequest("/providers/profile"),
  updateProfile: (fields) => apiRequest("/providers/profile", { method: "PUT", body: fields }),
};
