import { useId } from "react";

export default function Switch({
  label,
  hint,
  checked = false,
  onChange,
  disabled = false,
  id,
  className = "",
  ...rest
}) {
  const generatedId = useId();
  const switchId = id || generatedId;
  const hintId = hint ? `${switchId}-hint` : undefined;

  return (
    <div className={`ui-switch ${className}`.trim()}>
      <div className="ui-switch__text">
        {label && (
          <label className="ui-switch__label" htmlFor={switchId}>
            {label}
          </label>
        )}
        {hint && (
          <p id={hintId} className="ui-field__hint">
            {hint}
          </p>
        )}
      </div>
      <input
        id={switchId}
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        aria-describedby={hintId}
        className="ui-switch__control"
        onChange={(e) => onChange?.(e.target.checked, e)}
        {...rest}
      />
    </div>
  );
}
