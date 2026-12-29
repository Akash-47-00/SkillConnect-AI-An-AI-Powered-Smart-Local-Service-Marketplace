export default function Spinner({ size = "md", label = "Loading", decorative = false, className = "" }) {
  const sizeClass = `ui-spinner--${size}`;

  if (decorative) {
    return <span className={`ui-spinner ${sizeClass} ${className}`.trim()} aria-hidden="true" />;
  }

  return (
    <span className={`ui-spinner ${sizeClass} ${className}`.trim()} role="status" aria-label={label}>
      <span className="visually-hidden">{label}</span>
    </span>
  );
}
