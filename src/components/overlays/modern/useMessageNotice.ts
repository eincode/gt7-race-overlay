import { useEffect, useState } from "react";
import type { OverlayData } from "../../../types";

/** A notice stays up at least this long, entrance included… */
const MIN_HOLD_MS = 7000;
/** …plus this much per character of the body, so longer messages can be read… */
const HOLD_MS_PER_CHAR = 50;
/** …up to this. */
const MAX_HOLD_MS = 15000;

export type MessageNotice = NonNullable<OverlayData["lastMessage"]>;

export function messageHoldMs(body: string) {
  return Math.min(MAX_HOLD_MS, MIN_HOLD_MS + body.length * HOLD_MS_PER_CHAR);
}

/**
 * The director message to show (null when none is up). A message arrives
 * once over the WebSocket (never replayed on reload), stays up for
 * messageHoldMs, and a newer one replaces it.
 */
export function useMessageNotice(lastMessage: OverlayData["lastMessage"]): MessageNotice | null {
  const [notice, setNotice] = useState<MessageNotice | null>(null);

  useEffect(() => {
    if (lastMessage) setNotice(lastMessage);
  }, [lastMessage]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), messageHoldMs(notice.message.body));
    return () => clearTimeout(timer);
  }, [notice]);

  return notice;
}
