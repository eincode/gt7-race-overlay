import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx, focusRing, stateTransition } from "./cx";

/** Vertical list separated by 1px rgba(255,255,255,0.07) hairlines. */
export function RowList({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("divide-y divide-hairline-soft", className)}>{children}</div>;
}

const STATIC_PAD = { sm: "py-3", md: "py-3.5" } as const;

/** Non-interactive list row (roster entry, shortcut line): content left, `trailing` right. */
export function Row({
  children,
  trailing,
  padding = "md",
  className,
}: {
  children: ReactNode;
  trailing?: ReactNode;
  /** sm = py-3 (shortcuts), md = py-3.5 (roster). */
  padding?: keyof typeof STATIC_PAD;
  className?: string;
}) {
  return (
    <div className={cx("flex items-center justify-between gap-4", STATIC_PAD[padding], className)}>
      <div className="flex min-w-0 items-center gap-3">{children}</div>
      {trailing != null && <div className="flex shrink-0 items-center gap-6">{trailing}</div>}
    </div>
  );
}

const CLICK_PAD = {
  /** Track rows (py-2). */
  sm: "py-2",
  /** Panel slot rows (py-3). */
  md: "py-3",
  /** Drawer list rows (py-3.5). */
  lg: "py-3.5",
} as const;

/**
 * Full-row button with a hover tint. Left content = `children`; right side =
 * `trailing`, or a muted label-md `action` word ("Assign" / "Select" /
 * "Change"). `bleed` (default) extends the hover tint 8px past the content
 * edges so text stays aligned with the card; set `bleed={false}` for rows
 * inside a drawer list (px-3). `selected` = indigo tint.
 */
export function ClickableRow({
  children,
  action,
  trailing,
  selected = false,
  padding = "md",
  bleed = true,
  className,
  type = "button",
  ...rest
}: {
  children: ReactNode;
  action?: ReactNode;
  trailing?: ReactNode;
  selected?: boolean;
  padding?: keyof typeof CLICK_PAD;
  bleed?: boolean;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      aria-pressed={selected || undefined}
      className={cx(
        "flex items-center justify-between gap-3 rounded-ui text-left",
        "disabled:cursor-not-allowed disabled:opacity-60",
        stateTransition,
        focusRing,
        bleed ? "-mx-2 w-[calc(100%+1rem)] px-2" : "w-full px-3",
        CLICK_PAD[padding],
        selected ? "bg-primary/[0.16] enabled:hover:bg-primary/[0.22]" : "enabled:hover:bg-white/[0.05]",
        className,
      )}
      {...rest}
    >
      <span className="flex min-w-0 items-center gap-3">{children}</span>
      {trailing ?? (action != null && <RowAction>{action}</RowAction>)}
    </button>
  );
}

/** The muted label-md word at the right of a clickable row. */
export function RowAction({ children }: { children: ReactNode }) {
  return <span className="shrink-0 font-body text-label-md text-on-surface-muted">{children}</span>;
}

/**
 * Plain-text slot code / index (A, B, C, DRV, 1, 2…) — label-sm muted,
 * tabular-nums. Never a bordered box. Default width w-6; pass `className`
 * (e.g. `w-4`, `w-5 text-center`) to adjust.
 */
export function SlotTag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cx("w-6 shrink-0 font-body text-label-sm text-on-surface-muted tabular-nums", className)}>
      {children}
    </span>
  );
}

const THUMB_SIZE = {
  sm: "h-9 w-9",
  md: "h-10 w-10",
  lg: "h-14 w-14",
  xl: "h-16 w-16 p-2",
  "2xl": "h-20 w-20 p-2.5",
} as const;

const THUMB_TONE = {
  /** Filled slot / driver avatar placeholder. */
  default: "bg-white/[0.06]",
  /** Empty slot / no-track placeholder. */
  empty: "bg-white/[0.04]",
  /** Dark well for track-map SVGs. */
  canvas: "bg-surface/80",
} as const;

/**
 * Square 6px-radius thumbnail well holding an icon, photo or track map.
 * Sizes: sm 36, md 40, lg 56, xl 64, 2xl 80px.
 */
export function Thumb({
  children,
  size = "sm",
  tone = "default",
  className,
}: {
  children?: ReactNode;
  size?: keyof typeof THUMB_SIZE;
  tone?: keyof typeof THUMB_TONE;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-ui text-on-surface-muted",
        THUMB_SIZE[size],
        THUMB_TONE[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/**
 * Stacked row text. Order: `eyebrow` (label-sm muted, e.g. country),
 * `title` (Inter title-md), `accent` (label-md indigo text, e.g. layout),
 * `subtitle` (label-sm muted, e.g. "GBR"), `meta` (label-sm muted
 * tabular-nums, e.g. "4.685 km · 3 sectors"), `description` (body-sm muted,
 * e.g. "Choose a circuit and layout"). `muted` dims the title (offline/empty).
 */
export function RowText({
  title,
  eyebrow,
  accent,
  subtitle,
  meta,
  description,
  muted = false,
  className,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  accent?: ReactNode;
  subtitle?: ReactNode;
  meta?: ReactNode;
  description?: ReactNode;
  muted?: boolean;
  className?: string;
}) {
  return (
    <span className={cx("flex min-w-0 flex-col", (eyebrow != null || accent != null || meta != null) && "gap-0.5", className)}>
      {eyebrow && <span className="font-body text-label-sm text-on-surface-muted">{eyebrow}</span>}
      <span className={cx("truncate font-body text-title-md", muted ? "text-on-surface-muted" : "text-on-surface")}>
        {title}
      </span>
      {accent && <span className="font-body text-label-md text-primary-text">{accent}</span>}
      {subtitle && <span className="font-body text-label-sm text-on-surface-muted">{subtitle}</span>}
      {meta && <span className="font-body text-label-sm text-on-surface-muted tabular-nums">{meta}</span>}
      {description && <span className="font-body text-body-sm text-on-surface-muted">{description}</span>}
    </span>
  );
}
