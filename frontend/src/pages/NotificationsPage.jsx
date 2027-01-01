import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.jsx";
import { getNotificationTarget, useNotifications } from "../context/NotificationsContext.jsx";
import { notificationService } from "../services/notificationService.js";
import { timeAgo } from "../utils/format.js";
import {
  Alert,
  Card,
  EmptyState,
  PageHeader,
  Pagination,
  Skeleton,
  Tabs,
} from "../components/ui/index.js";
import "../styles/notifications.css";

const PAGE_LIMIT = 15;

export default function NotificationsPage() {
  const { user } = useAuth();
  const { unreadCount, markRead } = useNotifications();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("all");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_LIMIT, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [markingId, setMarkingId] = useState(null);

  const loadNotifications = useCallback(async (targetTab, targetPage) => {
    setLoading(true);
    setError(null);
    try {
      const query = { page: targetPage, limit: PAGE_LIMIT };
      if (targetTab === "unread") query.is_read = false;
      const data = await notificationService.list(query);
      const rows = Array.isArray(data?.notifications) ? data.notifications : [];
      const apiPage = Number(data?.pagination?.page) || targetPage;
      const apiLimit = Number(data?.pagination?.limit) || PAGE_LIMIT;
      const rawTotal = data?.pagination?.total;

      let total;
      if (rawTotal !== undefined && rawTotal !== null && !Number.isNaN(Number(rawTotal))) {
        total = Number(rawTotal);
      } else if (
        targetTab === "unread" &&
        data?.unread_count !== undefined &&
        data?.unread_count !== null &&
        !Number.isNaN(Number(data.unread_count))
      ) {
        total = Number(data.unread_count);
      } else if (rows.length < apiLimit) {
        total = (apiPage - 1) * apiLimit + rows.length;
      } else {
        const nextCheck = await notificationService.list({
          page: apiPage * apiLimit + 1,
          limit: 1,
        });
        const hasMore =
          Array.isArray(nextCheck?.notifications) && nextCheck.notifications.length > 0;
        total = hasMore ? apiPage * apiLimit + 1 : apiPage * apiLimit;
      }

      setItems(rows);
      setPagination({
        page: apiPage,
        limit: apiLimit,
        total,
      });
    } catch (err) {
      setError(err?.message || "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications(activeTab, page);
  }, [activeTab, page, loadNotifications]);

  function handleTabChange(nextTab) {
    setActiveTab(nextTab);
    setPage(1);
  }

  async function handleNotificationClick(item) {
    const id = item.notification_id;
    const isUnread = !item.is_read;
    const target = getNotificationTarget(user?.role);

    if (isUnread) {
      setMarkingId(String(id));
      try {
        await markRead(id, { wasUnread: true });
        if (activeTab === "unread") {
          setItems((prev) => prev.filter((row) => String(row.notification_id) !== String(id)));
          setPagination((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
        } else {
          setItems((prev) =>
            prev.map((row) =>
              String(row.notification_id) === String(id) ? { ...row, is_read: true } : row
            )
          );
        }
      } catch (err) {
        toast.error(err?.message || "Could not mark notification as read.");
        setMarkingId(null);
        return;
      }
      setMarkingId(null);
    }

    if (target) {
      navigate(target);
    }
  }

  const tabs = [
    { id: "all", label: "All" },
    { id: "unread", label: "Unread", count: unreadCount > 0 ? unreadCount : undefined },
  ];

  return (
    <main className="notifications-page container">
      <PageHeader
        title="Notifications"
        subtitle="Stay updated on your bookings and service requests."
      />

      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={handleTabChange}
        label="Filter notifications"
        className="notifications-page__tabs"
      />

      <Card padding="none" className="notifications-card">
        {loading && (
          <div className="notifications-skeleton" aria-busy="true" aria-label="Loading notifications">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="notifications-skeleton__row">
                <Skeleton width="0.625rem" height="0.625rem" circle />
                <div className="notifications-skeleton__text">
                  <Skeleton height="1rem" width="82%" />
                  <Skeleton height="0.875rem" width="28%" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="notifications-card__state">
            <Alert
              variant="error"
              title="Could not load notifications"
              message={error}
              onRetry={() => loadNotifications(activeTab, page)}
            />
          </div>
        )}

        {!loading && !error && items.length === 0 && (
          <div className="notifications-card__state">
            <EmptyState
              icon={Bell}
              title="You're all caught up"
              description={
                activeTab === "unread"
                  ? "You have no unread notifications right now."
                  : "New booking updates and alerts will show up here."
              }
            />
          </div>
        )}

        {!loading && !error && items.length > 0 && (
          <ul className="notifications-list" aria-label="Notification list">
            {items.map((item) => {
              const isUnread = !item.is_read;
              const isBusy = markingId === String(item.notification_id);
              return (
                <li key={item.notification_id} className="notifications-list__entry">
                  <button
                    type="button"
                    className={`notifications-item${isUnread ? " notifications-item--unread" : ""}`}
                    disabled={isBusy}
                    onClick={() => handleNotificationClick(item)}
                  >
                    <span
                      className={`notifications-item__dot${isUnread ? " notifications-item__dot--active" : ""}`}
                      aria-hidden="true"
                    />
                    <span className="notifications-item__body">
                      <span className="notifications-item__message">{item.message}</span>
                      <span className="notifications-item__time">{timeAgo(item.created_at)}</span>
                    </span>
                    {isUnread && <span className="notifications-sr-only">Unread notification</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {!loading && !error && (
        <Pagination
          page={pagination.page}
          limit={pagination.limit}
          total={pagination.total}
          onPageChange={setPage}
          className="notifications-page__pagination"
        />
      )}
    </main>
  );
}
