import { cx, focusRing, stateTransition } from "./cx";

/**
 * On air / Off air switch. Fixed 40×20 track (6px radius) with a constant
 * white 16px thumb; only the track colour and thumb position change. The
 * optional state label reserves the width of both strings so nothing shifts.
 */
export function ToggleSwitch({
  checked,
  onChange,
  label,
  showStateLabel = true,
  onLabel = "On air",
  offLabel = "Off air",
  disabled = false,
  className,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** Accessible name, e.g. "Toggle Standings". */
  label: string;
  /** Show the "On air"/"Off air" text left of the track (default true). */
  showStateLabel?: boolean;
  onLabel?: string;
  offLabel?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx(
        "group inline-flex shrink-0 cursor-pointer items-center gap-2.5 rounded-ui",
        "disabled:cursor-not-allowed disabled:opacity-50",
        focusRing,
        className,
      )}
    >
      {showStateLabel && (
        <span aria-hidden="true" className="grid font-body text-label-md">
          <span
            className={cx(
              "col-start-1 row-start-1 text-right text-on-surface",
              stateTransition,
              !checked && "invisible",
            )}
          >
            {onLabel}
          </span>
          <span
            className={cx(
              "col-start-1 row-start-1 text-right text-on-surface-muted",
              stateTransition,
              checked && "invisible",
            )}
          >
            {offLabel}
          </span>
        </span>
      )}
      <span
        aria-hidden="true"
        className={cx(
          "flex h-5 w-10 shrink-0 items-center rounded-ui p-0.5",
          stateTransition,
          checked ? "bg-primary group-enabled:group-hover:bg-primary-hover" : "bg-white/[0.12] group-enabled:group-hover:bg-white/[0.18]",
        )}
      >
        <span
          className={cx(
            "h-4 w-4 rounded-ui-sm bg-white shadow-sm",
            stateTransition,
            checked ? "translate-x-5" : "translate-x-0",
          )}
        />
      </span>
    </button>
  );
}
