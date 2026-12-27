import { useState } from "react";
import toast from "react-hot-toast";
import { Search, Sparkles, Wrench } from "lucide-react";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
  Spinner,
  StarRating,
  Switch,
  Tabs,
  Textarea,
} from "../components/ui/index.js";
import { formatDate, formatMoney, timeAgo } from "../utils/format.js";

const SWATCHES = [
  { name: "Brand", label: "#1DBF73", cssVar: "var(--color-brand)" },
  { name: "Primary", label: "#0F8550", cssVar: "var(--color-primary)" },
  { name: "Hover", label: "#0B6B41", cssVar: "var(--color-primary-hover)" },
  { name: "Green 50", label: "#E8F8F0", cssVar: "var(--color-green-50)" },
  { name: "Ink", label: "#1A1A1A", cssVar: "var(--color-ink)" },
  { name: "Text", label: "#404145", cssVar: "var(--color-text)" },
  { name: "Muted", label: "#62646A", cssVar: "var(--color-muted)" },
  { name: "Border", label: "#DADBDD", cssVar: "var(--color-border)" },
  { name: "Surface", label: "#F7F7F7", cssVar: "var(--color-surface)" },
];

const SAMPLE_CATEGORIES = [
  { value: "1", label: "Electrician" },
  { value: "2", label: "Plumber" },
  { value: "3", label: "Tutor" },
  { value: "4", label: "Mechanic" },
  { value: "5", label: "Cleaner" },
];

