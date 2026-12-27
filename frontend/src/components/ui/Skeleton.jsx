export default function Skeleton({
  width,
  height = "1rem",
  circle = false,
  lines = 1,
  className = "",
  style = {},
}) {
  if (lines > 1) {
    return (
      <div className={`ui-skeleton-group ${className}`.trim()} aria-hidden="true">
        {Array.from({ length: lines }, (_, index) => (
          <span
            key={index}
            className="ui-skeleton"
            style={{
              inlineSize: index === lines - 1 ? "70%" : width || "100%",
              blockSize: height,
              ...style,
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`ui-skeleton ${circle ? "ui-skeleton--circle" : ""} ${className}`.trim()}
      style={{
        inlineSize: width || (circle ? height : "100%"),
        blockSize: height,
        ...style,
      }}
    />
  );
}
