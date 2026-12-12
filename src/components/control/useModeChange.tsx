import { useState } from "react";
import { api } from "../../lib/api";
import type { SessionMode } from "../../types";
import { ConfirmDialog } from "./ui";

/**
 * Confirmed session-mode switching, shared by the Session mode card and the
 * top bar. `request(next)` opens a confirmation dialog; only Confirm calls
 * `api.setMode`, and `onModeChanged` fires once the server accepts it (no
 * optimistic flip). Render `dialog` somewhere in the caller's tree.
 */
export function useModeChange(mode: SessionMode, onModeChanged: (mode: SessionMode) => void) {
  const [pending, setPending] = useState<SessionMode | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const request = (next: SessionMode) => {
    if (next === mode || busy) return;
    setError(null);
    setPending(next);
  };

  const confirm = async () => {
    if (!pending || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.setMode(pending);
      onModeChanged(pending);
      setPending(null);
    } catch (e) {
      setError(`Couldn't change mode: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const name = pending ?? "";
  const dialog = (
    <ConfirmDialog
      open={pending !== null}
      tone="primary"
      title={`Switch to ${name}?`}
      message={`Overlays and timing switch to ${name} mode for everyone watching.`}
      confirmLabel={`Switch to ${name}`}
      busyLabel="Switching…"
      busy={busy}
      error={error}
      onConfirm={() => void confirm()}
      onCancel={() => {
        setPending(null);
        setError(null);
      }}
    />
  );

  return { request, busy, dialog };
}
