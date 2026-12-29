import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bot,
  Briefcase,
  CalendarCheck,
  Car,
  CheckCircle2,
  Droplets,
  GraduationCap,
  Paintbrush,
  Search,
  Sparkles,
  UserPlus,
  Wrench,
  Zap,
} from "lucide-react";
import ProviderCard from "../components/common/ProviderCard.jsx";
import { Alert, Card, EmptyState, Skeleton } from "../components/ui/index.js";
import { categoryService } from "../services/categoryService.js";
import { providerService } from "../services/providerService.js";
import "../styles/home.css";

function getCategoryIcon(name) {
  const key = String(name || "").trim().toLowerCase();
  if (key.includes("electric")) return Zap;
  if (key.includes("plumb")) return Droplets;
  if (key.includes("clean")) return Sparkles;
  if (key.includes("paint")) return Paintbrush;
  if (key.includes("appliance") || key.includes("repair")) return Wrench;
  if (key.includes("tutor")) return GraduationCap;
  if (key.includes("car") || key.includes("mechanic")) return Car;
  return Briefcase;
}

const HOW_IT_WORKS_STEPS = [
  {
    number: "1",
    title: "Search or ask the AI",
    text: "Browse by service category or describe your problem in your own words to find the right help.",
    icon: Search,
  },
  {
    number: "2",
    title: "Compare and book",
    text: "Check provider skills, location, ratings, and budget range, then send a booking request in seconds.",
    icon: CalendarCheck,
  },
  {
    number: "3",
    title: "Get it done",
    text: "Once accepted, coordinate directly with your local professional and get the job completed smoothly.",
    icon: CheckCircle2,
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");

  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState("");

  const [providers, setProviders] = useState([]);
  const [providersLoading, setProvidersLoading] = useState(true);
  const [providersError, setProvidersError] = useState("");
  const [hideProvidersSection, setHideProvidersSection] = useState(false);

  const loadCategories = useCallback(async () => {
    setCategoriesLoading(true);
    setCategoriesError("");
    try {
      const data = await categoryService.list();
      setCategories(Array.isArray(data?.categories) ? data.categories : []);
    } catch (error) {
      setCategoriesError(error.message || "Could not load service categories.");
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  const loadProviders = useCallback(async () => {
    setProvidersLoading(true);
    setProvidersError("");
    setHideProvidersSection(false);
    try {
      const data = await providerService.list({ limit: 4 });
      const list = Array.isArray(data?.providers) ? data.providers : [];
      if (list.length === 0) {
        setHideProvidersSection(true);
      }
      setProviders(list);
    } catch (error) {
      if (error.status === 401) {
        // Hide quietly for logged-out visitors when GET /providers requires login
        setHideProvidersSection(true);
        setProviders([]);
      } else {
        setProvidersError(error.message || "Could not load top rated professionals.");
      }
    } finally {
      setProvidersLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
    loadProviders();
  }, [loadCategories, loadProviders]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    const trimmedKeyword = keyword.trim();
    if (trimmedKeyword) params.set("keyword", trimmedKeyword);
    if (selectedCategoryId) params.set("category_id", selectedCategoryId);
    const query = params.toString();
    navigate(query ? `/services?${query}` : "/services");
  }

  const popularChips = categories.slice(0, 5);

  return (
    <div className="home-page">
      {/* 1. Hero Section */}
      <section className="home-hero" aria-labelledby="home-hero-title">
        <div className="container home-hero__inner">
          <p className="home-hero__eyebrow">
            <Sparkles size={16} aria-hidden="true" />
            <span>Trusted local experts across Bangladesh</span>
          </p>
          <h1 id="home-hero-title" className="home-hero__title">
            Find the right local professional, fast
          </h1>
          <p className="home-hero__subtitle">
            Connect with verified electricians, plumbers, tutors, cleaners, and mechanics near you.
            Compare budgets and book with confidence.
          </p>

          <search>
            <form className="home-search" onSubmit={handleSearchSubmit}>
              <div className="home-search__input-wrap">
                <Search size={20} className="home-search__icon" aria-hidden="true" />
                <label htmlFor="home-search-keyword" className="visually-hidden">
                  Search services or skills
                </label>
                <input
                  id="home-search-keyword"
                  type="search"
                  className="home-search__input"
                  placeholder="Try fan repair, plumbing, math tutor..."
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>

              <span className="home-search__divider" aria-hidden="true" />

              <div className="home-search__select-wrap">
                <label htmlFor="home-search-category" className="visually-hidden">
                  Category
                </label>
                <select
                  id="home-search-category"
                  className="home-search__select"
                  value={selectedCategoryId}
                  onChange={(e) => setSelectedCategoryId(e.target.value)}
                >
                  <option value="">All categories</option>
                  {categories.map((cat) => (
                    <option key={cat.category_id} value={cat.category_id}>
                      {cat.category_name}
                    </option>
                  ))}
                </select>
              </div>

              <button type="submit" className="ui-btn ui-btn--primary ui-btn--lg home-search__submit">
                Search
              </button>
            </form>
          </search>

          {popularChips.length > 0 && (
            <div className="home-chips" aria-label="Popular categories">
              <span className="home-chips__label">Popular:</span>
              {popularChips.map((cat) => (
                <Link
                  key={cat.category_id}
                  to={`/services?category_id=${encodeURIComponent(String(cat.category_id))}`}
                  className="home-chip"
                >
                  {cat.category_name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 2. Popular Services */}
      <section className="home-section" aria-labelledby="home-categories-title">
        <div className="container">
          <div className="home-section__head">
            <div>
              <h2 id="home-categories-title" className="home-section__title">
                Popular services
              </h2>
              <p className="home-section__subtitle">
                Pick a category to browse local professionals.
              </p>
            </div>
            <Link to="/services" className="ui-btn ui-btn--ghost ui-btn--sm">
              <span>Browse all</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          {categoriesLoading && (
            <div className="home-categories-grid" aria-label="Loading categories">
              {Array.from({ length: 4 }, (_, index) => (
                <Card key={index}>
                  <Skeleton circle height="2.75rem" />
                  <div style={{ marginBlockStart: "var(--space-3)" }}>
                    <Skeleton lines={2} />
                  </div>
                </Card>
              ))}
            </div>
          )}

          {!categoriesLoading && categoriesError && (
            <Alert
              variant="error"
              title="Could not load categories"
              onRetry={loadCategories}
            >
              {categoriesError}
            </Alert>
          )}

          {!categoriesLoading && !categoriesError && categories.length === 0 && (
            <EmptyState
              icon={Briefcase}
              title="No service categories yet"
              description="Categories will appear here once they are added to the marketplace."
            />
          )}

          {!categoriesLoading && !categoriesError && categories.length > 0 && (
            <div className="home-categories-grid">
              {categories.map((cat) => {
                const Icon = getCategoryIcon(cat.category_name);
                return (
                  <Link
                    key={cat.category_id}
                    to={`/services?category_id=${encodeURIComponent(String(cat.category_id))}`}
                    className="home-category-card"
                  >
                    <span className="home-category-card__icon" aria-hidden="true">
                      <Icon size={22} />
                    </span>
                    <h3 className="home-category-card__title">{cat.category_name}</h3>
                    {cat.description && (
                      <p className="home-category-card__desc">{cat.description}</p>
                    )}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 3. How It Works */}
      <section className="home-section home-section--surface" aria-labelledby="home-how-title">
        <div className="container">
          <div className="home-section__head">
            <div>
              <h2 id="home-how-title" className="home-section__title">
                How it works
              </h2>
              <p className="home-section__subtitle">
                Three simple steps to get trusted local help.
              </p>
            </div>
          </div>

          <div className="home-steps-grid">
            {HOW_IT_WORKS_STEPS.map((step) => {
              const StepIcon = step.icon;
              return (
                <Card key={step.number} padding="lg" className="home-step">
                  <div className="home-step__number" aria-hidden="true">
                    {step.number}
                  </div>
                  <h3 className="home-step__title">
                    {step.title}
                  </h3>
                  <p className="home-step__text">{step.text}</p>
                  <StepIcon size={20} style={{ color: "var(--color-primary)" }} aria-hidden="true" />
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Top Rated Professionals (hidden quietly on 401 or when empty) */}
      {!hideProvidersSection && (
        <section className="home-section" aria-labelledby="home-providers-title">
          <div className="container">
            <div className="home-section__head">
              <div>
                <h2 id="home-providers-title" className="home-section__title">
                  Top rated professionals
                </h2>
                <p className="home-section__subtitle">
                  Skilled providers ready to help with your next task.
                </p>
              </div>
              <Link to="/services" className="ui-btn ui-btn--ghost ui-btn--sm">
                <span>See all providers</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>

            {providersLoading && (
              <div className="home-providers-grid" aria-label="Loading top rated professionals">
                {Array.from({ length: 4 }, (_, index) => (
                  <Card key={index}>
                    <div className="provider-card__header">
                      <Skeleton circle height="2.75rem" />
                      <div style={{ flex: 1 }}>
                        <Skeleton lines={2} />
                      </div>
                    </div>
                    <div style={{ marginBlockStart: "var(--space-3)" }}>
                      <Skeleton lines={2} />
                    </div>
                  </Card>
                ))}
              </div>
            )}

            {!providersLoading && providersError && (
              <Alert
                variant="error"
                title="Could not load professionals"
                onRetry={loadProviders}
              >
                {providersError}
              </Alert>
            )}

            {!providersLoading && !providersError && providers.length > 0 && (
              <div className="home-providers-grid">
                {providers.map((provider) => (
                  <ProviderCard key={provider.provider_id} provider={provider} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 5. CTA Banners */}
      <section className="home-section home-section--surface" aria-label="Get started">
        <div className="container home-banners">
          <div className="home-banner home-banner--ai">
            <div>
              <span className="home-banner__icon" aria-hidden="true">
                <Bot size={24} />
              </span>
              <h2 className="home-banner__title" style={{ marginBlockStart: "var(--space-3)" }}>
                Try the AI Assistant
              </h2>
              <p className="home-banner__text">
                Not sure which service you need? Describe your problem in plain words and let our
                assistant suggest the right category and professionals.
              </p>
            </div>
            <Link to="/assistant" className="ui-btn ui-btn--primary ui-btn--md">
              <span>Ask the AI Assistant</span>
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>

          <div className="home-banner home-banner--provider">
            <div>
              <span className="home-banner__icon" aria-hidden="true">
                <UserPlus size={24} />
              </span>
              <h2 className="home-banner__title" style={{ marginBlockStart: "var(--space-3)" }}>
                Become a provider
              </h2>
              <p className="home-banner__text">
                Offer your skills to customers nearby, manage your schedule, and grow your local
                service business on SkillConnect AI.
              </p>
            </div>
            <Link to="/register" className="ui-btn ui-btn--secondary ui-btn--md">
              <span>Join as a Provider</span>
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
