/**
 * Pick prompt — shown under the camera bar while a leaderboard pick is
 * pending, so the director knows plain clicks won't move the camera.
 * Non-interactive: clicks fall through to the mirror.
 */
import type { RosterEntry } from "../../../types";
import { Keycap, StatusDot } from "../ui";
import type { PickState } from "./DirectorContext";
import { GRID_LABEL, isListPick, listMax } from "./usePickMachine";

export function PickPrompt({ pick, rosterById }: { pick: PickState; rosterById: Record<number, RosterEntry> }) {
  if (pick.kind === "none") return null;

  const name = (id: number) => rosterById[id]?.name ?? `#${id}`;
  const title = GRID_LABEL[pick.kind];
  const detail =
    isListPick(pick)
      ? `${pick.ids.length}/${listMax(pick.kind)} drivers`
      : `Driver B: ${name(pick.driverB)}`;
  const instruction = isListPick(pick)
    ? `Click drivers to add/remove (max ${listMax(pick.kind)})`
    : "Click a driver to set Driver A";

  return (
    <div
      role="status"
      className="absolute left-1/2 top-16 flex -translate-x-1/2 animate-state-in items-center gap-3 whitespace-nowrap rounded-ui border border-waiting/40 bg-surface-container/95 px-3 py-2 shadow-glass motion-reduce:animate-none"
    >
      <StatusDot status="waiting" />
      <span className="font-body text-title-md text-on-surface">{title}</span>
      <span className="font-body text-label-md text-on-surface-muted tabular-nums">{detail}</span>
      <span className="font-body text-label-md text-on-surface">{instruction}</span>
      <span className="flex items-center gap-1.5 font-body text-label-md text-on-surface-muted">
        <Keycap>Esc</Keycap>
        {isListPick(pick) ? "to close" : "to cancel"}
      </span>
    </div>
  );
}
