import { Star } from "lucide-react";

export default function StarRating({
  value = 0,
  max = 5,
  onChange,
  readOnly = false,
  size = 18,
  showValue = false,
  label = "Rating",
  className = "",
}) {
  const numericValue = Math.max(0, Math.min(max, Number(value) || 0));
  const isInteractive = typeof onChange === "function" && !readOnly;
  const stars = Array.from({ length: max }, (_, idx) => idx + 1);

  if (isInteractive) {
    return (
      <div className={`ui-stars ${className}`.trim()} role="radiogroup" aria-label={label}>
        {stars.map((star) => {
          const filled = star <= numericValue;
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={Math.round(numericValue) === star}
              aria-label={`${star} out of ${max} stars`}
              className="ui-stars__star-btn"
              onClick={() => onChange(star)}
            >
              <Star
                size={size}
                aria-hidden="true"
                className={filled ? "ui-stars__icon--filled" : "ui-stars__icon--empty"}
              />
            </button>
          );
        })}
        {showValue && <span className="ui-stars__value">{numericValue.toFixed(1)}</span>}
      </div>
    );
  }

  return (
    <span
      className={`ui-stars ${className}`.trim()}
      role="img"
      aria-label={`${numericValue.toFixed(1)} out of ${max} stars`}
    >
      {stars.map((star) => {
        const filled = star <= Math.round(numericValue);
        return (
          <Star
            key={star}
            size={size}
            aria-hidden="true"
            className={filled ? "ui-stars__icon--filled" : "ui-stars__icon--empty"}
          />
        );
      })}
      {showValue && <span className="ui-stars__value">{numericValue.toFixed(1)}</span>}
    </span>
  );
}
