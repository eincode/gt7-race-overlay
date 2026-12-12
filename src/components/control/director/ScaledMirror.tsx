/**
 * ScaledMirror — the Modern overlay (exactly what OBS shows) scaled uniformly
 * to fit the window at 16:9, centred and letterboxed.
 *
 * Structure (box = CANVAS_WIDTH·s × CANVAS_HEIGHT·s, centred):
 *   box
 *   ├─ canvas  2560×1440, transform: scale(s), origin 0 0 → <Modern />
 *   └─ control layer  (not scaled, same box, pointer-events: none) → children
 *
 * Controls in the layer position themselves at canvas coords × s, read via
 * `useMirrorScale()` (or the render-prop form of `children`), and opt back
 * into pointer events on their own elements. CSS transforms keep hit-testing
 * on the scaled Modern correct, so clicks fall through the layer to it.
 */
import { createContext, useContext, useEffect, useRef, useState, type ComponentProps, type ReactNode, type RefObject } from "react";
import { Modern } from "../../overlays/modern";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "../../overlays/modern/styles";
import type { OverlayData } from "../../../types";
import { cx } from "../ui";

/** Optional (opt-in) props forwarded to Modern, everything except `state`. */
export type ModernExtraProps = Omit<ComponentProps<typeof Modern>, "state">;

const MirrorScaleContext = createContext<number | null>(null);

/** Current mirror scale factor `s` (canvas px × s = screen px). Use inside ScaledMirror's children. */
export function useMirrorScale(): number {
  const s = useContext(MirrorScaleContext);
  if (s === null) throw new Error("useMirrorScale must be used inside <ScaledMirror>");
  return s;
}

function fitScale(width: number, height: number): number {
  return Math.min(width / CANVAS_WIDTH, height / CANVAS_HEIGHT);
}

/** Scale that fits the canvas into `ref`'s element (window size until it is measured). */
function useFitScale(ref: RefObject<HTMLElement | null>): number {
  const [scale, setScale] = useState(() =>
    typeof window === "undefined" ? 1 : fitScale(window.innerWidth, window.innerHeight),
  );
  useEffect(() => {
    const measure = () => {
      const el = ref.current;
      if (el && el.clientWidth > 0 && el.clientHeight > 0) setScale(fitScale(el.clientWidth, el.clientHeight));
      else setScale(fitScale(window.innerWidth, window.innerHeight));
    };
    measure();
    window.addEventListener("resize", measure);
    const observer = typeof ResizeObserver === "undefined" || !ref.current ? null : new ResizeObserver(measure);
    if (observer && ref.current) observer.observe(ref.current);
    return () => {
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [ref]);
  return scale;
}

export function ScaledMirror({
  state,
  modernProps,
  className,
  children,
}: {
  state: OverlayData;
  modernProps?: ModernExtraProps;
  /** Extra classes for the letterboxed canvas box (e.g. its background). */
  className?: string;
  /** Control layer content; a function receives the scale `s`. */
  children?: ReactNode | ((scale: number) => ReactNode);
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const scale = useFitScale(outerRef);
  const width = CANVAS_WIDTH * scale;
  const height = CANVAS_HEIGHT * scale;

  return (
    <div ref={outerRef} className="flex h-full w-full items-center justify-center overflow-hidden">
      {/* select-none: Shift+click on leaderboard rows must not start a text selection. */}
      <div className={cx("relative shrink-0 select-none overflow-hidden", className)} style={{ width, height }}>
        <div
          className="overlay-root"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: CANVAS_WIDTH,
            height: CANVAS_HEIGHT,
            overflow: "hidden",
            transform: `scale(${scale})`,
            transformOrigin: "0 0",
          }}
        >
          <Modern state={state} {...modernProps} />
        </div>

        <MirrorScaleContext.Provider value={scale}>
          <div className="pointer-events-none absolute inset-0">
            {typeof children === "function" ? children(scale) : children}
          </div>
        </MirrorScaleContext.Provider>
      </div>
    </div>
  );
}
