import { useEffect, useRef } from "react";
import { PANEL_TITLES } from "./OverlaysPage";
import type { PanelKey } from "./PanelCard";

/** Panels in Overlays page order; Alt+1…9 toggles them in this order. */
const SHORTCUT_PANELS: PanelKey[] = [
  "standings",
  "driverTelemetry",
  "driverShowcase",
  "trackMap",
  "sector",
  "carTelemetry",
  "fuelCompare",
  "inputTelemetry",
  "lastLaps",
];

export type PanelShortcut = {
  /** `KeyboardEvent.code`, layout- and Option-independent (macOS Alt changes `key`). */
  code: string;
  keys: string;
  panelKey: PanelKey;
  label: string;
};

/** Single source of truth for the listener and the Session page's shortcuts card. */
export const PANEL_SHORTCUTS: PanelShortcut[] = SHORTCUT_PANELS.map((panelKey, i) => ({
  code: `Digit${i + 1}`,
  keys: `Alt + ${i + 1}`,
  panelKey,
  label: `Toggle ${PANEL_TITLES[panelKey].toLowerCase()}`,
}));

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "SELECT" ||
    tag === "TEXTAREA" ||
    target.isContentEditable
  );
}

/**
 * Alt+1…9 toggles overlay panels. Ignored while typing, while a modal or
 * drawer is open, when there's no session, and on key repeat.
 */
export function useKeyboardShortcuts(
  enabled: boolean,
  togglePanel: (panelKey: PanelKey) => void,
) {
  const toggleRef = useRef(togglePanel);
  toggleRef.current = togglePanel;

  useEffect(() => {
    if (!enabled) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat) return;
      const shortcut = PANEL_SHORTCUTS.find((s) => s.code === e.code);
      if (!shortcut) return;
      if (isEditable(e.target)) return;
      if (document.querySelector('[role="dialog"]')) return;

      e.preventDefault();
      toggleRef.current(shortcut.panelKey);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled]);
}
