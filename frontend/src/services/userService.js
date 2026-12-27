import { apiRequest } from "./api.js";

export const userService = {
  getProfile: () => apiRequest("/users/profile"),
  updateProfile: (fields) => apiRequest("/users/profile", { method: "PUT", body: fields }),
};
