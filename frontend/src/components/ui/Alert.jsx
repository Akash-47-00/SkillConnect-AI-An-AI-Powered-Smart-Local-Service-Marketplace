import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import Button from "./Button.jsx";

const ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertCircle,
  danger: AlertCircle,
};

export default function Alert({
  variant = "info",
  title,
  message,
  children,
  onRetry,
  retryLabel = "Retry",
  onDismiss,
  className = "",
}) {
  const Icon = ICONS[variant] || Info;
  const isUrgent = variant === "error" || variant === "danger" || variant === "warning";

  return (
    <div
      className={`ui-alert ui-alert--${variant} ${className}`.trim()}
      role={isUrgent ? "alert" : "status"}
    >
      <div className="ui-alert__main">
        <Icon size={20} className="ui-alert__icon" aria-hidden="true" />
        <div>
          {title && <p className="ui-alert__title">{title}</p>}
          <div className="ui-alert__body">{children ?? message}</div>
        </div>
      </div>

      {(onRetry || onDismiss) && (
        <div className="ui-alert__actions">
          {onRetry && (
            <Button variant="secondary" size="sm" onClick={onRetry}>
              {retryLabel}
            </Button>
          )}
          {onDismiss && (
            <button
              type="button"
              className="ui-dialog__close"
              aria-label="Dismiss alert"
              onClick={onDismiss}
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
