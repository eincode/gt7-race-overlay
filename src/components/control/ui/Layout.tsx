import type { ReactNode } from "react";
import { cx } from "./cx";

/**
 * Deep #0f1013 canvas with the three soft ambient glows (indigo top-left,
 * slate centre, blue/teal bottom-right). Wrap the whole control app in it.
 * `isolate` keeps the -z-10 glows above this element's own background.
 */
export function AppBackground({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cx(
        "relative isolate min-h-screen overflow-x-hidden bg-surface font-body text-body-md text-on-surface antialiased",
        className,
      )}
    >
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 left-[12%] h-[760px] w-[760px] rounded-full bg-primary/[0.12] blur-[140px]" />
        <div className="absolute top-[28%] left-[42%] h-[560px] w-[560px] rounded-full bg-slate-400/[0.08] blur-[130px]" />
        <div className="absolute -bottom-40 right-[10%] h-[720px] w-[720px] rounded-full bg-blue-400/[0.10] blur-[140px]" />
      </div>
      {children}
    </div>
  );
}

/** Sticky 64px frosted-glass top bar; content constrained to the 1200px shell. */
export function TopBar({ left, right }: { left: ReactNode; right?: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.12] bg-white/[0.05] shadow-topbar backdrop-blur-glass">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-6">
        <div className="flex min-w-0 items-center gap-6">{left}</div>
        {right && <div className="flex shrink-0 items-center gap-4">{right}</div>}
      </div>
    </header>
  );
}

/** `GT7` (Montserrat headline-lg) + muted `Overlay` brand mark. */
export function BrandMark({ suffix = "Overlay" }: { suffix?: ReactNode }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="font-headline text-headline-lg text-on-surface">GT7</span>
      <span className="font-body text-body-sm text-on-surface-muted">{suffix}</span>
    </div>
  );
}

/** Thin vertical separator used between top-bar groups and metadata items. */
export function VerticalDivider({ tall = false }: { tall?: boolean }) {
  return <span aria-hidden="true" className={cx("w-px shrink-0 bg-white/10", tall ? "h-7" : "h-4")} />;
}

/** Centered 1200px page column with 24px padding and 24px vertical rhythm. */
export function PageContainer({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <main className={cx("mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-6 py-6", className)}>
      {children}
    </main>
  );
}

/** Page title row: Montserrat headline-lg `<h1>` with an optional right-side slot. */
export function PageTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  const title = <h1 className="font-headline text-headline-lg text-on-surface">{children}</h1>;
  if (!right) return title;
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      {title}
      <div className="flex flex-wrap items-center gap-4">{right}</div>
    </div>
  );
}

/**
 * The single 12-column card grid (16px gap, equal-height rows). Children set
 * their span with `lg:col-span-3|4|5|7|12`. Pass extra breakpoints such as
 * `sm:grid-cols-2` through `className`.
 */
export function Grid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx("grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12", className)}>{children}</div>
  );
}
