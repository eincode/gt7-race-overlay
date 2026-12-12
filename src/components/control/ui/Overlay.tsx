import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { IconButton } from "./Button";
import { cx } from "./cx";

/** Calls `onClose` when Escape is pressed while `active`. */
export function useEscapeKey(onClose: () => void, active = true) {
  const ref = useRef(onClose);
  ref.current = onClose;
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        ref.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);
}

const PANEL_BASE =
  "relative flex w-full flex-col gap-4 overflow-y-auto rounded-ui border border-glass-border-raised bg-glass-raised p-6 font-body text-on-surface backdrop-blur-glass outline-none motion-reduce:animate-none";

type ShellProps = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Shows a back arrow left of the title (e.g. layout step → track step). */
  onBack?: () => void;
  backLabel?: string;
  /** Pinned under the scrolling body (e.g. action buttons). */
  footer?: ReactNode;
  children: ReactNode;
};

function OverlayHeader({
  titleId,
  title,
  subtitle,
  onBack,
  backLabel,
  onClose,
  spacious,
}: {
  titleId: string;
  title: ReactNode;
  subtitle?: ReactNode;
  onBack?: () => void;
  backLabel: string;
  onClose: () => void;
  spacious: boolean;
}) {
  return (
    <header className={cx("flex items-center justify-between gap-4 border-b border-hairline", spacious ? "pb-4" : "pb-3")}>
      <div className="flex min-w-0 items-center gap-3">
        {onBack && <IconButton icon="arrowBack" label={backLabel} onClick={onBack} />}
        <div className="min-w-0">
          <h2 id={titleId} className="truncate font-headline text-headline-md text-on-surface">
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 font-body text-body-sm text-on-surface-muted">{subtitle}</p>}
        </div>
      </div>
      <IconButton icon="close" label="Close" onClick={onClose} />
    </header>
  );
}

function OverlayShell({
  open,
  onClose,
  title,
  subtitle,
  onBack,
  backLabel = "Back",
  footer,
  children,
  layout,
  panelClassName,
  spaciousHeader = false,
}: ShellProps & { layout: string; panelClassName: string; spaciousHeader?: boolean }) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  useEscapeKey(onClose, open);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    return () => prev?.focus?.();
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className={cx(
        "fixed inset-0 z-40 flex bg-scrim backdrop-blur-scrim animate-scrim-in motion-reduce:animate-none",
        layout,
      )}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cx(PANEL_BASE, panelClassName)}
      >
        <OverlayHeader
          titleId={titleId}
          title={title}
          subtitle={subtitle}
          onBack={onBack}
          backLabel={backLabel}
          onClose={onClose}
          spacious={spaciousHeader}
        />
        {children}
        {footer && <div className="mt-auto flex items-center justify-end gap-2 border-t border-hairline pt-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

const MODAL_WIDTH = {
  sm: "max-w-md",
  md: "max-w-3xl",
  lg: "max-w-5xl",
} as const;

/**
 * Centered glass modal over a dimmed + blurred scrim. Closes on Escape and
 * backdrop click. `size`: sm 448px, md 768px (layout selector), lg 1024px
 * (track selector). Rendered in a portal on document.body.
 */
export function Modal({ size = "md", ...props }: ShellProps & { size?: keyof typeof MODAL_WIDTH }) {
  return (
    <OverlayShell
      {...props}
      layout="items-center justify-center p-6"
      panelClassName={cx("max-h-[88vh] shadow-modal animate-modal-in", MODAL_WIDTH[size])}
    />
  );
}

/**
 * Right-side 440px glass drawer (driver picker), inset 16px from the
 * viewport edges. Closes on Escape and backdrop click.
 */
export function Drawer(props: ShellProps) {
  return (
    <OverlayShell
      {...props}
      layout="justify-end p-4"
      spaciousHeader
      panelClassName="max-w-[440px] shadow-drawer animate-drawer-in"
    />
  );
}
