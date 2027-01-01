import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "./AuthContext.jsx";
import { notificationService } from "../services/notificationService.js";

const POLL_INTERVAL_MS = 60_000;
const DROPDOWN_LIMIT = 8;

const NotificationsContext = createContext(null);

export function getNotificationTarget(role) {
  if (role === "Customer") return "/dashboard";
  if (role === "Provider") return "/provider/requests";
  return null;
}

export function NotificationsProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const generationRef = useRef(0);
  const hasLoadedRef = useRef(false);
  const isLoggedIn = Boolean(user) && !authLoading;
  const userId = user?.user_id ?? null;

  const refresh = useCallback(async ({ silent = false } = {}) => {
    if (!isLoggedIn) return null;
    const generation = generationRef.current;

    if (!silent && !hasLoadedRef.current) setLoading(true);
    setError(null);

    try {
      const data = await notificationService.list({ limit: DROPDOWN_LIMIT });
      if (generation !== generationRef.current) return null;

      setNotifications(Array.isArray(data?.notifications) ? data.notifications : []);
      setUnreadCount(Number(data?.unread_count) || 0);
      hasLoadedRef.current = true;
      return data;
    } catch (err) {
      if (generation !== generationRef.current) return null;
      setError(err?.message || "Could not load notifications.");
      return null;
    } finally {
      if (generation === generationRef.current) setLoading(false);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    generationRef.current += 1;
    hasLoadedRef.current = false;

    if (!isLoggedIn) {
      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
      setError(null);
      return undefined;
    }

    let timer = null;

    const stopPolling = () => {
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    const startPolling = () => {
      stopPolling();
      if (document.hidden) return;
      timer = window.setInterval(() => {
        if (!document.hidden) {
          refresh({ silent: true });
        }
      }, POLL_INTERVAL_MS);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopPolling();
      } else {
        refresh({ silent: true });
        startPolling();
      }
    };

    refresh();
    startPolling();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      generationRef.current += 1;
      stopPolling();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isLoggedIn, userId, refresh]);

  const markRead = useCallback(async (id, { wasUnread } = {}) => {
    const targetId = String(id);
    const generation = generationRef.current;

    await notificationService.markRead(id);
    if (generation !== generationRef.current) return;

    let foundInList = false;
    let changedToRead = false;

    setNotifications((prev) =>
      prev.map((item) => {
        if (String(item.notification_id) !== targetId) return item;
        foundInList = true;
        if (!item.is_read) {
          changedToRead = true;
          return { ...item, is_read: true };
        }
        return item;
      })
    );

    if (changedToRead || (!foundInList && wasUnread === true)) {
      setUnreadCount((count) => Math.max(0, count - 1));
    } else if (!foundInList && wasUnread === undefined) {
      refresh({ silent: true });
    }
  }, [refresh]);

  const value = useMemo(() => ({
    notifications,
    unreadCount,
    loading,
    error,
    refresh,
    markRead,
  }), [notifications, unreadCount, loading, error, refresh, markRead]);

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error("useNotifications must be used inside NotificationsProvider.");
  }
  return context;
}
