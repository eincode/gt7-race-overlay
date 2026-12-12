/**
 * Small on/off box pinned just above the top-left corner of where a panel sits
 * on the canvas (standings, track map), so it stays reachable whether the
 * panel is shown or hidden and never covers the panel's rows.
 * `after` renders extra controls in the same strip, just to the box's right.
 */
import { useState, type ReactNode } from "react";
import { ToggleSwitch } from "../ui";
import { useDirector } from "./DirectorContext";
import { useMirrorScale } from "./ScaledMirror";

/** Rendered height of the box (20px switch track + padding). Controls passed as `after` match it. */
export const BOX_HEIGHT = 28;
/** Gap between the box and the panel corner, and minimum gap to the mirror edge. */
const GAP = 4;

export function PanelToggleBox({
  label,
  canvasX,
  canvasY,
  checked,
  onToggle,
  after,
}: {
  label: string;
  /** Panel top-left corner on the 2560×1440 canvas. */
  canvasX: number;
  canvasY: number;
  checked: boolean;
  /** Resolves to an error message, or null on success. */
  onToggle: (next: boolean) => Promise<string | null>;
  /** Optional controls placed in the same strip, right of the box (e.g. standings column). */
  after?: ReactNode;
}) {
  const s = useMirrorScale();
  const { postNotice } = useDirector();
  const [busy, setBusy] = useState(false);

  const change = async (next: boolean) => {
    setBusy(true);
    const error = await onToggle(next);
    setBusy(false);
    if (error) postNotice("error", `${label} failed: ${error}`);
  };

  return (
    <div
      className="absolute flex items-center gap-1"
      style={{ left: canvasX * s, top: Math.max(GAP, canvasY * s - BOX_HEIGHT - GAP), height: BOX_HEIGHT }}
    >
      <div
        className="pointer-events-auto flex h-full items-center rounded-ui border border-glass-border-raised bg-surface-container/95 px-2 shadow-glass"
      >
        <ToggleSwitch
          checked={checked}
          onChange={(next) => void change(next)}
          label={`Toggle ${label}`}
          onLabel={label}
          offLabel={label}
          disabled={busy}
        />
      </div>
      {after}
    </div>
  );
}
