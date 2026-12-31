import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { Alert, Button, Input, Modal, Textarea } from "../ui/index.js";
import { bookingService } from "../../services/bookingService.js";
import { formatMoney } from "../../utils/format.js";

const MAX_NOTE_LENGTH = 300;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function getLocalTodayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function validateBookingField(name, value, today) {
  if (name === "booking_date") {
    if (!value || !DATE_RE.test(value)) return "Please select a valid booking date.";
    if (value < today) return "Booking date cannot be in the past.";
  }
  if (name === "address") {
    if (!String(value || "").trim()) return "Please enter the service address.";
  }
  if (name === "note") {
    if (String(value || "").length > MAX_NOTE_LENGTH) {
      return `Note must be ${MAX_NOTE_LENGTH} characters or fewer.`;
    }
  }
  return "";
}

export default function BookingModal({ open, isOpen, service, provider, onClose }) {
  const visible = Boolean((isOpen ?? open) && service);
  const today = getLocalTodayString();

  const [bookingDate, setBookingDate] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [serverMessages, setServerMessages] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Reset form state cleanly whenever the modal opens for a service
  useEffect(() => {
    if (visible) {
      setBookingDate("");
      setAddress("");
      setNote("");
      setFieldErrors({});
      setServerError("");
      setServerMessages([]);
      setSubmitting(false);
      setSubmitted(false);
    }
  }, [visible, service?.service_id]);

  function handleFieldChange(name, value) {
    if (name === "booking_date") setBookingDate(value);
    if (name === "address") setAddress(value);
    if (name === "note") setNote(value.slice(0, MAX_NOTE_LENGTH));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (serverError) {
      setServerError("");
      setServerMessages([]);
    }
  }

  function handleBlur(name, value) {
    setFieldErrors((prev) => ({ ...prev, [name]: validateBookingField(name, value, today) }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting || !service) return;

    setServerError("");
    setServerMessages([]);

    const nextErrors = {
      booking_date: validateBookingField("booking_date", bookingDate, today),
      address: validateBookingField("address", address, today),
      note: validateBookingField("note", note, today),
    };
    setFieldErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    const payload = {
      service_id: String(service.service_id),
      booking_date: bookingDate,
      address: address.trim(),
    };
    const trimmedNote = note.trim();
    if (trimmedNote) payload.note = trimmedNote;

    setSubmitting(true);
    try {
      await bookingService.create(payload);
      setSubmitted(true);
      toast.success("Request sent! The provider will respond soon.");
    } catch (error) {
      const message = error?.message || "Could not send booking request. Please try again.";
      const messages = Array.isArray(error?.errors)
        ? error.errors
            .map((item) => (typeof item === "string" ? item : item?.message || item?.msg))
            .filter(Boolean)
        : [];
      setServerError(message);
      setServerMessages(messages);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  const priceText =
    service?.price == null ? "Price on request" : formatMoney(service.price);

  return (
    <Modal
      open={visible}
      onClose={onClose}
      title={submitted ? "Booking Request Sent" : "Book this service"}
      footer={
        submitted ? (
          <>
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
            <Link to="/dashboard" className="ui-btn ui-btn--primary ui-btn--md" onClick={onClose}>
              View my bookings
            </Link>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" form="booking-request-form" loading={submitting}>
              {submitting ? "Sending request..." : "Send booking request"}
            </Button>
          </>
        )
      }
    >
      {service && submitted ? (
        <div className="booking-modal__success" role="status">
          <span className="booking-modal__success-icon" aria-hidden="true">
            <CheckCircle2 size={32} />
          </span>
          <h2 className="booking-modal__success-title">
            Request sent! The provider will respond soon.
          </h2>
          <p className="booking-modal__success-text">
            We sent your request for <strong>{service.title}</strong> to{" "}
            <strong>{provider?.full_name || "the provider"}</strong>. You can track the status in
            your dashboard.
          </p>
        </div>
      ) : (
        service && (
          <div className="booking-modal">
            <div className="booking-modal__summary">
              <div>
                <p className="booking-modal__service-title">{service.title}</p>
                <p className="booking-modal__provider">
                  Provider: {provider?.full_name || "Service provider"}
                </p>
              </div>
              <span className="booking-modal__price">{priceText}</span>
            </div>

            <form
              id="booking-request-form"
              className="booking-modal__form"
              onSubmit={handleSubmit}
              noValidate
            >
              {serverError && (
                <Alert variant="error">
                  <div>{serverError}</div>
                  {serverMessages.length > 0 && (
                    <ul className="booking-modal__server-errors">
                      {serverMessages.map((msg, index) => (
                        <li key={`${msg}-${index}`}>{msg}</li>
                      ))}
                    </ul>
                  )}
                </Alert>
              )}

              <Input
                label="Booking date"
                name="booking_date"
                type="date"
                min={today}
                value={bookingDate}
                onChange={(e) => handleFieldChange("booking_date", e.target.value)}
                onBlur={() => handleBlur("booking_date", bookingDate)}
                error={fieldErrors.booking_date}
                required
                autoFocus
              />

              <Input
                label="Service address"
                name="address"
                type="text"
                autoComplete="street-address"
                placeholder="House 12, Road 5, Dhanmondi, Dhaka"
                value={address}
                onChange={(e) => handleFieldChange("address", e.target.value)}
                onBlur={() => handleBlur("address", address)}
                error={fieldErrors.address}
                required
              />

              <div>
                <Textarea
                  label="Note (optional)"
                  name="note"
                  rows={3}
                  maxLength={MAX_NOTE_LENGTH}
                  placeholder="Share any helpful details about the problem..."
                  value={note}
                  onChange={(e) => handleFieldChange("note", e.target.value)}
                  onBlur={() => handleBlur("note", note)}
                  error={fieldErrors.note}
                />
                <p className="booking-modal__counter" aria-live="polite">
                  {note.length} / {MAX_NOTE_LENGTH} characters
                </p>
              </div>
            </form>
          </div>
        )
      )}
    </Modal>
  );
}
