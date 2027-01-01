import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Inbox } from "lucide-react";
import toast from "react-hot-toast";
import ProviderHeader from "../components/common/ProviderHeader.jsx";
import ProviderRequestCard from "../components/common/ProviderRequestCard.jsx";
import {
  Alert,
  Badge,
  Card,
  ConfirmDialog,
  EmptyState,
  Skeleton,
} from "../components/ui/index.js";
import { bookingService } from "../services/bookingService.js";
import { providerService } from "../services/providerService.js";
import { serviceService } from "../services/serviceService.js";
import "../styles/provider.css";

const STATUS_STATS = [
  { key: "Pending", label: "Waiting for your response" },
  { key: "Accepted", label: "Confirmed jobs" },
  { key: "Rejected", label: "Declined requests" },
];

function getProfileCompletion(profile, serviceCount) {
  if (!profile) return null;
  const checks = [
    { label: "bio", done: Boolean(profile.bio && profile.bio.trim()) },
    { label: "skills", done: Boolean(profile.skills && profile.skills.trim()) },
    { label: "location", done: Boolean(profile.location && profile.location.trim()) },
    {
      label: "budget",
      done: profile.min_budget != null || profile.max_budget != null,
    },
    { label: "availability", done: Boolean(profile.availability && profile.availability.trim()) },
    { label: "at least 1 service", done: serviceCount > 0 },
  ];
  const completed = checks.filter((c) => c.done).length;
  const missing = checks.filter((c) => !c.done).map((c) => c.label);
  const percent = Math.round((completed / checks.length) * 100);
  const onlyMissingService = missing.length === 1 && missing[0] === "at least 1 service";

  return {
    percent,
    missing,
    isComplete: missing.length === 0,
    actionPath: onlyMissingService ? "/provider/services" : "/provider/profile",
    actionLabel: onlyMissingService ? "Add a service" : "Complete profile",
  };
}

export default function ProviderDashboardPage() {
  const [counts, setCounts] = useState({ Pending: 0, Accepted: 0, Rejected: 0 });
  const [countsLoading, setCountsLoading] = useState(true);
  const [countsError, setCountsError] = useState("");

  const [requests, setRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState("");

  const [completion, setCompletion] = useState(null);

  const [busyBookingId, setBusyBookingId] = useState(null);
  const [busyAction, setBusyAction] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);

  const loadCounts = useCallback(async () => {
    setCountsLoading(true);
    setCountsError("");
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
    } catch (error) {
      setCountsError(error.message || "Could not load request counts.");
    } finally {
      setCountsLoading(false);
    }
  }, []);

  const loadLatestRequests = useCallback(async () => {
    setRequestsLoading(true);
    setRequestsError("");
    try {
      const data = await bookingService.requests({ limit: 5 });
      setRequests(Array.isArray(data?.bookings) ? data.bookings : []);
    } catch (error) {
      setRequestsError(error.message || "Could not load recent requests.");
    } finally {
      setRequestsLoading(false);
    }
  }, []);

  const loadProfileCompletion = useCallback(async () => {
    try {
      const profileData = await providerService.getProfile();
      const profile = profileData?.provider;
      if (!profile) return;
      const servicesData = await serviceService.list({
        provider_id: String(profile.provider_id),
        limit: 1,
      });
      const serviceCount =
        servicesData?.pagination?.total ??
        (Array.isArray(servicesData?.services) ? servicesData.services.length : 0);
      setCompletion(getProfileCompletion(profile, serviceCount));
    } catch {
      // Non-blocking banner check
    }
  }, []);

  useEffect(() => {
    loadCounts();
    loadLatestRequests();
    loadProfileCompletion();
  }, [loadCounts, loadLatestRequests, loadProfileCompletion]);

  async function updateStatus(booking, status) {
    const id = String(booking.booking_id);
    setBusyBookingId(id);
    setBusyAction(status);
    try {
      await bookingService.updateStatus(id, status);
      toast.success(status === "Accepted" ? "Booking accepted" : "Booking rejected");
      setRejectTarget(null);
      await Promise.all([loadCounts(), loadLatestRequests()]);
    } catch (error) {
      toast.error(error.message || "Could not update booking status.");
    } finally {
      setBusyBookingId(null);
      setBusyAction(null);
    }
  }

  return (
    <main className="container provider-area-page">
      <ProviderHeader
        title="Provider Dashboard"
        subtitle="Track incoming booking requests and manage your services."
      />

      {/* Profile Completion Banner */}
      {completion && !completion.isComplete && (
        <section className="provider-completion" aria-label="Complete your profile">
          <div className="provider-completion__content">
            <h2 className="provider-completion__title">Complete your profile</h2>
            <p className="provider-completion__text">
              Still missing: {completion.missing.join(", ")}. A complete profile helps more
              customers find and book you.
            </p>
            <div className="provider-completion__progress-row">
              <progress
                className="provider-completion__bar"
                max={100}
                value={completion.percent}
                aria-label="Profile completion"
              />
              <span className="provider-completion__pct">{completion.percent}%</span>
            </div>
          </div>
          <div className="provider-completion__actions">
            <Link to={completion.actionPath} className="ui-btn ui-btn--primary ui-btn--md">
              <span>{completion.actionLabel}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      {/* Stat Cards */}
      <section aria-label="Request summary">
        {countsError && (
          <div style={{ marginBlockEnd: "var(--space-4)" }}>
            <Alert variant="error" title="Could not load counts" onRetry={loadCounts}>
              {countsError}
            </Alert>
          </div>
        )}
        <div className="provider-stats">
          {STATUS_STATS.map((stat) => (
            <Link
              key={stat.key}
              to={`/provider/requests?status=${stat.key}`}
              className="provider-stat-link"
            >
              <Badge status={stat.key} />
              {countsLoading ? (
                <Skeleton width="3.5rem" height="2rem" />
              ) : (
                <p className="provider-stat-link__value">{countsError ? "—" : counts[stat.key]}</p>
              )}
              <p className="provider-stat-link__label">{stat.label}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 5 Latest Requests */}
      <section aria-labelledby="provider-latest-title">
        <div className="provider-section-head">
          <h2 id="provider-latest-title" className="provider-section-title">
            Latest requests
          </h2>
          <Link to="/provider/requests" className="ui-btn ui-btn--ghost ui-btn--sm">
            <span>View all requests</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        {requestsLoading && (
          <div className="provider-requests-list" aria-label="Loading latest requests">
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

        {!requestsLoading && requestsError && (
          <Alert variant="error" title="Could not load requests" onRetry={loadLatestRequests}>
            {requestsError}
          </Alert>
        )}

        {!requestsLoading && !requestsError && requests.length === 0 && (
          <EmptyState
            icon={Inbox}
            title="No booking requests yet"
            description="When customers book your services, their requests will appear here."
          />
        )}

        {!requestsLoading && !requestsError && requests.length > 0 && (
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
