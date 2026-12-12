import type { ReactNode } from "react";
import { CardHeader, GlassCard } from "./ui";

export function InfoCard({
  title,
  right,
  children,
  gap = "gap-4",
  active = false,
  className,
}: {
  title: string;
  right?: ReactNode;
  children: ReactNode;
  /** Tailwind gap class between header and content (default `gap-4`). */
  gap?: string;
  active?: boolean;
  className?: string;
}) {
  return (
    <GlassCard gap={gap} active={active} className={className}>
      <CardHeader title={title} right={right} />
      {children}
    </GlassCard>
  );
}
