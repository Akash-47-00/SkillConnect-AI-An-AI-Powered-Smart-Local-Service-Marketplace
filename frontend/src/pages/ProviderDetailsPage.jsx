import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Clock, MapPin, MessageSquare, UserX, Wrench } from "lucide-react";
import BookingModal from "../components/common/BookingModal.jsx";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Skeleton,
  StarRating,
} from "../components/ui/index.js";
import { useAuth } from "../context/AuthContext.jsx";
import { providerService } from "../services/providerService.js";
import { formatMoney } from "../utils/format.js";
import "../styles/services.css";

function formatBudgetRange(minBudget, maxBudget) {
  const hasMin = minBudget !== null && minBudget !== undefined && minBudget !== "";
  const hasMax = maxBudget !== null && maxBudget !== undefined && maxBudget !== "";

  if (hasMin && hasMax) return `${formatMoney(minBudget)} - ${formatMoney(maxBudget)}`;
  if (hasMin) return `From ${formatMoney(minBudget)}`;
  if (hasMax) return `Up to ${formatMoney(maxBudget)}`;
  return "Budget not set";
}

function parseSkills(skills) {
  if (Array.isArray(skills)) return skills.map((s) => String(s).trim()).filter(Boolean);
  if (typeof skills !== "string") return [];
  return skills
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function ProviderDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [provider, setProvider] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [selectedService, setSelectedService] = useState(null);

  const loadProvider = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    setError("");
    try {
      const data = await providerService.get(id);
      setProvider(data?.provider ?? null);
      setServices(Array.isArray(data?.services) ? data.services : []);
      if (!data?.provider) setNotFound(true);
    } catch (err) {
      if (err.status === 404 || err.status === 400) {
        setNotFound(true);
      } else {
        setError(err.message || "Could not load provider profile.");
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProvider();
  }, [loadProvider]);

  const isNonCustomer = Boolean(user && user.role !== "Customer");

  function handleBookClick(service) {
    if (!user) {
      navigate("/login", { state: { from: location } });
      return;
    }
    if (isNonCustomer) return;
    setSelectedService(service);
  }

  if (loading) {
    return (
      <main className="container provider-page" aria-label="Loading provider profile">
        <div className="provider-layout">
          <div className="provider-main">
            <Card padding="lg">
              <div className="provider-hero">
                <Skeleton circle height="5rem" />
                <div style={{ flex: 1 }}>
                  <Skeleton lines={3} />
                </div>
              </div>
            </Card>
            <Card padding="lg">
              <Skeleton lines={3} />
            </Card>
          </div>
          <Card padding="lg">
            <Skeleton lines={4} />
          </Card>
        </div>
      </main>
    );
  }

  if (notFound) {
    return (
      <main className="container provider-page">
        <EmptyState
          icon={UserX}
          title="Provider not found"
          description="This provider profile does not exist or may have been removed."
          action={
            <Link to="/services" className="ui-btn ui-btn--primary ui-btn--md">
              Browse providers
            </Link>
          }
        />
      </main>
    );
  }

  if (error) {
    return (
      <main className="container provider-page">
        <Alert variant="error" title="Could not load provider" onRetry={loadProvider}>
          {error}
        </Alert>
      </main>
    );
  }

  const rating = Number(provider.avg_rating) || 0;
  const skills = parseSkills(provider.skills);
  const categories = Array.isArray(provider.categories) ? provider.categories : [];
  const budgetText = formatBudgetRange(provider.min_budget, provider.max_budget);
  const availabilityText = provider.availability || "Availability not specified";

  return (
    <main className="container provider-page">
      <Link to="/services" className="provider-back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        <span>Back to providers</span>
      </Link>

      <div className="provider-layout">
        <div className="provider-main">
          {/* Header Card */}
          <Card padding="lg">
            <div className="provider-hero">
              <Avatar name={provider.full_name} size="lg" className="provider-hero__avatar" />
              <div className="provider-hero__info">
                <h1 className="provider-hero__name">{provider.full_name}</h1>
                <div className="provider-hero__meta">
                  <span className="provider-hero__meta-item">
                    <MapPin size={16} aria-hidden="true" />
                    <span>{provider.location || "Location not set"}</span>
                  </span>
                  <span className="provider-hero__meta-item">
                    <Clock size={16} aria-hidden="true" />
                    <span>{availabilityText}</span>
                  </span>
                </div>
                <div className="provider-hero__meta">
                  {rating > 0 ? (
                    <StarRating value={rating} showValue readOnly size={18} />
                  ) : (
                    <Badge variant="brand">New</Badge>
                  )}
                  {categories.map((cat) => (
                    <Badge key={cat} variant="neutral">
                      {cat}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* About & Skills */}
          <Card padding="lg" as="section" aria-labelledby="provider-about-title">
            <h2 id="provider-about-title">About</h2>
            <p>{provider.bio || "This provider has not added a bio yet."}</p>
            {skills.length > 0 && (
              <div className="provider-skills" aria-label="Skills">
                {skills.map((skill) => (
                  <Badge key={skill} variant="brand">
                    {skill}
                  </Badge>
                ))}
              </div>
            )}
          </Card>

          {/* Services List */}
          <section aria-labelledby="provider-services-title">
            <h2 id="provider-services-title">Services</h2>
            {services.length === 0 ? (
              <EmptyState
                icon={Wrench}
                title="No services listed yet"
                description="This provider has not published any service listings yet."
              />
            ) : (
              <div className="provider-services-list">
                {services.map((service) => (
                  <Card key={String(service.service_id)} padding="lg" className="provider-service-card">
                    <div className="provider-service-card__top">
                      <h3 className="provider-service-card__title">{service.title}</h3>
                      {service.category_name && <Badge variant="neutral">{service.category_name}</Badge>}
                    </div>
                    {service.description && (
                      <p className="provider-service-card__desc">{service.description}</p>
                    )}
                    <div className="provider-service-card__footer">
                      <span className="provider-service-card__price">
                        {service.price == null ? "Price on request" : formatMoney(service.price)}
                      </span>
                      <div className="provider-book-wrap">
                        <Button
                          onClick={() => handleBookClick(service)}
                          disabled={isNonCustomer}
                        >
                          Book now
                        </Button>
                        {isNonCustomer && (
                          <p className="provider-book-hint">Only customers can book</p>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>

          {/* Reviews Placeholder Note */}
          <Card padding="lg" as="section" aria-labelledby="provider-reviews-title">
            <h2 id="provider-reviews-title">Reviews</h2>
            <EmptyState
              icon={MessageSquare}
              title="No reviews yet"
              description="Customer reviews for this provider will appear here once reviews are available."
            />
          </Card>
        </div>

        {/* Sticky Side Summary Card */}
        <Card padding="lg" as="aside" className="provider-side-card" aria-label="Booking summary">
          <div className="provider-side-card__row">
            <span className="provider-side-card__label">Budget range</span>
            <p className="provider-side-card__value">{budgetText}</p>
          </div>
          <div className="provider-side-card__row">
            <span className="provider-side-card__label">Availability</span>
            <p>{availabilityText}</p>
          </div>
          <Button
            fullWidth
            size="lg"
            disabled={isNonCustomer || services.length === 0}
            onClick={() => handleBookClick(services[0])}
          >
            Book now
          </Button>
          {isNonCustomer && (
            <p className="provider-book-hint">Only customers can book</p>
          )}
        </Card>
      </div>

      <BookingModal
        open={Boolean(selectedService)}
        service={selectedService}
        provider={provider}
        onClose={() => setSelectedService(null)}
      />
    </main>
  );
}
