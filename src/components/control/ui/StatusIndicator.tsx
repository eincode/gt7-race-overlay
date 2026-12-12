import type { ReactNode } from "react";
import { cx } from "./cx";

export type Status = "online" | "waiting" | "offline" | "active";

/**
 * Borderless circular status dot. online = solid emerald, waiting = solid
 * amber, offline = hollow grey ring, active = solid indigo text colour
 * (used for "On air:" summaries).
 */
export function StatusDot({ status, className }: { status: Status; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-block shrink-0 rounded-full",
        status === "offline" ? "h-2.5 w-2.5 border-[1.5px] border-offline bg-transparent" : "h-2 w-2",
        status === "online" && "bg-online",
        status === "waiting" && "bg-waiting",
        status === "active" && "bg-primary-text",
        className,
      )}
    />
  );
}

const DEFAULT_LABEL: Record<"sm" | "md", Record<Status, string>> = {
  sm: { online: "ONLINE", waiting: "WAITING", offline: "OFFLINE", active: "ON AIR" },
  md: { online: "Online", waiting: "Waiting", offline: "Offline", active: "On air" },
};

const STATUS_TEXT: Record<Status, string> = {
  online: "text-online",
  waiting: "text-waiting",
  offline: "text-on-surface-muted",
  active: "text-on-surface",
};

/**
 * Dot + text. `size="sm"` = label-sm uppercase tag (list rows: ONLINE /
 * OFFLINE); `size="md"` = label-md sentence case (top bar: Online / Waiting).
 * `tone="status"` colours the text by status; `tone="muted"` keeps it grey
 * (top-bar "Online").
 */
export function StatusIndicator({
  status,
  label,
  size = "sm",
  tone = "status",
  children,
  className,
}: {
  status: Status;
  label?: ReactNode;
  size?: "sm" | "md";
  tone?: "status" | "muted";
  /** Extra trailing text, e.g. `· Race` (rendered muted). */
  children?: ReactNode;
  className?: string;
}) {
  return (
    <span className={cx("inline-flex items-center", size === "sm" ? "gap-1.5" : "gap-2", className)}>
      <StatusDot status={status} />
      <span
        className={cx(
          "whitespace-nowrap font-body",
          size === "sm" ? "text-label-sm" : "text-label-md",
          tone === "muted" ? "text-on-surface-muted" : STATUS_TEXT[status],
        )}
      >
        {label ?? DEFAULT_LABEL[size][status]}
      </span>
      {children && (
        <span className={cx("whitespace-nowrap font-body text-on-surface-muted", size === "sm" ? "text-label-sm" : "text-label-md")}>
          {children}
        </span>
      )}
    </span>
  );
}
