import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  CalendarX2,
  MapPin,
  Phone,
  Search,
  User,
  Wallet,
} from "lucide-react";
import {
  Alert,
  Badge,
  Card,
  EmptyState,
  PageHeader,
  Pagination,
  Skeleton,
  Tabs,
} from "../components/ui/index.js";
import { useAuth } from "../context/AuthContext.jsx";
import { bookingService } from "../services/bookingService.js";
import { formatDate, formatMoney, timeAgo } from "../utils/format.js";
import "../styles/dashboard.css";

const PAGE_LIMIT = 8;

const STATUS_STATS = [
  { key: "Pending", label: "Awaiting provider reply" },
  { key: "Accepted", label: "Confirmed appointments" },
  { key: "Rejected", label: "Declined requests" },
];

const EMPTY_TITLES = {
  All: "No bookings yet",
  Pending: "No pending bookings",
  Accepted: "No accepted bookings",
  Rejected: "No rejected bookings",
};

const EMPTY_DESCRIPTIONS = {
  All: "When you request a service, your booking history and status updates will appear here.",
  Pending: "You do not have any booking requests waiting for a provider right now.",
  Accepted: "Confirmed bookings will show up here along with the provider's phone number.",
  Rejected: "You have no rejected booking requests.",
};

function getFirstName(fullName) {
  if (typeof fullName !== "string") return "there";
  const first = fullName.trim().split(/\s+/)[0];
  return first || "there";
}

function BookingCard({ booking }) {
  const providerPath = `/providers/${encodeURIComponent(String(booking.provider_id))}`;
  const isAccepted = booking.status === "Accepted";
  const hasPhone = isAccepted && Boolean(booking.provider_phone);

  return (
    <Card as="article" padding="lg" className="booking-card">
      <div className="booking-card__header">
        <div className="booking-card__heading">
          <h3 className="booking-card__title">
            <Link to={providerPath} className="booking-card__title-link">
              {booking.service_title}
            </Link>
          </h3>
          <p className="booking-card__provider">
            <User size={14} style={{ display: "inline", verticalAlign: "-2px" }} aria-hidden="true" />{" "}
            {booking.provider_name}
          </p>
        </div>
        <Badge status={booking.status} />
      </div>

      <ul className="booking-card__meta">
        <li className="booking-card__meta-item">
          <Calendar size={16} className="booking-card__meta-icon" aria-hidden="true" />
          <span>{formatDate(booking.booking_date)}</span>
        </li>
        <li className="booking-card__meta-item">
          <MapPin size={16} className="booking-card__meta-icon" aria-hidden="true" />
          <span>{booking.address}</span>
        </li>
        <li className="booking-card__meta-item">
          <Wallet size={16} className="booking-card__meta-icon" aria-hidden="true" />
          <strong>{booking.price == null ? "Price on request" : formatMoney(booking.price)}</strong>
        </li>
      </ul>

      {booking.note && <p className="booking-card__note">{booking.note}</p>}

      <div className="booking-card__footer">
        <span className="booking-card__requested">
          requested {timeAgo(booking.created_at)}
        </span>

        {hasPhone && (
          <div className="booking-card__contact">
            <span className="booking-card__phone">
              <Phone size={15} aria-hidden="true" />
              <span>{booking.provider_phone}</span>
            </span>
            <a
              href={`tel:${booking.provider_phone}`}
              className="ui-btn ui-btn--primary ui-btn--sm"
            >
              Call
            </a>
          </div>
        )}
      </div>
    </Card>
  );
}

