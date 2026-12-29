import { apiRequest } from "./api.js";

export const serviceService = {
  list: (filters = {}) => apiRequest("/services", { query: filters }),
  create: (fields) => apiRequest("/services", { method: "POST", body: fields }),
};
