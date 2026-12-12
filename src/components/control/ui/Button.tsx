import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cx, focusRing, stateTransition } from "./cx";
import { Icon, type IconName } from "./Icon";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive" | "confirm";
export type ButtonSize = "sm" | "md" | "lg";

const DISABLED_SOLID =
  "disabled:cursor-not-allowed disabled:border-white/[0.10] disabled:bg-white/[0.05] disabled:text-on-surface-muted";

const VARIANT: Record<ButtonVariant, string> = {
  /** The one most important action in a group. */
  primary: cx(
    "border-transparent bg-primary text-on-primary enabled:hover:bg-primary-hover enabled:active:bg-primary-pressed",
    DISABLED_SOLID,
  ),
  /** Top-bar / standalone secondary actions. */
  secondary: cx(
    "border-white/[0.12] bg-white/[0.06] text-on-surface enabled:hover:bg-white/[0.11] enabled:active:bg-white/[0.14]",
    "disabled:cursor-not-allowed disabled:text-on-surface-dim",
  ),
  /** Quiet in-card and header actions. */
  ghost: cx(
    "border-transparent bg-transparent text-on-surface-muted enabled:hover:bg-white/[0.08] enabled:hover:text-on-surface enabled:active:bg-white/[0.11]",
    "disabled:cursor-not-allowed disabled:text-on-surface-dim",
  ),
  /** Outlined red — Delete session, remove. */
  destructive: cx(
    "border-white/15 bg-transparent text-destructive enabled:hover:border-destructive/40 enabled:hover:bg-destructive/[0.12] enabled:active:bg-destructive/[0.18]",
    "disabled:cursor-not-allowed disabled:opacity-50",
  ),
  /** Solid red — final confirmation of a destructive action only. */
  confirm: cx(
    "border-transparent bg-destructive-fill text-white enabled:hover:bg-destructive-fill-hover",
    DISABLED_SOLID,
  ),
};

const SIZE: Record<ButtonSize, string> = {
  /** Top-bar actions: `Open ↗`, `Back to practice`. */
  sm: "px-3 py-1.5 text-label-md",
  /** Default: `Create session →`, `Delete session`. */
  md: "px-4 py-2 text-label-lg",
  /** Full-width card CTAs: `+ Add driver`. */
  lg: "px-4 py-2.5 text-label-lg",
};

/** Class string for a button look — use on `<a>` / router links. */
export function buttonClasses({
  variant = "secondary",
  size = "md",
  fullWidth = false,
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
} = {}): string {
  return cx(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-ui border font-body select-none",
    stateTransition,
    focusRing,
    VARIANT[variant],
    SIZE[size],
    fullWidth && "w-full",
    className,
  );
}

export type ButtonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  leadingIcon?: IconName;
  trailingIcon?: IconName;
  children: ReactNode;
} & ButtonHTMLAttributes<HTMLButtonElement>;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", fullWidth, leadingIcon, trailingIcon, className, type = "button", children, ...rest },
  ref,
) {
  const iconSize = size === "sm" ? 14 : 16;
  return (
    <button ref={ref} type={type} className={buttonClasses({ variant, size, fullWidth, className })} {...rest}>
      {leadingIcon && <Icon name={leadingIcon} size={iconSize} />}
      {children}
      {trailingIcon && <Icon name={trailingIcon} size={iconSize} />}
    </button>
  );
});

/**
 * Square ghost icon button (32px). `tone="destructive"` tints red on hover
 * (roster ✕ remove). `label` is required and becomes the aria-label.
 */
export function IconButton({
  icon,
  label,
  tone = "default",
  iconSize = 18,
  className,
  type = "button",
  ...rest
}: {
  icon: IconName;
  label: string;
  tone?: "default" | "destructive";
  iconSize?: number;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label">) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-ui bg-transparent text-on-surface-muted",
        "disabled:cursor-not-allowed disabled:opacity-50",
        stateTransition,
        focusRing,
        tone === "destructive"
          ? "enabled:hover:bg-destructive/[0.12] enabled:hover:text-destructive"
          : "enabled:hover:bg-white/[0.08] enabled:hover:text-on-surface",
        className,
      )}
      {...rest}
    >
      <Icon name={icon} size={iconSize} />
    </button>
  );
}
