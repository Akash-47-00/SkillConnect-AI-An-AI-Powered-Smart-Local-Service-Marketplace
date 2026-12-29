import { useId } from "react";
import FormField from "./FormField.jsx";

export default function Textarea({
  label,
  hint,
  error,
  id,
  required = false,
  rows = 4,
  className = "",
  ...rest
}) {
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <FormField id={fieldId} label={label} hint={hint} error={error} required={required}>
      {(describedBy) => (
        <textarea
          id={fieldId}
          rows={rows}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`ui-control ui-textarea ${error ? "ui-control--error" : ""} ${className}`.trim()}
          {...rest}
        />
      )}
    </FormField>
  );
}
