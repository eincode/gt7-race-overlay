import type { ReactNode } from "react";
import { cx, focusRing, stateTransition } from "./cx";

export type SegmentOption<T extends string> = {
  value: T;
  label: ReactNode;
  disabled?: boolean;
};

const COLS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
  5: "grid-cols-5",
  6: "grid-cols-6",
};

/**
 * Equal-width segmented control on a tonal track. `tone="primary"` (default)
 * fills the selected segment indigo (Session mode); `tone="neutral"` uses a
 * white tint (in-card settings like Standings data source).
 * `size="md"` = label-lg py-2, `size="sm"` = label-md py-1.5.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  tone = "primary",
  size = "md",
  disabled = false,
  className,
}: {
  options: SegmentOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  /** Accessible group name. */
  label: string;
  tone?: "primary" | "neutral";
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={cx("grid gap-1 rounded-ui bg-white/[0.04] p-1", COLS[options.length] ?? "grid-flow-col auto-cols-fr", className)}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        const isDisabled = disabled || opt.disabled;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={isDisabled}
            onClick={() => !selected && onChange(opt.value)}
            className={cx(
              "rounded-ui text-center font-body",
              stateTransition,
              focusRing,
              size === "md" ? "px-3 py-2 text-label-lg" : "px-2 py-1.5 text-label-md",
              selected
                ? tone === "primary"
                  ? "bg-primary text-on-primary"
                  : "bg-white/[0.12] text-on-surface"
                : "text-on-surface-muted enabled:hover:bg-white/[0.06] enabled:hover:text-on-surface",
              isDisabled && "cursor-not-allowed",
              isDisabled && !selected && "text-on-surface-dim",
              isDisabled && selected && "opacity-60",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
