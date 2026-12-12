/**
 * Panel grid — centre of the mirror (control layer). One fixed-size tile per
 * panel showing On air / Off air / pick-in-progress, or why it is disabled.
 * All behaviour lives in `usePickMachine`; this only renders `tiles`.
 */
import { GlassCard, StatusDot, cx, focusRing, stateTransition } from "../ui";
import { GRID_LABEL, GRID_ORDER, type GridPanel, type GridTileState } from "./usePickMachine";

function statusLine(panel: GridPanel, t: GridTileState): { dot: "active" | "waiting" | "offline"; text: string } {
  if (t.pending) return { dot: "waiting", text: panel === "fuel" ? "On air · picking drivers" : "Pick driver A" };
  if (t.on) return { dot: "active", text: "On air" };
  return { dot: "offline", text: t.hint ?? "Off air" };
}

export function PanelGrid({
  tiles,
  onToggle,
}: {
  tiles: Record<GridPanel, GridTileState>;
  onToggle: (panel: GridPanel) => void;
}) {
  return (
    <GlassCard
      as="div"
      padding="none"
      gap=""
      className="pointer-events-auto absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
    >
      <div role="group" aria-label="Panels" className="grid grid-cols-2 gap-1 p-1">
        {GRID_ORDER.map((panel) => {
          const t = tiles[panel];
          const { dot, text } = statusLine(panel, t);
          return (
            <button
              key={panel}
              type="button"
              disabled={t.disabled}
              title={t.hint ?? undefined}
              aria-pressed={t.on || t.pending}
              onClick={() => onToggle(panel)}
              className={cx(
                "flex w-52 flex-col gap-1 rounded-ui p-2.5 text-left",
                "disabled:cursor-not-allowed disabled:opacity-50",
                stateTransition,
                focusRing,
                t.on
                  ? "bg-primary/[0.16] ring-1 ring-inset ring-glass-border-active"
                  : t.pending
                    ? "bg-white/[0.06] ring-1 ring-inset ring-waiting/50 enabled:hover:bg-white/[0.09]"
                    : "bg-white/[0.04] enabled:hover:bg-white/[0.09]",
              )}
            >
              <span className="truncate font-body text-title-md text-on-surface">{GRID_LABEL[panel]}</span>
              <span className="flex min-w-0 items-center gap-1.5">
                <StatusDot status={dot} />
                <span
                  className={cx(
                    "truncate font-body text-label-sm",
                    t.pending ? "text-waiting" : t.on ? "text-on-surface" : "text-on-surface-muted",
                  )}
                >
                  {text}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </GlassCard>
  );
}
