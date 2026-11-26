import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';

/** The avatar's box on screen. The same shape the action menu uses; defined here so the menu's file stays as it is. */
type Anchor = { left: number; top: number; width: number; height: number };

export interface SpeechBubbleProps {
  /** What it says: one line, already trimmed by the engine, or an answer that may run to several. Empty while `pending`. */
  text: string;
  /**
   * Reads the avatar's box. Read as the bubble opens and then once a frame. A
   * null, or a box outside the window, hides the bubble until the avatar is back
   * in view; the speech itself is not dismissed.
   */
  getAnchor: () => Anchor | null;
  /** Reduced motion: it appears without the fade. */
  still: boolean;
  /** CSS variables carrying the avatar's colours, so a themed host gets a matching card. */
  colorStyle: CSSProperties;
  styleNonce?: string;
  /** A click on the bubble. */
  onDismiss: () => void;
  /** `muted` draws the text in a quieter colour: for the user's own words as they are heard, and for placeholders. */
  tone?: 'plain' | 'muted';
  /** How many lines show before the text is cut. Three by default. */
  lines?: number;
  /**
   * Given, the text is an answer and is read in a box `lines` high. While this
   * is true the newest words are kept in view as they arrive. Once it is false
   * the text is shown from its start, and a text too long for the box scrolls
   * with the wheel or a touch. Left out, the text is cut with an ellipsis, as a
   * `say` line always was.
   */
  follow?: boolean;
  /** A wider card, for an answer. */
  wide?: boolean;
  /** Three dots pulsing one after another in place of the text: the avatar is thinking. Still, they are an ellipsis. */
  pending?: boolean;
}

interface Place {
  left: number;
  top: number;
  /** Where the caret sits along the card, from its left edge. */
  tail: number;
  below: boolean;
}

/** Room between the top of its head and the caret's tip. */
const GAP = 10;
/** Kept this far from the window's edges. */
const EDGE = 8;
/** Where the head is in the avatar's box, and where its foot is: the same points the action menu uses. */
const HEAD = 0.16;
const FOOT = 0.95;

/** Whether any part of the box is inside the window. */
function inWindow(r: Anchor): boolean {
  return r.left + r.width > 0 && r.top + r.height > 0 && r.left < window.innerWidth && r.top < window.innerHeight;
}

/** The same to within half a pixel: nearer than that is not worth laying the bubble out again for. */
function sameBox(a: Anchor, b: Anchor): boolean {
  const near = (x: number, y: number): boolean => Math.abs(x - y) < 0.5;
  return near(a.left, b.left) && near(a.top, b.top) && near(a.width, b.width) && near(a.height, b.height);
}

/** Whether a place is the one already set, so setting it again would render nothing new. */
function samePlace(a: Place | null, b: Place): boolean {
  return a !== null && a.left === b.left && a.top === b.top && a.tail === b.tail && a.below === b.below;
}

/**
 * What the avatar says, in a small card just above its head: the host's font,
 * a quiet card with a little caret pointing at the head, in the same family as
 * the action menu. It lives in a layer of its own on the page so nothing around
 * the avatar clips it, and it follows the avatar as the page scrolls. A click
 * dismisses it. It takes no focus, and it is hidden from the accessibility tree:
 * what it says is announced through the avatar's live region instead.
 */