export default function StyleguidePage() {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("1");
  const [notes, setNotes] = useState("");
  const [available, setAvailable] = useState(true);
  const [rating, setRating] = useState(4);
  const [loadingBtn, setLoadingBtn] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [page, setPage] = useState(2);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const sampleRecentDate = new Date(Date.now() - 2 * 60 * 60 * 1000);

  function handleToastDemo() {
    toast.success("SkillConnect AI toast notification works!");
  }

  function handleLoadingToggle() {
    setLoadingBtn(true);
    setTimeout(() => {
      setLoadingBtn(false);
      toast.success("Action completed");
    }, 900);
  }

  const tabs = [
    {
      id: "overview",
      label: "Overview",
      content: (
        <p>
          Overview tab content. Mobile horizontal scroll keeps tabs on one clean row even at 360px
          width.
        </p>
      ),
    },
    {
      id: "services",
      label: "Services",
      count: 4,
      content: <p>Sample service listings panel with {formatMoney(1200)} base price.</p>,
    },
    {
      id: "bookings",
      label: "Bookings",
      count: 12,
      content: <p>Scheduled booking date sample: {formatDate("2027-01-12")}.</p>,
    },
    {
      id: "notifications",
      label: "Notifications",
      count: 3,
      content: <p>Updated {timeAgo(sampleRecentDate)}.</p>,
    },
  ];

  return (
    <main className="container sg-page">
      <PageHeader
        title="SkillConnect AI Styleguide"
        subtitle="Visual check of every color token, formatter, and UI component on desktop and mobile (360px)."
        actions={
          <>
            <Button variant="secondary" onClick={handleToastDemo}>
              Show Toast
            </Button>
            <Button onClick={() => setModalOpen(true)}>Open Modal</Button>
          </>
        }
      />

      <div className="sg-sections">
        {/* 1. Colors */}
        <section aria-labelledby="sg-colors">
          <h2 id="sg-colors" className="sg-section-title">
            1. Color Palette
          </h2>
          <div className="sg-swatch-grid">
            {SWATCHES.map((swatch) => (
              <div key={swatch.name} className="sg-swatch">
                <div className="sg-swatch__color" style={{ backgroundColor: swatch.cssVar }} />
                <div className="sg-swatch__meta">
                  <p className="sg-swatch__name">{swatch.name}</p>
                  <p className="sg-swatch__hex">{swatch.label}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Formatters & Badges */}
        <section aria-labelledby="sg-badges">
          <h2 id="sg-badges" className="sg-section-title">
            2. Badges, Avatars, StarRating & Formatters
          </h2>
          <div className="sg-grid-2">
            <Card padding="lg">
              <div className="sg-stack">
                <div className="sg-row">
                  <Badge status="Pending" />
                  <Badge status="Accepted" />
                  <Badge status="Rejected" />
                  <Badge status="Completed" />
                  <Badge status="Cancelled" />
                </div>
                <div className="sg-row">
                  <Badge variant="brand">Top Rated</Badge>
                  <Badge variant="neutral">Verified</Badge>
                </div>
                <p>
                  <strong>Formatters:</strong> Money <code>{formatMoney(1200)}</code> · Date{" "}
                  <code>{formatDate("2027-01-12")}</code> · Time ago{" "}
                  <code>{timeAgo(sampleRecentDate)}</code>
                </p>
              </div>
            </Card>

            <Card padding="lg">
              <div className="sg-stack">
                <div className="sg-row">
                  <Avatar name="Tanvir Islam" size="sm" />
                  <Avatar name="Reajul Islam" size="md" />
                  <Avatar name="Md Abdullah" size="lg" />
                </div>
                <div className="sg-row">
                  <span>Display:</span>
                  <StarRating value={4.5} showValue readOnly />
                </div>
                <div className="sg-row">
                  <span>Clickable ({rating}):</span>
                  <StarRating value={rating} onChange={setRating} label="Sample rating" />
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* 3. Buttons */}
        <section aria-labelledby="sg-buttons">
          <h2 id="sg-buttons" className="sg-section-title">
            3. Buttons
          </h2>
          <Card padding="lg">
            <div className="sg-stack">
              <div className="sg-row">
                <Button variant="primary">Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger" onClick={() => setConfirmOpen(true)}>
                  Danger (Confirm)
                </Button>
              </div>
              <div className="sg-row">
                <Button size="sm">Small</Button>
                <Button size="md">Medium</Button>
                <Button size="lg">Large</Button>
                <Button loading={loadingBtn} onClick={handleLoadingToggle}>
                  {loadingBtn ? "Saving..." : "Test Loading"}
                </Button>
                <Button disabled>Disabled</Button>
              </div>
            </div>
          </Card>
        </section>

        {/* 4. Form Inputs */}
        <section aria-labelledby="sg-forms">
          <h2 id="sg-forms" className="sg-section-title">
            4. Form Controls
          </h2>
          <Card padding="lg">
            <div className="sg-grid-2">
              <Input
                label="Full Name"
                required
                placeholder="e.g., Karim Ahmed"
                hint="Shown on your public bookings."
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Input
                label="Phone Number"
                placeholder="01712345678"
                defaultValue="abc"
                error="Phone must contain 7 to 15 digits"
              />
              <Select
                label="Service Category"
                required
                options={SAMPLE_CATEGORIES}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                hint="Choose the closest match."
              />
              <div className="sg-stack">
                <Switch
                  label="Available for bookings"
                  hint="Toggle off to pause incoming customer requests."
                  checked={available}
                  onChange={setAvailable}
                />
              </div>
            </div>
            <div style={{ marginBlockStart: "var(--space-4)" }}>
              <Textarea
                label="Problem Description"
                placeholder="Describe what needs fixing..."
                hint="Include details like room, symptoms, or preferred time."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </Card>
        </section>

        {/* 5. Cards, Tabs & Pagination */}
        <section aria-labelledby="sg-navigation">
          <h2 id="sg-navigation" className="sg-section-title">
            5. Cards, Tabs & Pagination
          </h2>
          <div className="sg-grid-2">
            <Card hoverable padding="lg">
              <div className="sg-row" style={{ justifyContent: "space-between" }}>
                <div className="sg-row">
                  <Avatar name="Rahim Electrician" />
                  <div>
                    <h3>Rahim Uddin</h3>
                    <StarRating value={4.8} showValue readOnly />
                  </div>
                </div>
                <Badge status="Accepted" />
              </div>
              <p style={{ marginBlockStart: "var(--space-3)" }}>
                Ceiling fan repair, switchboard wiring, and inverter installation in Dhanmondi.
              </p>
              <div className="sg-row" style={{ justifyContent: "space-between" }}>
                <strong>Starting from {formatMoney(500)}</strong>
                <Button size="sm" variant="secondary">
                  View Profile
                </Button>
              </div>
            </Card>

            <Card padding="lg">
              <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} label="Demo tabs" />
              <div style={{ marginBlockStart: "var(--space-4)" }}>
                <Pagination page={page} limit={10} total={80} onPageChange={setPage} />
              </div>
            </Card>
          </div>
        </section>

        {/* 6. Alerts, Loading & Empty States */}
        <section aria-labelledby="sg-feedback">
          <h2 id="sg-feedback" className="sg-section-title">
            6. Alerts, Loading & Empty States
          </h2>
          <div className="sg-stack">
            <Alert variant="info" title="AI Assistant Mode">
              Running in mock mode until Gemini API integration is enabled.
            </Alert>
            <Alert variant="success" title="Booking Accepted">
              Your electrician confirmed the appointment for {formatDate("2027-01-12")}.
            </Alert>
            <Alert variant="warning" title="Incomplete Provider Profile">
              Add your location and budget range so customers can find you.
            </Alert>
            <Alert
              variant="error"
              title="Could not load services"
              onRetry={() => toast("Retrying request...")}
            >
              Unable to reach the server. Please try again.
            </Alert>

            <div className="sg-grid-2">
              <Card padding="lg">
                <div className="sg-stack">
                  <div className="sg-row">
                    <Spinner size="sm" />
                    <Spinner size="md" />
                    <Spinner size="lg" />
                    <span>Loading states</span>
                  </div>
                  <div className="sg-row">
                    <Skeleton circle height="2.75rem" />
                    <div style={{ flex: 1 }}>
                      <Skeleton lines={2} />
                    </div>
                  </div>
                </div>
              </Card>

              <EmptyState
                icon={Search}
                title="No providers found"
                description="Try changing your category filter or expanding your budget range."
                action={
                  <Button variant="secondary" onClick={() => toast("Filters cleared")}>
                    <Wrench size={16} aria-hidden="true" />
                    Reset Filters
                  </Button>
                }
              />
            </div>
          </div>
        </section>
      </div>

      {/* Modals */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Sample Booking Modal"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Close
            </Button>
            <Button
              onClick={() => {
                setModalOpen(false);
                toast.success("Modal submitted!");
              }}
            >
              <Sparkles size={16} aria-hidden="true" />
              Save
            </Button>
          </>
        }
      >
        <p>
          Press <strong>Esc</strong>, click the close button, or click outside the dialog to dismiss.
          Keyboard focus stays inside while open.
        </p>
        <Input label="Service Address" placeholder="House 12, Road 5, Dhanmondi" autoFocus />
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          toast.error("Sample destructive action confirmed");
        }}
        title="Reject this booking request?"
        description="The customer will be notified right away. You cannot undo this status change."
        confirmText="Reject Booking"
        variant="danger"
      />
    </main>
  );
}
