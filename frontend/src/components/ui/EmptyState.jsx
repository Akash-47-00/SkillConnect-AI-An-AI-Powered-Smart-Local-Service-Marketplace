import { Inbox } from "lucide-react";

export default function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className = "",
}) {
  return (
    <div className={`ui-empty ${className}`.trim()}>
      <div className="ui-empty__icon" aria-hidden="true">
        <Icon size={24} />
      </div>
      {title && <h3 className="ui-empty__title">{title}</h3>}
      {description && <p className="ui-empty__description">{description}</p>}
      {action}
    </div>
  );
}
