import { Calendar, Check, MapPin, Phone, Wallet, X } from "lucide-react";
import { Badge, Button, Card } from "../ui/index.js";
import { formatDate, formatMoney, timeAgo } from "../../utils/format.js";

export default function ProviderRequestCard({
  booking,
  busyAction = null,
  onAccept,
  onReject,
}) {
  const isPending = booking.status === "Pending";
  const isAccepted = booking.status === "Accepted";
  const hasPhone = isAccepted && Boolean(booking.customer_phone);
  const isBusy = Boolean(busyAction);

  return (
    <Card as="article" padding="lg" className="request-card">
      <div className="request-card__header">
        <div className="request-card__identity">
          <h3 className="request-card__customer">{booking.customer_name}</h3>
          <p className="request-card__service">{booking.service_title}</p>
        </div>
        <Badge status={booking.status} />
      </div>

      <ul className="request-card__meta">
        <li className="request-card__meta-item">
          <Calendar size={16} className="request-card__meta-icon" aria-hidden="true" />
          <span>{formatDate(booking.booking_date)}</span>
        </li>
        <li className="request-card__meta-item">
          <MapPin size={16} className="request-card__meta-icon" aria-hidden="true" />
          <span>{booking.address}</span>
        </li>
        <li className="request-card__meta-item">
          <Wallet size={16} className="request-card__meta-icon" aria-hidden="true" />
          <strong>{booking.price == null ? "Price on request" : formatMoney(booking.price)}</strong>
        </li>
      </ul>

      {booking.note && <p className="request-card__note">{booking.note}</p>}

      <div className="request-card__footer">
        <span className="request-card__time">
          requested {timeAgo(booking.created_at)}
        </span>

        {isPending && (
          <div className="request-card__actions">
            <Button
              size="sm"
              variant="secondary"
              disabled={isBusy}
              loading={busyAction === "Rejected"}
              onClick={() => onReject?.(booking)}
            >
              <X size={16} aria-hidden="true" />
              <span>Reject</span>
            </Button>
            <Button
              size="sm"
              variant="primary"
              disabled={isBusy}
              loading={busyAction === "Accepted"}
              onClick={() => onAccept?.(booking)}
            >
              <Check size={16} aria-hidden="true" />
              <span>Accept</span>
            </Button>
          </div>
        )}

        {hasPhone && (
          <div className="request-card__actions">
            <span className="request-card__phone">
              <Phone size={15} aria-hidden="true" />
              <span>{booking.customer_phone}</span>
            </span>
            <a
              href={`tel:${booking.customer_phone}`}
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
