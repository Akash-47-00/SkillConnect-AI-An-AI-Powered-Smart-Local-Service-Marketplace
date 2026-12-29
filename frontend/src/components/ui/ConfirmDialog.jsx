import Button from "./Button.jsx";
import Modal from "./Modal.jsx";

export default function ConfirmDialog({
  isOpen,
  open,
  onClose,
  onConfirm,
  title = "Confirm action",
  description,
  message,
  children,
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "danger",
  loading = false,
}) {
  const visible = Boolean(isOpen ?? open);
  const bodyText = description ?? message;

  return (
    <Modal
      open={visible}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading} autoFocus={variant === "danger"}>
            {cancelText}
          </Button>
          <Button variant={variant} onClick={onConfirm} loading={loading}>
            {confirmText}
          </Button>
        </>
      }
    >
      {bodyText && <p>{bodyText}</p>}
      {children}
    </Modal>
  );
}
