const VARIANT_ALIASES = {
  pending: "pending",
  accepted: "accepted",
  rejected: "rejected",
  completed: "completed",
  cancelled: "cancelled",
  success: "success",
  warning: "pending",
  danger: "rejected",
  info: "info",
  brand: "brand",
  neutral: "neutral",
};

export default function Badge({ children, status, variant, className = "", ...rest }) {
  const rawKey = String(status ?? variant ?? "neutral").toLowerCase();
  const resolvedVariant = VARIANT_ALIASES[rawKey] || "neutral";

  return (
    <span className={`ui-badge ui-badge--${resolvedVariant} ${className}`.trim()} {...rest}>
      {children ?? status}
    </span>
  );
}
