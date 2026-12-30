import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Lock, Search, SlidersHorizontal, X } from "lucide-react";
import ProviderCard from "../components/common/ProviderCard.jsx";
import {
  Alert,
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
} from "../components/ui/index.js";
import { useAuth } from "../context/AuthContext.jsx";
import { categoryService } from "../services/categoryService.js";
import { providerService } from "../services/providerService.js";
import "../styles/home.css";
import "../styles/services.css";

const PAGE_LIMIT = 9;
const RATING_OPTIONS = [
  { value: "4", label: "4+" },
  { value: "3", label: "3+" },
  { value: "", label: "Any" },
];

function readFiltersFromParams(searchParams) {
  return {
    keyword: searchParams.get("keyword") || "",
    category_id: searchParams.get("category_id") || "",
    location: searchParams.get("location") || "",
    min_budget: searchParams.get("min_budget") || "",
    max_budget: searchParams.get("max_budget") || "",
    min_rating: searchParams.get("min_rating") || "",
    page: Math.max(parseInt(searchParams.get("page") || "1", 10) || 1, 1),
  };
}

function FilterFields({ values, categories, onChange, onClear }) {
  return (
    <div className="services-filters">
      <div className="services-filters__header">
        <h2 className="services-filters__title">Filters</h2>
        <Button variant="ghost" size="sm" onClick={onClear}>
          Clear all
        </Button>
      </div>

      <Select
        label="Category"
        placeholder="All categories"
        value={values.category_id}
        onChange={(e) => onChange("category_id", e.target.value)}
        options={categories.map((cat) => ({
          value: String(cat.category_id),
          label: cat.category_name,
        }))}
      />

      <Input
        label="Location"
        type="text"
        placeholder="e.g. Dhaka, Khulna"
        value={values.location}
        onChange={(e) => onChange("location", e.target.value)}
      />

      <div className="services-budget-row">
        <Input
          label="Min budget (৳)"
          type="number"
          min="0"
          placeholder="0"
          value={values.min_budget}
          onChange={(e) => onChange("min_budget", e.target.value)}
        />
        <Input
          label="Max budget (৳)"
          type="number"
          min="0"
          placeholder="5000"
          value={values.max_budget}
          onChange={(e) => onChange("max_budget", e.target.value)}
        />
      </div>

      <div>
        <span className="services-rating-label">Minimum rating</span>
        <div className="services-rating-chips" role="group" aria-label="Minimum rating">
          {RATING_OPTIONS.map((opt) => {
            const active = values.min_rating === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                aria-pressed={active}
                className={`services-chip-btn ${active ? "services-chip-btn--active" : ""}`.trim()}
                onClick={() => onChange("min_rating", opt.value)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function ServicesPage() {
  const { user } = useAuth();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => readFiltersFromParams(searchParams), [searchParams]);

  const [keywordInput, setKeywordInput] = useState(filters.keyword);
  const [categories, setCategories] = useState([]);
  const [providers, setProviders] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [unauthorized, setUnauthorized] = useState(false);

  // Mobile bottom sheet state
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState(filters);
  const sheetRef = useRef(null);
  const sheetTitleId = useId();
  const pressedOutsideRef = useRef(false);

  // Keep keyword input in sync with URL (Back/Forward, Clear all)
  useEffect(() => {
    setKeywordInput(filters.keyword);
  }, [filters.keyword]);

  // Update URL search params cleanly
  const updateParams = useCallback(
    (updates, resetPage = true) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(updates).forEach(([key, value]) => {
          const str = value === null || value === undefined ? "" : String(value).trim();
          if (str) next.set(key, str);
          else next.delete(key);
        });
        if (resetPage) next.delete("page");
        return next;
      });
    },
    [setSearchParams]
  );

  // Debounce keyword search box (400ms)
  useEffect(() => {
    if (keywordInput.trim() === filters.keyword) return undefined;
    const timer = setTimeout(() => {
      updateParams({ keyword: keywordInput }, true);
    }, 400);
    return () => clearTimeout(timer);
  }, [keywordInput, filters.keyword, updateParams]);

  // Load categories for the filter select and active chip labels
  useEffect(() => {
    let cancelled = false;
    categoryService
      .list()
      .then((data) => {
        if (!cancelled) {
          setCategories(Array.isArray(data?.categories) ? data.categories : []);
        }
      })
      .catch(() => {
        if (!cancelled) setCategories([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Load providers whenever URL filters change
  const loadProviders = useCallback(async () => {
    setLoading(true);
    setError("");
    setUnauthorized(false);

    try {
      const data = await providerService.list({
        keyword: filters.keyword,
        category_id: filters.category_id,
        location: filters.location,
        min_budget: filters.min_budget,
        max_budget: filters.max_budget,
        min_rating: filters.min_rating,
        page: filters.page,
        limit: PAGE_LIMIT,
      });
      setProviders(Array.isArray(data?.providers) ? data.providers : []);
      setTotal(data?.pagination?.total ?? 0);
    } catch (err) {
      if (err.status === 401 && !user) {
        setUnauthorized(true);
        setProviders([]);
        setTotal(0);
      } else {
        setError(err.message || "Could not load providers.");
      }
    } finally {
      setLoading(false);
    }
  }, [filters, user]);

  useEffect(() => {
    loadProviders();
  }, [loadProviders]);

  // Sync native <dialog> bottom sheet
  useEffect(() => {
    const dialog = sheetRef.current;
    if (!dialog) return;
    if (sheetOpen && !dialog.open) {
      dialog.showModal();
    } else if (!sheetOpen && dialog.open) {
      dialog.close();
    }
  }, [sheetOpen]);

  function openMobileFilters() {
    setDraftFilters(filters);
    setSheetOpen(true);
  }

  function applyMobileFilters() {
    updateParams(
      {
        category_id: draftFilters.category_id,
        location: draftFilters.location,
        min_budget: draftFilters.min_budget,
        max_budget: draftFilters.max_budget,
        min_rating: draftFilters.min_rating,
      },
      true
    );
    setSheetOpen(false);
  }

  function clearAllFilters() {
    setKeywordInput("");
    setSearchParams(new URLSearchParams());
    setDraftFilters({
      keyword: "",
      category_id: "",
      location: "",
      min_budget: "",
      max_budget: "",
      min_rating: "",
      page: 1,
    });
  }

  function handlePageChange(nextPage) {
    updateParams({ page: nextPage > 1 ? String(nextPage) : "" }, false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Active filter chips
  const activeChips = [];
  if (filters.keyword) {
    activeChips.push({ key: "keyword", label: `Search: ${filters.keyword}` });
  }
  if (filters.category_id) {
    const match = categories.find((c) => String(c.category_id) === String(filters.category_id));
    activeChips.push({
      key: "category_id",
      label: `Category: ${match ? match.category_name : `#${filters.category_id}`}`,
    });
  }
  if (filters.location) {
    activeChips.push({ key: "location", label: `Location: ${filters.location}` });
  }
  if (filters.min_budget) {
    activeChips.push({ key: "min_budget", label: `Min: ৳${filters.min_budget}` });
  }
  if (filters.max_budget) {
    activeChips.push({ key: "max_budget", label: `Max: ৳${filters.max_budget}` });
  }
  if (filters.min_rating) {
    activeChips.push({ key: "min_rating", label: `Rating: ${filters.min_rating}+` });
  }

  const isOutside = (e, el) => {
    const r = el.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  return (
    <main className="container services-page">
      <PageHeader
        title="Browse Local Professionals"
        subtitle="Filter by category, location, budget, and rating to find the right match."
      />

      <div className="services-layout">
        {/* Desktop left filter panel */}
        <aside className="services-sidebar" aria-label="Filter providers">
          <Card padding="lg">
            <FilterFields
              values={filters}
              categories={categories}
              onChange={(key, value) => updateParams({ [key]: value }, true)}
              onClear={clearAllFilters}
            />
          </Card>
        </aside>

        {/* Results column */}
        <div className="services-main">
          <div className="services-toolbar">
            <div className="services-search-row">
              <div className="services-search-wrap">
                <Search size={18} className="services-search-icon" aria-hidden="true" />
                <label htmlFor="services-keyword" className="visually-hidden">
                  Search professionals
                </label>
                <input
                  id="services-keyword"
                  type="search"
                  className="ui-control services-search-input"
                  placeholder="Search skills, name, or service..."
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                />
              </div>

              <Button
                variant="secondary"
                className="services-mobile-filter-btn"
                onClick={openMobileFilters}
              >
                <SlidersHorizontal size={16} aria-hidden="true" />
                <span>Filters</span>
              </Button>
            </div>

            {!unauthorized && !loading && !error && (
              <p className="services-count">
                {total} {total === 1 ? "provider" : "providers"} found
              </p>
            )}
          </div>

          {activeChips.length > 0 && (
            <div className="services-active-filters" aria-label="Active filters">
              {activeChips.map((chip) => (
                <span key={chip.key} className="services-filter-chip">
                  <span>{chip.label}</span>
                  <button
                    type="button"
                    className="services-filter-chip__remove"
                    aria-label={`Remove ${chip.label} filter`}
                    onClick={() => {
                      if (chip.key === "keyword") setKeywordInput("");
                      updateParams({ [chip.key]: "" }, true);
                    }}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </span>
              ))}
              <Button variant="ghost" size="sm" onClick={clearAllFilters}>
                Clear all
              </Button>
            </div>
          )}

          {loading && (
            <div className="services-grid" aria-label="Loading providers">
              {Array.from({ length: 6 }, (_, index) => (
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

          {!loading && unauthorized && (
            <EmptyState
              icon={Lock}
              title="Please log in to browse providers"
              description="Create a free account or log in to explore local professionals and compare budgets."
              action={
                <div className="services-auth-actions">
                  <Link
                    to="/login"
                    state={{ from: location }}
                    className="ui-btn ui-btn--primary ui-btn--md"
                  >
                    Log in
                  </Link>
                  <Link to="/register" className="ui-btn ui-btn--secondary ui-btn--md">
                    Join
                  </Link>
                </div>
              }
            />
          )}

          {!loading && !unauthorized && error && (
            <Alert variant="error" title="Could not load providers" onRetry={loadProviders}>
              {error}
            </Alert>
          )}

          {!loading && !unauthorized && !error && providers.length === 0 && (
            <EmptyState
              icon={Search}
              title="No providers match your filters"
              description="Try removing a filter or searching with a different keyword."
              action={
                <Button variant="secondary" onClick={clearAllFilters}>
                  Clear filters
                </Button>
              }
            />
          )}

          {!loading && !unauthorized && !error && providers.length > 0 && (
            <>
              <div className="services-grid">
                {providers.map((provider) => (
                  <ProviderCard key={String(provider.provider_id)} provider={provider} />
                ))}
              </div>

              <div className="services-pagination">
                <Pagination
                  page={filters.page}
                  limit={PAGE_LIMIT}
                  total={total}
                  onPageChange={handlePageChange}
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Mobile bottom sheet filters */}
      <dialog
        ref={sheetRef}
        className="services-sheet"
        aria-labelledby={sheetTitleId}
        onCancel={(e) => {
          e.preventDefault();
          setSheetOpen(false);
        }}
        onPointerDown={(e) => {
          const dialog = sheetRef.current;
          pressedOutsideRef.current = Boolean(dialog && isOutside(e, dialog));
        }}
        onPointerUp={(e) => {
          const dialog = sheetRef.current;
          if (pressedOutsideRef.current && dialog && isOutside(e, dialog)) {
            setSheetOpen(false);
          }
          pressedOutsideRef.current = false;
        }}
      >
        <div className="services-sheet__header">
          <h1 id={sheetTitleId} className="services-sheet__title">
            Filter providers
          </h1>
          <button
            type="button"
            className="ui-dialog__close"
            aria-label="Close filters"
            onClick={() => setSheetOpen(false)}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="services-sheet__body">
          <FilterFields
            values={draftFilters}
            categories={categories}
            onChange={(key, value) => setDraftFilters((prev) => ({ ...prev, [key]: value }))}
            onClear={() =>
              setDraftFilters({
                ...draftFilters,
                category_id: "",
                location: "",
                min_budget: "",
                max_budget: "",
                min_rating: "",
              })
            }
          />
        </div>

        <div className="services-sheet__footer">
          <Button variant="secondary" onClick={() => setSheetOpen(false)}>
            Cancel
          </Button>
          <Button onClick={applyMobileFilters}>Apply</Button>
        </div>
      </dialog>
    </main>
  );
}
