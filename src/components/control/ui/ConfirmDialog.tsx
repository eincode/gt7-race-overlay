import { useEffect, useRef, type ReactNode } from "react";
import { Button } from "./Button";
import { Modal } from "./Overlay";

/**
 * Small confirmation modal: title, one sentence of consequence, Cancel +
 * confirm. `tone="destructive"` uses the solid red `confirm` button;
 * `tone="primary"` uses `primary`. Focus lands on Cancel; Escape, backdrop
 * and ✕ cancel (ignored while `busy`). An `error` is shown inline and the
 * dialog stays open so the action can be retried. `children` renders under
 * the message (e.g. a field the action needs); `confirmDisabled` holds the
 * confirm button until that input is valid.
 */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  busyLabel,
  tone = "primary",
  busy = false,
  error,
  confirmDisabled = false,
  children,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  /** Confirm button text while `busy`; defaults to "Deleting…" / "Switching…" by tone. */
  busyLabel?: string;
  tone?: "destructive" | "primary";
  busy?: boolean;
  error?: string | null;
  confirmDisabled?: boolean;
  children?: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  // Runs after the Modal has focused its panel, so Cancel wins.
  useEffect(() => {
    if (open) cancelRef.current?.focus();
  }, [open]);

  const cancel = () => {
    if (!busy) onCancel();
  };

  return (
    <Modal
      open={open}
      onClose={cancel}
      size="sm"
      title={title}
      footer={
        <>
          <Button ref={cancelRef} variant="ghost" onClick={cancel} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant={tone === "destructive" ? "confirm" : "primary"}
            onClick={onConfirm}
            disabled={busy || confirmDisabled}
            aria-busy={busy || undefined}
          >
            {busy ? (busyLabel ?? (tone === "destructive" ? "Deleting…" : "Switching…")) : confirmLabel}
          </Button>
        </>
      }
    >
      <p className="font-body text-body-md text-on-surface-muted">{message}</p>
      {children}
      {error && (
        <p role="alert" className="font-body text-body-sm text-destructive">
          {error}
        </p>
      )}
    </Modal>
  );
}
