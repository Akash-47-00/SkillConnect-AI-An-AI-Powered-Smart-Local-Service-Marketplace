export default function Card({
  children,
  variant = "default",
  padding = "md",
  hoverable = false,
  as: Component = "div",
  className = "",
  ...rest
}) {
  const classes = [
    "ui-card",
    variant === "surface" ? "ui-card--surface" : "",
    padding === "lg" ? "ui-card--padded-lg" : "",
    hoverable ? "ui-card--interactive" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Component className={classes} {...rest}>
      {children}
    </Component>
  );
}
