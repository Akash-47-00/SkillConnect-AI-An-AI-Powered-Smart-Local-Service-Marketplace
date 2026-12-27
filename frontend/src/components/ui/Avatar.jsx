import { initials } from "../../utils/format.js";

function getToneIndex(name) {
  const text = String(name || "");
  let sum = 0;
  for (let i = 0; i < text.length; i += 1) {
    sum += text.charCodeAt(i);
  }
  return sum % 4;
}

export default function Avatar({ name = "", size = "md", className = "", ...rest }) {
  const tone = getToneIndex(name);

  return (
    <span
      role="img"
      aria-label={name ? `${name} avatar` : "User avatar"}
      className={`ui-avatar ui-avatar--${size} ui-avatar--tone-${tone} ${className}`.trim()}
      {...rest}
    >
      {initials(name)}
    </span>
  );
}
