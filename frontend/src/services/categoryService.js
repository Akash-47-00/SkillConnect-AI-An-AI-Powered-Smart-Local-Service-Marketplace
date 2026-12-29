import { apiRequest } from "./api.js";

export const categoryService = {
  list: () => apiRequest("/categories"),
};
