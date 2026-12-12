import { CardHeader, GlassCard, Keycap, Row, RowList } from "./ui";
import { PANEL_SHORTCUTS } from "./useKeyboardShortcuts";

export function KeyboardShortcuts({ className }: { className?: string }) {
  return (
    <GlassCard className={className}>
      <CardHeader title="Keyboard shortcuts" />
      <RowList>
        {PANEL_SHORTCUTS.map((sc) => (
          <Row key={sc.code} padding="sm" trailing={<Keycap>{sc.keys}</Keycap>}>
            <span className="font-body text-body-sm text-on-surface-muted">{sc.label}</span>
          </Row>
        ))}
      </RowList>
    </GlassCard>
  );
}