export function SpeechBubble({
  text,
  getAnchor,
  still,
  colorStyle,
  styleNonce,
  onDismiss,
  tone = 'plain',
  lines = 3,
  follow,
  wide = false,
  pending = false,
}: SpeechBubbleProps) {
  const box = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const readRef = useRef(getAnchor);
  readRef.current = getAnchor;
  // Where the avatar is, or null while it is out of view. It starts as null, so nothing is drawn until the box has been read.
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const visible = anchor !== null;
  const cx = anchor ? anchor.left + anchor.width / 2 : 0;
  const head = anchor ? anchor.top + anchor.height * HEAD : 0;
  const foot = anchor ? anchor.top + anchor.height * FOOT : 0;
  // A line count that is not a whole number of lines or less than one is none: the default.
  const cut = Number.isFinite(lines) && lines >= 1 ? Math.floor(lines) : 3;
  const reading = follow !== undefined;

  // Read before anything is painted, so the bubble never shows at a wrong place.
  useLayoutEffect(() => {
    const now = readRef.current();
    setAnchor(now && inWindow(now) ? now : null);
  }, []);

  // Measured and placed after every render, not only when some input changes: a card that grows (an answer
  // arriving, a change of width or of lines) is placed again before the browser paints it, so it never shows
  // at its old place. Its bottom edge stays on the head when it is above the avatar, and its top edge stays
  // under the foot when it is dropped below. A place that comes out the same is not set again, so this settles.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) {
      setPlace(null);
      return;
    }
    const { width, height } = el.getBoundingClientRect();
    const left = Math.min(window.innerWidth - EDGE - width, Math.max(EDGE, cx - width / 2));
    const above = head - GAP - height;
    const below = above < EDGE;
    const next: Place = { left, top: below ? foot + GAP : above, tail: Math.min(width - 12, Math.max(12, cx - left)), below };
    setPlace((prev) => (samePlace(prev, next) ? prev : next));
  });

  // An answer's text follows its end while it arrives, and starts from its beginning once it is whole. It is set
  // before paint, like the place. `visible` is in the list because the text is only there once the box is drawn.
  useLayoutEffect(() => {
    const el = words.current;
    if (!el || follow === undefined) return;
    el.scrollTop = follow ? el.scrollHeight : 0;
  }, [visible, text, follow]);

  // The avatar moves without the page scrolling too: it strolls, it is dragged, and after a scroll
  // it catches up with its composer a frame later. So while the bubble is up the avatar is read once a
  // frame; the bubble moves with it, and hides while it is out of view.
  useEffect(() => {
    let frame = 0;
    const follow = () => {
      frame = window.requestAnimationFrame(follow);
      const next = readRef.current();
      const seen = next && inWindow(next) ? next : null;
      setAnchor((prev) => {
        if (seen === null) return null;
        return prev !== null && sameBox(prev, seen) ? prev : seen;
      });
    };
    frame = window.requestAnimationFrame(follow);
    return () => window.cancelAnimationFrame(frame);
  }, []);

  if (typeof document === 'undefined' || anchor === null) return null;
  const dots = (
    <span className="maru-say-dots">
      <span className="maru-say-dot" />
      <span className="maru-say-dot" />
      <span className="maru-say-dot" />
    </span>
  );
  // Pressing it must not take focus from the composer, so the press is not allowed its default.
  return createPortal(
    <div
      ref={box}
      className="maru-say"
      data-still={still || undefined}
      data-below={place?.below || undefined}
      data-tone={tone === 'muted' ? 'muted' : undefined}
      data-wide={wide || undefined}
      data-pending={pending || undefined}
      data-reading={reading || undefined}
      data-follow={follow || undefined}
      aria-hidden="true"
      title="Dismiss"
      style={{
        ...colorStyle,
        left: place?.left ?? -9999,
        top: place?.top ?? -9999,
        visibility: place ? 'visible' : 'hidden',
        ['--mr-tail' as string]: `${place?.tail ?? 0}px`,
        ['--mr-say-lines' as string]: `${cut}`,
      }}
      onClick={onDismiss}
      onMouseDown={(event) => event.preventDefault()}
    >
      <style nonce={styleNonce}>{SAY_CSS}</style>
      <div ref={words} className="maru-say-text">
        {pending ? dots : text}
      </div>
    </div>,
    document.body,
  );
}

/**
 * A plain card: the host's font, a light or dark surface that follows the page's
 * `color-scheme`, a hairline border and a soft shadow. Every colour can be set from
 * outside with the `--maru-say-*` variables; unset, they take the action menu's
 * `--maru-menu-*` ones, so a host that themed the menu gets a matching bubble.
 */
