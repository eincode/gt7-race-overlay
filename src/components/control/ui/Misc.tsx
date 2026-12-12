import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx, focusRing, stateTransition } from "./cx";
import { Icon, type IconName } from "./Icon";

/** Keyboard shortcut chip ("Alt + 1"). Inter label-sm, tabular-nums — never monospace. */
export function Keycap({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex shrink-0 items-center rounded-ui bg-white/[0.08] px-2.5 py-1 font-body text-label-sm whitespace-nowrap text-on-surface tabular-nums",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Small uppercase chip. `primary` = solid indigo ("SELECTED"), `neutral` = white tint. */
export function Tag({ children, tone = "neutral" }: { children: ReactNode; tone?: "primary" | "neutral" }) {
  return (
    <span
      className={cx(
        "inline-flex shrink-0 items-center rounded-ui px-2 py-0.5 font-body text-label-sm",
        tone === "primary" ? "bg-primary text-on-primary" : "bg-white/[0.08] text-on-surface-muted",
      )}
    >
      {children}
    </span>
  );
}

/** Label-sm muted caption over a body-md tabular-nums value (Session ID / Created / Drivers). */
export function MetaItem({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-body text-label-sm text-on-surface-muted">{label}</span>
      <span className="font-body text-body-md text-on-surface tabular-nums">{value}</span>
    </div>
  );
}

/** Centered icon + body-sm muted message (empty roster). Fills the remaining card height. */
export function EmptyState({ icon, children }: { icon?: IconName; children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center">
      {icon && <Icon name={icon} size={28} className="text-on-surface-muted" />}
      <p className="font-body text-body-sm text-on-surface-muted">{children}</p>
    </div>
  );
}

/**
 * Borderless tonal tile button (track grid, layout cards). `padding="sm"`
 * = p-3 gap-2 (track tiles), `"md"` = p-4 gap-3 (layout cards).
 */
export function Tile({
  children,
  selected = false,
  padding = "sm",
  className,
  type = "button",
  ...rest
}: {
  children: ReactNode;
  selected?: boolean;
  padding?: "sm" | "md";
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      aria-pressed={selected || undefined}
      className={cx(
        "flex flex-col rounded-ui text-left",
        "disabled:cursor-not-allowed disabled:opacity-50",
        stateTransition,
        focusRing,
        padding === "sm" ? "gap-2 p-3" : "gap-3 p-4",
        selected
          ? "bg-primary/[0.16] ring-1 ring-inset ring-glass-border-active"
          : "bg-white/[0.04] enabled:hover:bg-white/[0.09]",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Floating dropdown surface (country/car picker results). Position it yourself (`absolute` etc.). */
export function PopoverPanel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cx(
        "rounded-ui border border-glass-border-raised bg-surface-container/95 p-1 shadow-popover backdrop-blur-xl animate-popover-in motion-reduce:animate-none",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * One option inside a PopoverPanel. `highlighted` = keyboard/selected indigo
 * tint. Use `onMouseDown` (with preventDefault) to avoid input blur races.
 */
export function OptionRow({
  children,
  trailing,
  highlighted = false,
  className,
  type = "button",
  ...rest
}: {
  children: ReactNode;
  trailing?: ReactNode;
  highlighted?: boolean;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={cx(
        "flex w-full items-center justify-between gap-2 rounded-ui px-3 py-2 text-left font-body text-body-sm text-on-surface",
        stateTransition,
        highlighted ? "bg-primary/[0.16] hover:bg-primary/[0.24]" : "hover:bg-white/[0.06]",
        className,
      )}
      {...rest}
    >
      <span className="flex min-w-0 items-center gap-2.5">{children}</span>
      {trailing != null && <span className="shrink-0 font-body text-label-sm text-on-surface-muted">{trailing}</span>}
    </button>
  );
}

/** Top-bar navigation tab: label-lg text with optional label-sm tabular count. */
export function NavTab({
  children,
  count,
  active = false,
  className,
  type = "button",
  ...rest
}: {
  children: ReactNode;
  count?: ReactNode;
  active?: boolean;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      aria-current={active ? "page" : undefined}
      className={cx(
        "flex items-center gap-2 rounded-ui px-3 py-1.5 whitespace-nowrap",
        stateTransition,
        focusRing,
        active ? "bg-white/[0.10]" : "hover:bg-white/[0.05]",
        className,
      )}
      {...rest}
    >
      <span className={cx("font-body text-label-lg", active ? "text-on-surface" : "text-on-surface-muted")}>
        {children}
      </span>
      {count != null && (
        <span className={cx("font-body text-label-sm tabular-nums", active ? "text-on-surface-muted" : "text-on-surface-dim")}>
          {count}
        </span>
      )}
    </button>
  );
}
