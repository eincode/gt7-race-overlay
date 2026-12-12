import type { HTMLAttributes, ReactNode } from "react";
import { cx, stateTransition } from "./cx";

const PADDING = { none: "", sm: "p-4", md: "p-6" } as const;

/**
 * Frosted-glass card (level-2 surface). `active` = indigo on-air tint.
 * Lays children out as a flex column; override spacing with `gap`.
 */
export function GlassCard({
  as: Tag = "section",
  active = false,
  padding = "md",
  gap = "gap-4",
  className,
  children,
  ...rest
}: {
  as?: "section" | "article" | "div" | "aside";
  active?: boolean;
  padding?: keyof typeof PADDING;
  /** Tailwind gap class for the inner flex column (default `gap-4`). */
  gap?: string;
  className?: string;
  children: ReactNode;
} & Omit<HTMLAttributes<HTMLElement>, "className" | "children">) {
  return (
    <Tag
      className={cx(
        "flex flex-col rounded-ui border backdrop-blur-glass",
        stateTransition,
        active
          ? "border-glass-border-active bg-glass-active shadow-glass-active"
          : "border-glass-border bg-glass shadow-glass",
        PADDING[padding],
        gap,
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * Card header: Montserrat headline-md title, optional subtitle, optional
 * right-side slot (counts render as muted label-md tabular-nums), and a
 * hairline divider underneath (`divider={false}` to drop it).
 */
export function CardHeader({
  title,
  subtitle,
  right,
  divider = true,
  muted = false,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
  divider?: boolean;
  /** Dim the title (used for off-air panels). */
  muted?: boolean;
  className?: string;
}) {
  return (
    <header
      className={cx(
        "flex items-center justify-between gap-3",
        divider && "border-b border-hairline pb-3",
        className,
      )}
    >
      <div className="min-w-0">
        <h2
          className={cx(
            "truncate font-headline text-headline-md",
            stateTransition,
            muted ? "text-on-surface-muted" : "text-on-surface",
          )}
        >
          {title}
        </h2>
        {subtitle && <p className="mt-0.5 font-body text-body-sm text-on-surface-muted">{subtitle}</p>}
      </div>
      {right != null && right !== false && (
        <div className="flex shrink-0 items-center gap-2 font-body text-label-md text-on-surface-muted tabular-nums">
          {right}
        </div>
      )}
    </header>
  );
}
