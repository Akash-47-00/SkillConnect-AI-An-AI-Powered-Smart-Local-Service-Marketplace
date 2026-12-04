// Read the backend API base URL from frontend/.env (fallback uses Vite's /api proxy)
const API_BASE_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");

/**
 * Sends a GET request to /api/health to confirm the Express backend is running.
 */
export async function checkBackendHealth() {
  const response = await fetch(`${API_BASE_URL}/health`);

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return response.json();
}

export { API_BASE_URL };
