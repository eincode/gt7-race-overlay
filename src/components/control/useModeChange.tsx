import { useState } from "react";
import { api } from "../../lib/api";
import type { SessionMode } from "../../types";
import { DurationFields, draftFromMs, draftMinutes, type DurationDraft } from "./EnduranceDuration";
import { ConfirmDialog } from "./ui";

/** Fired once the server accepts a mode/duration change; duration is null outside endurance. */
export type ModeChangedHandler = (mode: SessionMode, enduranceDurationMs: number | null) => void;

/** `switch` = change mode; `duration` = edit the endurance duration in place (no reset). */
type Pending = { kind: "switch"; mode: SessionMode } | { kind: "duration" };

/**
 * Confirmed session-mode switching, shared by the Session mode card and the
 * top bar. `request(next)` opens a confirmation dialog; only Confirm calls
 * `api.setMode`, and `onModeChanged` fires once the server accepts it (no
 * optimistic flip). Switching into endurance also asks for the duration;
 * `editDuration()` opens the same dialog to change it while in endurance.
 * Render `dialog` somewhere in the caller's tree.
 */
export function useModeChange(
  mode: SessionMode,
  onModeChanged: ModeChangedHandler,
  enduranceDurationMs?: number | null,
) {
  const [pending, setPending] = useState<Pending | null>(null);
  const [draft, setDraft] = useState<DurationDraft>(() => draftFromMs(enduranceDurationMs));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = (next: Pending) => {
    setError(null);
    setDraft(draftFromMs(enduranceDurationMs));
    setPending(next);
  };

  const request = (next: SessionMode) => {
    if (next === mode || busy) return;
    open({ kind: "switch", mode: next });
  };

  const editDuration = () => {
    if (mode !== "endurance" || busy) return;
    open({ kind: "duration" });
  };

  const target: SessionMode | null = pending ? (pending.kind === "switch" ? pending.mode : "endurance") : null;
  const asksDuration = target === "endurance";
  const minutes = asksDuration ? draftMinutes(draft) : null;

  const confirm = async () => {
    if (!target || busy || (asksDuration && minutes === null)) return;
    setBusy(true);
    setError(null);
    try {
      const r = await api.setMode(target, minutes ?? undefined);
      const durationMs =
        target === "endurance" ? (r.enduranceDurationMs ?? (minutes ?? 0) * 60_000) : null;
      onModeChanged(target, durationMs);
      setPending(null);
    } catch (e) {
      const what = pending?.kind === "duration" ? "duration" : "mode";
      setError(`Couldn't change ${what}: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const name = target ?? "";
  const editing = pending?.kind === "duration";
  const dialog = (
    <ConfirmDialog
      open={pending !== null}
      tone="primary"
      title={editing ? "Change endurance duration?" : `Switch to ${name}?`}
      message={
        editing
          ? "The race clock uses the new duration for everyone watching."
          : asksDuration
            ? "Overlays and timing switch to endurance mode for everyone watching. The clock starts when the first driver crosses the line."
            : `Overlays and timing switch to ${name} mode for everyone watching.`
      }
      confirmLabel={editing ? "Save duration" : `Switch to ${name}`}
      busyLabel={editing ? "Saving…" : "Switching…"}
      busy={busy}
      error={error}
      confirmDisabled={asksDuration && minutes === null}
      onConfirm={() => void confirm()}
      onCancel={() => {
        setPending(null);
        setError(null);
      }}
    >
      {asksDuration && <DurationFields draft={draft} onChange={setDraft} disabled={busy} />}
    </ConfirmDialog>
  );

  return { request, editDuration, busy, dialog };
}
