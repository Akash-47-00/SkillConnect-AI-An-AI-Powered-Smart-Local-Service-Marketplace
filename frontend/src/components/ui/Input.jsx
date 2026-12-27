import { useId } from "react";
import FormField from "./FormField.jsx";

export default function Input({
  label,
  hint,
  error,
  id,
  required = false,
  className = "",
  ...rest
}) {
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <FormField id={fieldId} label={label} hint={hint} error={error} required={required}>
      {(describedBy) => (
        <input
          id={fieldId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`ui-control ${error ? "ui-control--error" : ""} ${className}`.trim()}
          {...rest}
        />
      )}
    </FormField>
  );
}
