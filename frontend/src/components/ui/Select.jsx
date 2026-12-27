import { useId } from "react";
import FormField from "./FormField.jsx";

export default function Select({
  label,
  hint,
  error,
  id,
  required = false,
  options = [],
  placeholder,
  className = "",
  children,
  ...rest
}) {
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <FormField id={fieldId} label={label} hint={hint} error={error} required={required}>
      {(describedBy) => (
        <select
          id={fieldId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`ui-control ${error ? "ui-control--error" : ""} ${className}`.trim()}
          {...rest}
        >
          {placeholder && (
            <option value="" disabled={required}>
              {placeholder}
            </option>
          )}
          {options.map((opt) => {
            const option = typeof opt === "object" ? opt : { value: opt, label: String(opt) };
            return (
              <option key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </option>
            );
          })}
          {children}
        </select>
      )}
    </FormField>
  );
}
