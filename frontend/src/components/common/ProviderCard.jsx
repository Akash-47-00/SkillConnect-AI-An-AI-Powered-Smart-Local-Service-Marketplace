import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";
import { Avatar, Badge, Card, StarRating } from "../ui/index.js";
import { formatMoney } from "../../utils/format.js";

function formatBudgetRange(minBudget, maxBudget) {
  const hasMin = minBudget !== null && minBudget !== undefined && minBudget !== "";
  const hasMax = maxBudget !== null && maxBudget !== undefined && maxBudget !== "";

  if (hasMin && hasMax) return `${formatMoney(minBudget)} - ${formatMoney(maxBudget)}`;
  if (hasMin) return `From ${formatMoney(minBudget)}`;
  if (hasMax) return `Up to ${formatMoney(maxBudget)}`;
  return "Budget not set";
}

export default function ProviderCard({ provider }) {
  const rating = Number(provider?.avg_rating) || 0;
  const categories = Array.isArray(provider?.categories) ? provider.categories.slice(0, 2) : [];
  const providerPath = `/providers/${encodeURIComponent(String(provider.provider_id))}`;

  return (
    <Card as="article" hoverable className="provider-card">
      <div className="provider-card__header">
        <Avatar name={provider.full_name} size="md" />
        <div className="provider-card__identity">
          <h3 className="provider-card__name">
            <Link to={providerPath} className="provider-card__title-link">
              {provider.full_name}
            </Link>
          </h3>
          <p className="provider-card__location">
            <MapPin size={15} aria-hidden="true" />
            <span>{provider.location || "Location not set"}</span>
          </p>
        </div>
      </div>

      <div className="provider-card__rating">
        {rating > 0 ? (
          <StarRating value={rating} showValue readOnly size={16} />
        ) : (
          <Badge variant="brand">New</Badge>
        )}
      </div>

      {categories.length > 0 && (
        <div className="provider-card__categories">
          {categories.map((category) => (
            <Badge key={category} variant="neutral">
              {category}
            </Badge>
          ))}
        </div>
      )}

      <div className="provider-card__footer">
        <span className="provider-card__budget">
          {formatBudgetRange(provider.min_budget, provider.max_budget)}
        </span>
        <Link to={providerPath} className="ui-btn ui-btn--secondary ui-btn--sm">
          View profile
        </Link>
      </div>
    </Card>
  );
}
