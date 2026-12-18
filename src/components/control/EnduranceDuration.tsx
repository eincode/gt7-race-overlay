import { MAX_ENDURANCE_MINUTES } from "../../types";
import { TextField, cx } from "./ui";

/** Endurance duration preselected when switching into endurance. */
export const DEFAULT_ENDURANCE_MINUTES = 60;

/** Raw text of the Hours / Minutes inputs, kept as typed. */
export type DurationDraft = { hours: string; minutes: string };

export function draftFromMinutes(total: number): DurationDraft {
  return { hours: String(Math.floor(total / 60)), minutes: String(total % 60) };
}

/** Draft for a duration in ms (e.g. `session.enduranceDurationMs`), or the default. */
export function draftFromMs(ms: number | null | undefined): DurationDraft {
  return draftFromMinutes(ms && ms > 0 ? Math.round(ms / 60_000) : DEFAULT_ENDURANCE_MINUTES);
}

/**
 * Total whole minutes, or null when a field isn't a whole number or the total
 * is outside 1..MAX_ENDURANCE_MINUTES. Empty = 0; minutes may exceed 59.
 */
export function draftMinutes({ hours, minutes }: DurationDraft): number | null {
  const whole = (s: string) => (s.trim() === "" ? 0 : /^\d+$/.test(s.trim()) ? Number(s.trim()) : NaN);
  const h = whole(hours);
  const m = whole(minutes);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  const total = h * 60 + m;
  return total >= 1 && total <= MAX_ENDURANCE_MINUTES ? total : null;
}

/**
 * Hours + Minutes inputs side by side. The range error line is always laid
 * out (hidden while valid) so the dialog doesn't shift as you type.
 */
export function DurationFields({
  draft,
  onChange,
  disabled = false,
}: {
  draft: DurationDraft;
  onChange: (draft: DurationDraft) => void;
  disabled?: boolean;
}) {
  const invalid = draftMinutes(draft) === null;
  const field = (key: keyof DurationDraft, label: string) => (
    <TextField
      label={label}
      type="number"
      inputMode="numeric"
      min={0}
      step={1}
      value={draft[key]}
      onChange={(e) => onChange({ ...draft, [key]: e.target.value })}
      invalid={invalid}
      disabled={disabled}
      className="tabular-nums"
    />
  );

  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-2 gap-3">
        {field("hours", "Hours")}
        {field("minutes", "Minutes")}
      </div>
      <span
        aria-live="polite"
        className={cx("font-body text-label-sm text-destructive", !invalid && "invisible")}
      >
        Between 1 minute and {MAX_ENDURANCE_MINUTES / 60} hours
      </span>
    </div>
  );
}
