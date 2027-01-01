import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarX2 } from "lucide-react";
import toast from "react-hot-toast";
import ProviderHeader from "../components/common/ProviderHeader.jsx";
import ProviderRequestCard from "../components/common/ProviderRequestCard.jsx";
import {
  Alert,
  Card,
  ConfirmDialog,
  EmptyState,
  Pagination,
  Skeleton,
  Tabs,
} from "../components/ui/index.js";
import { bookingService } from "../services/bookingService.js";
import "../styles/provider.css";

const PAGE_LIMIT = 8;
const VALID_STATUSES = ["All", "Pending", "Accepted", "Rejected"];

const EMPTY_TITLES = {
  All: "No booking requests yet",
  Pending: "No pending requests",
  Accepted: "No accepted bookings",
  Rejected: "No rejected requests",
};

const EMPTY_DESCRIPTIONS = {
  All: "When customers request one of your services, it will appear here.",
  Pending: "You are all caught up! No requests are waiting for your reply.",
  Accepted: "Accepted bookings appear here along with the customer's phone number.",
  Rejected: "You have not rejected any booking requests.",
};

export default function ProviderRequestsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusParam = searchParams.get("status") || "All";
  const activeTab = VALID_STATUSES.includes(statusParam) ? statusParam : "All";
  const page = Math.max(parseInt(searchParams.get("page") || "1", 10) || 1, 1);

  const [counts, setCounts] = useState({ Pending: 0, Accepted: 0, Rejected: 0 });
  const [countsLoaded, setCountsLoaded] = useState(false);

  const [requests, setRequests] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [busyBookingId, setBusyBookingId] = useState(null);
  const [busyAction, setBusyAction] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);

  const loadCounts = useCallback(async () => {
    try {
      const [pending, accepted, rejected] = await Promise.all([
        bookingService.requests({ status: "Pending", limit: 1 }),
        bookingService.requests({ status: "Accepted", limit: 1 }),
        bookingService.requests({ status: "Rejected", limit: 1 }),
      ]);
      setCounts({
        Pending: pending?.pagination?.total ?? 0,
        Accepted: accepted?.pagination?.total ?? 0,
        Rejected: rejected?.pagination?.total ?? 0,
      });
      setCountsLoaded(true);
    } catch {
      setCountsLoaded(false);
    }
  }, []);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = { page, limit: PAGE_LIMIT };
      if (activeTab !== "All") query.status = activeTab;
      const data = await bookingService.requests(query);
      setRequests(Array.isArray(data?.bookings) ? data.bookings : []);
      setTotal(data?.pagination?.total ?? 0);
    } catch (err) {
      setError(err.message || "Could not load booking requests.");
    } finally {
      setLoading(false);
    }
  }, [activeTab, page]);

  useEffect(() => {
    loadCounts();
  }, [loadCounts]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  function handleTabChange(nextTab) {
    const next = new URLSearchParams();
    if (nextTab !== "All") next.set("status", nextTab);
    setSearchParams(next);
  }

  function handlePageChange(nextPage) {
    const next = new URLSearchParams(searchParams);
    if (nextPage > 1) next.set("page", String(nextPage));
    else next.delete("page");
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function updateStatus(booking, status) {
    const id = String(booking.booking_id);
    setBusyBookingId(id);
    setBusyAction(status);
    try {
      await bookingService.updateStatus(id, status);
      toast.success(status === "Accepted" ? "Booking accepted" : "Booking rejected");
      setRejectTarget(null);
      await Promise.all([loadCounts(), loadRequests()]);
    } catch (err) {
      toast.error(err.message || "Could not update booking status.");
    } finally {
      setBusyBookingId(null);
      setBusyAction(null);
    }
  }

  const allCount = counts.Pending + counts.Accepted + counts.Rejected;
  const tabs = [
    { id: "All", label: "All", count: countsLoaded ? allCount : undefined },
    { id: "Pending", label: "Pending", count: countsLoaded ? counts.Pending : undefined },
    { id: "Accepted", label: "Accepted", count: countsLoaded ? counts.Accepted : undefined },
    { id: "Rejected", label: "Rejected", count: countsLoaded ? counts.Rejected : undefined },
  ];

  return (
    <main className="container provider-area-page">
      <ProviderHeader
        title="Booking Requests"
        subtitle="Review incoming customer requests and accept or reject pending bookings."
      />

      <section className="provider-requests-section" aria-label="Incoming booking requests">
        <Tabs
          tabs={tabs}
          activeTab={activeTab}
          onChange={handleTabChange}
          label="Filter requests by status"
        />

        {loading && (
          <div className="provider-requests-list" aria-label="Loading booking requests">
            {Array.from({ length: 3 }, (_, index) => (
              <Card key={index} padding="lg">
                <Skeleton width="40%" height="1.25rem" />
                <div style={{ marginBlockStart: "var(--space-3)" }}>
                  <Skeleton lines={2} />
                </div>
              </Card>
            ))}
          </div>
        )}

        {!loading && error && (
          <Alert variant="error" title="Could not load requests" onRetry={loadRequests}>
            {error}
          </Alert>
        )}

        {!loading && !error && requests.length === 0 && (
          <EmptyState
            icon={CalendarX2}
            title={EMPTY_TITLES[activeTab]}
            description={EMPTY_DESCRIPTIONS[activeTab]}
          />
        )}

        {!loading && !error && requests.length > 0 && (
          <>
            <div className="provider-requests-list">
              {requests.map((booking) => (
                <ProviderRequestCard
                  key={String(booking.booking_id)}
                  booking={booking}
                  busyAction={
                    String(busyBookingId) === String(booking.booking_id) ? busyAction : null
                  }
                  onAccept={(b) => updateStatus(b, "Accepted")}
                  onReject={(b) => setRejectTarget(b)}
                />
              ))}
            </div>

            <div className="provider-pagination">
              <Pagination
                page={page}
                limit={PAGE_LIMIT}
                total={total}
                onPageChange={handlePageChange}
              />
            </div>
          </>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        onClose={() => {
          if (!busyAction) setRejectTarget(null);
        }}
        onConfirm={() => rejectTarget && updateStatus(rejectTarget, "Rejected")}
        title="Reject this booking request?"
        description={
          rejectTarget
            ? `Reject ${rejectTarget.customer_name}'s request for "${rejectTarget.service_title}"? This cannot be undone.`
            : ""
        }
        confirmText="Reject booking"
        variant="danger"
        loading={busyAction === "Rejected"}
      />
    </main>
  );
}