const SAY_CSS = `
.maru-say {
  --mr-say-bg: var(--maru-say-bg, var(--maru-menu-bg, light-dark(#ffffff, #25272d)));
  --mr-say-fg: var(--maru-say-fg, var(--maru-menu-fg, light-dark(#1f2328, #e6e8eb)));
  --mr-say-muted: var(--maru-say-muted, var(--maru-menu-muted, light-dark(#5c6370, #a6abb6)));
  --mr-say-border: var(--maru-say-border, var(--maru-menu-border, light-dark(rgb(0 0 0 / 0.12), rgb(255 255 255 / 0.1))));
  position: fixed;
  z-index: 2147483000;
  box-sizing: border-box;
  max-width: 240px;
  padding: 6px 10px;
  background: var(--mr-say-bg);
  color: var(--mr-say-fg);
  border: 1px solid var(--mr-say-border);
  border-radius: 8px;
  box-shadow: 0 4px 14px rgb(0 0 0 / 0.14), 0 1px 2px rgb(0 0 0 / 0.08);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.35;
  cursor: pointer;
  animation: maru-say-in 0.12s ease-out;
}
.maru-say[data-below] { animation-name: maru-say-in-below; }
.maru-say[data-wide] { max-width: 300px; }
.maru-say[data-tone="muted"] { color: var(--mr-say-muted); }
/* Lines shown at most, then cut with an ellipsis. The max-height is for engines without line clamping. */
.maru-say-text {
  display: -webkit-box;
  -webkit-line-clamp: var(--mr-say-lines);
  -webkit-box-orient: vertical;
  line-clamp: var(--mr-say-lines);
  max-height: calc(var(--mr-say-lines) * 1.35em);
  overflow: hidden;
  overflow-wrap: anywhere;
}
/* An answer: the box is as many lines high as it is given and scrolls, rather than being clamped. It is not focusable. */
.maru-say[data-reading] .maru-say-text {
  display: block;
  overflow-x: hidden;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--mr-say-border) transparent;
}
.maru-say[data-pending] .maru-say-text { display: block; }
/* Three dots, one after another. Still, the dots go and an ellipsis stays. */
.maru-say-dots::after { content: ""; }
.maru-say-dot {
  display: inline-block;
  width: 0.3em;
  height: 0.3em;
  margin: 0 0.15em;
  border-radius: 50%;
  background: currentColor;
  vertical-align: middle;
  animation: maru-say-dot 1.2s ease-in-out infinite;
}
.maru-say-dot:nth-child(2) { animation-delay: 0.16s; }
.maru-say-dot:nth-child(3) { animation-delay: 0.32s; }
.maru-say[data-still] .maru-say-dot { display: none; animation: none; }
.maru-say[data-still] .maru-say-dots::after { content: "\\2026"; }
/* The caret: a small square turned on its corner, half tucked under the card, pointing at the head. */
.maru-say::after {
  content: "";
  position: absolute;
  left: calc(var(--mr-tail) - 3px);
  bottom: -4px;
  box-sizing: border-box;
  width: 6px;
  height: 6px;
  background: var(--mr-say-bg);
  border-right: 1px solid var(--mr-say-border);
  border-bottom: 1px solid var(--mr-say-border);
  transform: rotate(45deg);
}
.maru-say[data-below]::after {
  bottom: auto;
  top: -4px;
  transform: rotate(225deg);
}
@keyframes maru-say-in {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: none; }
}
@keyframes maru-say-in-below {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: none; }
}
@keyframes maru-say-dot {
  0%, 80%, 100% { opacity: 0.25; }
  40% { opacity: 1; }
}
.maru-say[data-still] { animation: none; }
@media (prefers-reduced-motion: reduce) {
  .maru-say, .maru-say[data-below] { animation: none; }
  .maru-say-dot { display: none; animation: none; }
  .maru-say-dots::after { content: "\\2026"; }
}
`;
