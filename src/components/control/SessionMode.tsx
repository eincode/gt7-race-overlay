import { Fragment, useState } from "react";
import { api } from "../../lib/api";
import { fmtDuration, fmtTimestamp } from "../../lib/utils";
import type { EnduranceState, Session, SessionMode as SessionModeType } from "../../types";
import { Button, ConfirmDialog, GlassCard, MetaItem, SegmentedControl, VerticalDivider, type SegmentOption } from "./ui";
import { useModeChange, type ModeChangedHandler } from "./useModeChange";

const MODES: SegmentOption<SessionModeType>[] = [
  { value: "race", label: "Race" },
  { value: "endurance", label: "Endurance" },
  { value: "qualifying", label: "Qualifying" },
  { value: "practice", label: "Practice" },
];

/**
 * Session mode card: Race / Endurance / Qualifying / Practice switch
 * (confirmed). In endurance it also shows the duration, the live remaining
 * time (from the WS `raceState.endurance`) and an "Edit duration" action.
 */
export function SessionMode({
  session,
  endurance,
  onModeChanged,
}: {
  session: Session;
  /** Live endurance timer, null when unknown or outside endurance. */
  endurance: EnduranceState | null;
  onModeChanged: ModeChangedHandler;
}) {
  const { request, editDuration, busy, dialog } = useModeChange(
    session.mode,
    onModeChanged,
    session.enduranceDurationMs,
  );
  const durationMs = endurance?.durationMs ?? session.enduranceDurationMs ?? null;

  return (
    <GlassCard>
      <h2 className="font-headline text-headline-md text-on-surface">Session mode</h2>
      {/* Stays on the server's mode until a switch is confirmed and succeeds. */}
      <SegmentedControl
        label="Session mode"
        options={MODES}
        value={session.mode}
        onChange={request}
        disabled={busy}
      />
      {session.mode === "endurance" && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-4">
          <div className="flex items-center gap-8">
            <MetaItem label="Duration" value={durationMs !== null ? fmtDuration(durationMs) : "—"} />
            <VerticalDivider tall />
            <MetaItem
              label="Remaining"
              value={!endurance ? "—" : endurance.started ? fmtDuration(endurance.remainingMs) : "Not started"}
            />
          </div>
          <Button variant="ghost" size="sm" onClick={editDuration} disabled={busy}>
            Edit duration
          </Button>
        </div>
      )}
      {dialog}
    </GlassCard>
  );
}

/** Full-width session metadata row with the isolated "Delete session" action. */
export function SessionInfo({
  session,
  onDelete,
  className,
}: {
  session: Session;
  onDelete: () => void;
  className?: string;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busyDelete, setBusyDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deleteSession = async () => {
    if (busyDelete) return;
    setBusyDelete(true);
    setError(null);
    try {
      await api.deleteSession();
      setConfirmOpen(false);
      onDelete();
    } catch (e) {
      setError(`Couldn't delete session: ${(e as Error).message}`);
    } finally {
      setBusyDelete(false);
    }
  };

  const stats = [
    { label: "Session ID", value: `${session.id.slice(0, 8)}…` },
    { label: "Created", value: fmtTimestamp(session.createdAt) },
    { label: "Drivers", value: String(session.roster.length) },
  ];

  return (
    <GlassCard gap="gap-3" className={className}>
      <div className="flex flex-wrap items-center justify-between gap-6">
        <div className="flex flex-wrap items-center gap-8">
          {stats.map((stat, i) => (
            <Fragment key={stat.label}>
              {i > 0 && <VerticalDivider tall />}
              <MetaItem label={stat.label} value={stat.value} />
            </Fragment>
          ))}
        </div>
        <Button
          variant="destructive"
          onClick={() => {
            setError(null);
            setConfirmOpen(true);
          }}
          disabled={busyDelete}
          className="shrink-0"
        >
          Delete session
        </Button>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        tone="destructive"
        title="Delete this session?"
        message="This removes the roster and overlay state for everyone. It can't be undone."
        confirmLabel="Delete session"
        busyLabel="Deleting…"
        busy={busyDelete}
        error={error}
        onConfirm={() => void deleteSession()}
        onCancel={() => {
          setConfirmOpen(false);
          setError(null);
        }}
      />
    </GlassCard>
  );
}