export default function CustomerDashboardPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("All");
  const [page, setPage] = useState(1);

  const [counts, setCounts] = useState({ Pending: 0, Accepted: 0, Rejected: 0 });
  const [countsLoading, setCountsLoading] = useState(true);
  const [countsError, setCountsError] = useState("");

  const [bookings, setBookings] = useState([]);
  const [total, setTotal] = useState(0);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingsError, setBookingsError] = useState("");

  const loadCounts = useCallback(async () => {
    setCountsLoading(true);
    setCountsError("");
    try {
      const [pending, accepted, rejected] = await Promise.all([
        bookingService.mine({ status: "Pending", limit: 1 }),
        bookingService.mine({ status: "Accepted", limit: 1 }),
        bookingService.mine({ status: "Rejected", limit: 1 }),
      ]);
      setCounts({
        Pending: pending?.pagination?.total ?? 0,
        Accepted: accepted?.pagination?.total ?? 0,
        Rejected: rejected?.pagination?.total ?? 0,
      });
    } catch (error) {
      setCountsError(error.message || "Could not load booking counts.");
    } finally {
      setCountsLoading(false);
    }
  }, []);

  const loadBookings = useCallback(async () => {
    setBookingsLoading(true);
    setBookingsError("");
    try {
      const query = { page, limit: PAGE_LIMIT };
      if (activeTab !== "All") query.status = activeTab;
      const data = await bookingService.mine(query);
      setBookings(Array.isArray(data?.bookings) ? data.bookings : []);
      setTotal(data?.pagination?.total ?? 0);
    } catch (error) {
      setBookingsError(error.message || "Could not load your bookings.");
    } finally {
      setBookingsLoading(false);
    }
  }, [activeTab, page]);

  useEffect(() => {
    loadCounts();
  }, [loadCounts]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  function handleTabChange(nextTab) {
    setActiveTab(nextTab);
    setPage(1);
  }

  const allCount = counts.Pending + counts.Accepted + counts.Rejected;
  const tabs = [
    { id: "All", label: "All", count: countsLoading || countsError ? undefined : allCount },
    { id: "Pending", label: "Pending", count: countsLoading || countsError ? undefined : counts.Pending },
    { id: "Accepted", label: "Accepted", count: countsLoading || countsError ? undefined : counts.Accepted },
    { id: "Rejected", label: "Rejected", count: countsLoading || countsError ? undefined : counts.Rejected },
  ];

  return (
    <main className="container dashboard-page">
      <PageHeader
        title={`Hello, ${getFirstName(user?.full_name)}`}
        subtitle="Track your service requests and see updates from local professionals."
        actions={
          <Link to="/services" className="ui-btn ui-btn--primary ui-btn--md">
            <Search size={18} aria-hidden="true" />
            <span>Find a service</span>
          </Link>
        }
      />

      {/* Stat Cards */}
      <section aria-label="Booking summary">
        {countsError && (
          <div style={{ marginBlockEnd: "var(--space-4)" }}>
            <Alert variant="error" title="Could not load booking counts" onRetry={loadCounts}>
              {countsError}
            </Alert>
          </div>
        )}

        <div className="dashboard-stats">
          {STATUS_STATS.map((stat) => (
            <button
              key={stat.key}
              type="button"
              className={`dashboard-stat-card ${activeTab === stat.key ? "dashboard-stat-card--active" : ""}`.trim()}
              onClick={() => handleTabChange(stat.key)}
            >
              <div className="dashboard-stat-card__top">
                <Badge status={stat.key} />
              </div>
              {countsLoading ? (
                <Skeleton width="3.5rem" height="2rem" />
              ) : (
                <p className="dashboard-stat-card__value">{countsError ? "—" : counts[stat.key]}</p>
              )}
              <p className="dashboard-stat-card__label">{stat.label}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Bookings Tabs & List */}
      <section className="dashboard-bookings-section" aria-label="Your bookings">
        <Tabs tabs={tabs} activeTab={activeTab} onChange={handleTabChange} label="Filter bookings by status" />

        {bookingsLoading && (
          <div className="dashboard-bookings-list" aria-label="Loading bookings">
            {Array.from({ length: 3 }, (_, index) => (
              <Card key={index} padding="lg">
                <Skeleton width="45%" height="1.25rem" />
                <div style={{ marginBlockStart: "var(--space-3)" }}>
                  <Skeleton lines={2} />
                </div>
              </Card>
            ))}
          </div>
        )}

        {!bookingsLoading && bookingsError && (
          <Alert variant="error" title="Could not load bookings" onRetry={loadBookings}>
            {bookingsError}
          </Alert>
        )}

        {!bookingsLoading && !bookingsError && bookings.length === 0 && (
          <EmptyState
            icon={CalendarX2}
            title={EMPTY_TITLES[activeTab]}
            description={EMPTY_DESCRIPTIONS[activeTab]}
            action={
              <Link to="/services" className="ui-btn ui-btn--primary ui-btn--md">
                Browse services
              </Link>
            }
          />
        )}

        {!bookingsLoading && !bookingsError && bookings.length > 0 && (
          <>
            <div className="dashboard-bookings-list">
              {bookings.map((booking) => (
                <BookingCard key={String(booking.booking_id)} booking={booking} />
              ))}
            </div>

            <div className="dashboard-pagination">
              <Pagination
                page={page}
                limit={PAGE_LIMIT}
                total={total}
                onPageChange={setPage}
              />
            </div>
          </>
        )}
      </section>
    </main>
  );
}
