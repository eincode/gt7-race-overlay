/** Joins class names, skipping falsy values. */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/** Visible keyboard focus ring: 2px #8f9bff, offset 2px. */
export const focusRing =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-text";

/** 120ms ease-out colour/opacity/transform transition used for every state change. */
export const stateTransition =
  "transition-[color,background-color,border-color,opacity,transform] duration-state-change ease-state-change";
