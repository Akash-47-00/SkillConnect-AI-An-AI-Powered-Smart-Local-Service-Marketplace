import { apiRequest } from "./api.js";

export const authService = {
  register: (fields) => apiRequest("/auth/register", { method: "POST", body: fields }),
  login: (fields) => apiRequest("/auth/login", { method: "POST", body: fields }),
  logout: () => apiRequest("/auth/logout", { method: "POST" }),
  me: () => apiRequest("/auth/me"),
};
