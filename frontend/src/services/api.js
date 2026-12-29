import toast from "react-hot-toast";

export const API_BASE_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");
const TOKEN_KEY = "sc_token";

export class ApiError extends Error {
  constructor(message, status, errors = []) {
    super(message || "Something went wrong.");
    this.name = "ApiError";
    this.status = status;
    this.errors = Array.isArray(errors) ? errors : [];
  }
}

export async function apiRequest(path, { method = "GET", body, query, headers = {} } = {}) {
  const url = new URL(`${API_BASE_URL}${path}`, window.location.origin);
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
    });
  }

  const token = localStorage.getItem(TOKEN_KEY);
  const requestHeaders = { Accept: "application/json", ...headers };
  if (body !== undefined) requestHeaders["Content-Type"] = "application/json";
  if (token) requestHeaders.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError("Could not connect to the server. Please try again.", 0, []);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || payload?.success === false) {
    const error = new ApiError(payload?.message || `Request failed (${response.status}).`, response.status, payload?.errors || []);
    if (response.status === 401 && token && path !== "/auth/login") {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event("sc:session-expired"));
      toast.error("Your session expired. Please log in again.");
      if (window.location.pathname !== "/login") window.location.assign("/login");
    }
    throw error;
  }

  return payload?.data;
}

export { TOKEN_KEY };
export async function checkBackendHealth() {
  return apiRequest("/health");
}
