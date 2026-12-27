import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

function isClickOutside(event, element) {
  const rect = element.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

export default function Modal({
  isOpen,
  open,
  onClose,
  title,
  size = "md",
  footer,
  children,
  className = "",
}) {
  const dialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);
  const titleId = useId();
  const visible = Boolean(isOpen ?? open);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (visible && !dialog.open) {
      dialog.showModal();
    } else if (!visible && dialog.open) {
      dialog.close();
    }
  }, [visible]);

  const sizeClass = size === "sm" ? "ui-dialog--sm" : size === "lg" ? "ui-dialog--lg" : "";

  return (
    <dialog
      ref={dialogRef}
      className={`ui-dialog ${sizeClass} ${className}`.trim()}
      aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : "Dialog"}
      onCancel={(e) => {
        // Keep React open state in sync when user presses Esc
        e.preventDefault();
        onClose?.();
      }}
      onPointerDown={(e) => {
        const dialog = dialogRef.current;
        pressedOutsideRef.current = Boolean(dialog && isClickOutside(e, dialog));
      }}
      onPointerUp={(e) => {
        const dialog = dialogRef.current;
        if (pressedOutsideRef.current && dialog && isClickOutside(e, dialog)) {
          onClose?.();
        }
        pressedOutsideRef.current = false;
      }}
    >
      <div className="ui-dialog__header">
        {title && (
          <h1 id={titleId} className="ui-dialog__title">
            {title}
          </h1>
        )}
        <button
          type="button"
          className="ui-dialog__close"
          aria-label="Close modal"
          onClick={() => onClose?.()}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="ui-dialog__body">{children}</div>

      {footer && <div className="ui-dialog__footer">{footer}</div>}
    </dialog>
  );
}
