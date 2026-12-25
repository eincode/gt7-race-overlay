import { motion } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { pitTimerTextSlide, pitTimerWipe, wipedAwayUnderPitTimerWipe } from "./animations";
import { leaderboardStyles as L } from "./styles";

/**
 * Right-aligned text that, when it changes, wipes the new text in over the old
 * one exactly like a leaderboard value box does on a column switch
 * (pitTimerWipe + pitTimerTextSlide, the old text clipped away along the same
 * edge). The parent must be `position: relative` with the text's right padding
 * matching the swap layers' (16px). With no change the DOM is a plain span.
 * `color` (the parent's when absent) belongs to the text: the old text keeps its own while it's wiped away.
 */
export function WipeSwapText({ text, color }: { text: string; color?: string }) {
  // `id` keys the animation layer, so a change during a swap restarts it from the text then showing.
  const [swap, setSwap] = useState<{ id: number; to: string; from: string; fromColor?: string } | null>(null);
  const last = useRef({ text, color });
  const nextSwapId = useRef(0);

  // Layout effect: the swap starts before the new text is ever painted on its own.
  useLayoutEffect(() => {
    const prev = last.current;
    last.current = { text, color };
    if (prev.text !== text) {
      setSwap({ id: nextSwapId.current++, to: text, from: prev.text, fromColor: prev.color });
    }
  }, [text, color]);

  const swapping = swap !== null && swap.to === text;
  return (
    <>
      <span style={swapping ? { visibility: "hidden" } : color ? { color } : undefined}>{text}</span>
      {swapping && (
        <motion.div
          key={swap.id}
          initial="hidden"
          animate="visible"
          style={L.gapSwapLayer}
          onAnimationComplete={() => setSwap(null)}
        >
          <motion.div variants={wipedAwayUnderPitTimerWipe} style={L.gapSwapLayer}>
            <div style={L.gapSwapText}>
              <span style={{ color: swap.fromColor }}>{swap.from}</span>
            </div>
          </motion.div>
          <motion.div variants={pitTimerWipe} style={L.gapSwapLayer}>
            <motion.div variants={pitTimerTextSlide} style={L.gapSwapText}>
              <span style={{ color }}>{text}</span>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </>
  );
}
