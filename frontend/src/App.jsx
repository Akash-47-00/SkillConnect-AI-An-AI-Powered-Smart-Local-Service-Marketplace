import { useCallback, useEffect, useState } from "react";
import { API_BASE_URL, checkBackendHealth } from "./services/api.js";

function App() {
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("Checking connection to the Express backend...");

  const verifyConnection = useCallback(async (shouldIgnore = () => false) => {
    setStatus("loading");
    setMessage("Checking connection to the Express backend...");

    try {
      const data = await checkBackendHealth();
      if (!shouldIgnore()) {
        setStatus("connected");
        setMessage(data.message || "SkillConnect AI backend is running");
      }
    } catch (error) {
      if (!shouldIgnore()) {
        setStatus("error");
        setMessage(
          `Unable to connect to the backend (${error.message}). Make sure the Express server is running on port 5000.`
        );
      }
    }
  }, []);

  // Automatically check the backend health endpoint when the page loads
  useEffect(() => {
    let cancelled = false;
    verifyConnection(() => cancelled);

    return () => {
      cancelled = true;
    };
  }, [verifyConnection]);

  const statusClassName =
    status === "connected"
      ? "status-box status-box--success"
      : status === "error"
      ? "status-box status-box--error"
      : "status-box";

  const statusLabel =
    status === "connected"
      ? "Connected"
      : status === "error"
      ? "Connection Error"
      : "Checking";

  return (
    <main className="app-shell">
      <section className="status-card" aria-labelledby="app-title">
        <p className="eyebrow">Initial Development Environment</p>
        <h1 id="app-title">SkillConnect AI</h1>
        <p className="subtitle">
          AI-powered local service marketplace connecting customers with local service providers.
        </p>

        <div className="connection-section">
          <h2 className="connection-heading">Backend Connection Test</h2>

          {status === "loading" ? (
            <div className={statusClassName}>
              <p className="status-label">Status: {statusLabel}</p>
              <progress aria-label="Checking backend connection" />
              <p className="status-message">{message}</p>
            </div>
          ) : (
            <div
              className={statusClassName}
              role={status === "error" ? "alert" : "status"}
            >
              <p className="status-label">Status: {statusLabel}</p>
              <p className="status-message">{message}</p>
            </div>
          )}

          <p className="subtitle">
            Health Endpoint: <code>{`${API_BASE_URL}/health`}</code>
          </p>

          <button
            type="button"
            className="retry-button"
            onClick={() => verifyConnection()}
            disabled={status === "loading"}
          >
            {status === "loading" ? "Checking..." : "Test Connection Again"}
          </button>
        </div>
      </section>
    </main>
  );
}

export default App;
