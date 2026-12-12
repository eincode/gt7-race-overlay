/**
 * Leaderboard column switch for the director page — sits in the standings
 * toggle strip (`PanelToggleBox` `after`), same 28px height. Shows the
 * server's current column; the parent renders it only in race mode.
 *
 * Wide mirrors get a compact segmented control with the shared labels. When
 * the mirror is too narrow for that to clear the top-centre CameraBar, it
 * falls back to a native select (same options, same height).
 */
import { useState } from "react";
import type { StandingsColumn } from "../../../types";
import { CANVAS_WIDTH } from "../../overlays/modern/styles";
import { SegmentedControl, cx, focusRing, stateTransition } from "../ui";
import { STANDINGS_COLUMNS } from "../standingsColumns";
import { useDirector } from "./DirectorContext";
import { useMirrorScale } from "./ScaledMirror";

/**
 * Narrowest mirror (screen px) where the segmented switch (~270px) still
 * clears the CameraBar (~352px, centred) after the standings toggle box:
 * 53s + 126 (toggle) + 4 + 270 + 12 (margin) ≤ 1280s − 176  →  s ≥ ~0.48.
 */
const SEGMENTED_MIN_MIRROR_WIDTH = 1240;

/** Shrinks SegmentedControl to fit the 28px strip: auto-width segments, tight padding. */
const COMPACT_SEGMENTS =
  "grid-cols-none! grid-flow-col auto-cols-max gap-0.5! p-0.5! [&>button]:py-0.5";

export function StandingsColumnSwitch({
  value,
  onChange,
}: {
  value: StandingsColumn;
  /** Resolves to an error message, or null on success. */
  onChange: (column: StandingsColumn) => Promise<string | null>;
}) {
  const s = useMirrorScale();
  const { postNotice } = useDirector();
  const [busy, setBusy] = useState(false);
  const compact = s * CANVAS_WIDTH < SEGMENTED_MIN_MIRROR_WIDTH;

  const change = async (column: StandingsColumn) => {
    setBusy(true);
    const error = await onChange(column);
    setBusy(false);
    if (error) postNotice("error", `Standings column failed: ${error}`);
  };

  return (
    <div className="pointer-events-auto flex h-full items-center rounded-ui border border-glass-border-raised bg-surface-container/95 px-px shadow-glass">
      {compact ? (
        <select
          aria-label="Standings column"
          title="Standings column"
          value={value}
          disabled={busy}
          onChange={(e) => void change(e.target.value as StandingsColumn)}
          className={cx(
            "h-full cursor-pointer rounded-ui bg-transparent px-2 font-body text-label-md text-on-surface [color-scheme:dark] disabled:cursor-not-allowed disabled:text-on-surface-dim",
            focusRing,
            stateTransition,
          )}
        >
          {STANDINGS_COLUMNS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : (
        <SegmentedControl
          options={STANDINGS_COLUMNS}
          value={value}
          onChange={(column) => void change(column)}
          label="Standings column"
          tone="neutral"
          size="sm"
          disabled={busy}
          className={COMPACT_SEGMENTS}
        />
      )}
    </div>
  );
}
