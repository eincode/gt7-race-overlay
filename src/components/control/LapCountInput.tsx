import { useEffect, useRef, useState } from "react";
import { MAX_LAST_LAPS } from "../../types";
import { inputClasses } from "./ui";

/** Whole number clamped to 1–MAX_LAST_LAPS, or null when there's no number in it. */
function parseLaps(draft: string): number | null {
  const digits = draft.replace(/\D/g, "");
  return digits === "" ? null : Math.min(MAX_LAST_LAPS, Math.max(1, Number(digits)));
}

/**
 * How many laps the last laps panel shows. Saves on Enter or on leaving the
 * field, so clicking the panel's button right after typing uses the new value.
 * Out of range is clamped; blank goes back to the saved value, as does Esc.
 */
export function LapCountInput({
  value,
  onCommit,
}: {
  /** The saved lap count. */
  value: number;
  /** Resolves to an error message, or null on success. */
  onCommit: (laps: number) => Promise<string | null>;
}) {
  const ref = useRef<HTMLInputElement>(null);
  // null = showing the saved value. After a save the draft stays until the saved value catches up.
  const [draft, setDraft] = useState<string | null>(null);

  // Saved (here or by another client): follow it, unless the director is typing.
  useEffect(() => {
    if (document.activeElement !== ref.current) setDraft(null);
  }, [value]);

  const commit = async () => {
    if (draft === null) return;
    const laps = parseLaps(draft);
    if (laps === null || laps === value) return setDraft(null);
    setDraft(String(laps));
    if (await onCommit(laps)) setDraft(null);
  };

  return (
    <input
      ref={ref}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      maxLength={2}
      aria-label={`Laps to show, 1 to ${MAX_LAST_LAPS}`}
      title={`1–${MAX_LAST_LAPS} laps`}
      value={draft ?? String(value)}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
      onBlur={() => void commit()}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        else if (e.key === "Escape") setDraft(null);
      }}
      className={inputClasses({ className: "w-12! px-1! py-1! text-center tabular-nums" })}
    />
  );
}
