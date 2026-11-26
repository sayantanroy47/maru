import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';

/**
 * A choice in the bubble that opens over the avatar's head on a right-click.
 * The avatar adds its own (a side chat, a superpower, "More…" for your menu);
 * add yours with `MaruProps.actions`.
 */
export interface MaruAction {
  /** Unique within the menu. The built-in ones are `chat`, `superpower` and `more`. */
  id: string;
  /** The text shown, and what screen readers say. Keep it short: "Hide", "Settings…". */
  label: string;
  /** Called when it is chosen. The menu closes first. */
  onSelect: () => void;
  /** Shown greyed and skipped by the keyboard. */
  disabled?: boolean;
}

/** The avatar's box on screen. */
type Anchor = { left: number; top: number; width: number; height: number };

export interface ActionMenuProps {
  items: readonly MaruAction[];
  /** The avatar's box on screen when the menu opened. */
  anchor: Anchor;
  /**
   * Reads the avatar's box again. Given, the menu moves with the avatar as the
   * page scrolls and closes only once it is out of view; without it, any scroll
   * or resize closes the menu.
   */
  getAnchor?: () => Anchor | null;
  /** Focus the first item: it was opened from the keyboard. */
  focusFirst: boolean;
  still: boolean;
  /** CSS variables carrying the avatar's colours (for the focus ring). */
  colorStyle: CSSProperties;
  styleNonce?: string;
  /** Its accessible name: the avatar's label, so a host with several avatars can tell them apart. */
  label?: string;
  onClose: (returnFocus: boolean) => void;
}

/** Room between the top of its head and the bubble's tail. */
const GAP = 10;
/** Kept this far from the window's edges. */
const EDGE = 8;

/** Whether any part of the box is inside the window. */
function inWindow(r: Anchor): boolean {
  return r.left + r.width > 0 && r.top + r.height > 0 && r.left < window.innerWidth && r.top < window.innerHeight;
}

/** The same to within half a pixel: nearer than that is not worth laying the menu out again for. */
function sameBox(a: Anchor, b: Anchor): boolean {
  const near = (x: number, y: number): boolean => Math.abs(x - y) < 0.5;
  return near(a.left, b.left) && near(a.top, b.top) && near(a.width, b.width) && near(a.height, b.height);
}

/**
 * A small notification-style bubble just above its head: plain text choices
 * in a quiet card with a tail pointing down at it, in the host's own font.
 * It lives in a layer of its own on the page so nothing around the avatar
 * clips it, follows the avatar as the page scrolls, closes on a choice, Escape,
 * a click anywhere else, a window blur, or once the avatar is out of view, and
 * is a proper menu to the keyboard and to screen readers.
 */
export function ActionMenu({ items, anchor, getAnchor, focusFirst, still, colorStyle, styleNonce, label = 'Maru', onClose }: ActionMenuProps) {
  const box = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const anchorRef = useRef(getAnchor);
  anchorRef.current = getAnchor;
  // Where the avatar is now, when the menu follows it; until then, where it was when the menu opened.
  const [tracked, setTracked] = useState<Anchor>(anchor);
  const shown = getAnchor ? tracked : anchor;
  const cx = shown.left + shown.width / 2;
  // The body sits low in its box; its head is about a sixth of the way down.
  const head = shown.top + shown.height * 0.16;
  const foot = shown.top + shown.height * 0.95;
  const [place, setPlace] = useState<{ left: number; top: number; tail: number; below: boolean } | null>(null);
  // Set once the first item has taken focus, so a move of the menu does not take focus back from the item the user reached.
  const focusedFirst = useRef(false);

  // Measured once it is drawn, then placed: centred over the head, kept on screen,
  // and dropped below the avatar when there is no room above.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const left = Math.min(vw - EDGE - width, Math.max(EDGE, cx - width / 2));
    const above = head - GAP - height;
    const below = above < EDGE;
    setPlace({ left, top: below ? foot + GAP : above, tail: Math.min(width - 14, Math.max(14, cx - left)), below });
  }, [cx, head, foot, items.length]);

  useLayoutEffect(() => {
    if (!focusFirst || !place || focusedFirst.current) return;
    focusedFirst.current = true;
    buttons.current.find((button) => button && !button.disabled)?.focus();
  }, [focusFirst, place]);

  useEffect(() => {
    // Focus inside the menu when it closes for a reason other than a choice: it goes back to the avatar.
    const holdsFocus = () => box.current?.contains(document.activeElement) ?? false;
    const away = (event: Event) => {
      if (box.current && event.target instanceof Node && box.current.contains(event.target)) return;
      closeRef.current(false);
    };
    const gone = () => closeRef.current(holdsFocus());
    // The avatar moves without the page scrolling too: it strolls, it is dragged, and after a
    // scroll it catches up with its composer a frame or more later. So while the menu is open the
    // avatar is read once a frame, and the menu moves with it or, once it is out of view, closes.
    const follows = anchorRef.current !== undefined;
    let frame = 0;
    let closed = false;
    const follow = () => {
      frame = window.requestAnimationFrame(follow);
      if (closed) return;
      const next = anchorRef.current?.() ?? null;
      if (next && inWindow(next)) setTracked((prev) => (sameBox(prev, next) ? prev : next));
      else {
        closed = true;
        closeRef.current(holdsFocus());
      }
    };
    // Capture, so a click that the host stops still closes the menu.
    document.addEventListener('pointerdown', away, true);
    window.addEventListener('blur', gone);
    if (follows) frame = window.requestAnimationFrame(follow);
    else {
      // Nothing to follow: a menu left where the avatar was would be wrong, so it closes.
      window.addEventListener('resize', gone);
      window.addEventListener('scroll', gone, true);
    }
    return () => {
      document.removeEventListener('pointerdown', away, true);
      window.removeEventListener('blur', gone);
      window.removeEventListener('resize', gone);
      window.removeEventListener('scroll', gone, true);
      window.cancelAnimationFrame(frame);
    };
  }, []);

  const n = items.length;
  const move = (from: number, by: number) => {
    for (let k = 1; k <= n; k++) {
      const i = (((from + by * k) % n) + n) % n;
      if (!items[i]?.disabled) {
        buttons.current[i]?.focus();
        return;
      }
    }
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const at = buttons.current.findIndex((button) => button === document.activeElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose(true);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(at < 0 ? -1 : at, 1);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      move(at < 0 ? 0 : at, -1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      move(-1, 1);
    } else if (event.key === 'End') {
      event.preventDefault();
      move(0, -1);
    } else if (event.key === 'Tab') {
      // A menu is one stop: Tab leaves it.
      onClose(false);
    }
  };

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      ref={box}
      className="maru-menu"
      data-still={still || undefined}
      data-below={place?.below || undefined}
      role="menu"
      aria-orientation="vertical"
      aria-label={label}
      style={{
        ...colorStyle,
        left: place?.left ?? -9999,
        top: place?.top ?? -9999,
        visibility: place ? 'visible' : 'hidden',
        ['--mr-tail' as string]: `${place?.tail ?? 0}px`,
      }}
      onKeyDown={onKeyDown}
      onContextMenu={(event) => event.preventDefault()}
    >
      <style nonce={styleNonce}>{MENU_CSS}</style>
      {items.map((item, i) => (
        <button
          key={item.id}
          ref={(el) => {
            buttons.current[i] = el;
          }}
          type="button"
          role="menuitem"
          className="maru-menu-item"
          disabled={item.disabled}
          tabIndex={-1}
          data-action={item.id}
          onClick={() => {
            onClose(false);
            item.onSelect();
          }}
        >
          {item.label}
        </button>
      ))}
    </div>,
    document.body,
  );
}

/**
 * Quiet and neutral: the host's font, a light or dark card that follows the
 * page's \`color-scheme\` (light unless the page declares dark), a hairline border and a soft shadow. Every colour can
 * be set from outside with the `--maru-menu-*` variables.
 */
const MENU_CSS = `
.maru-menu {
  --mr-menu-bg: var(--maru-menu-bg, light-dark(#ffffff, #25272d));
  --mr-menu-fg: var(--maru-menu-fg, light-dark(#1f2328, #e6e8eb));
  --mr-menu-muted: var(--maru-menu-muted, light-dark(#8b9099, #7c818b));
  --mr-menu-border: var(--maru-menu-border, light-dark(rgb(0 0 0 / 0.12), rgb(255 255 255 / 0.1)));
  --mr-menu-hover: var(--maru-menu-hover, light-dark(rgb(0 0 0 / 0.06), rgb(255 255 255 / 0.08)));
  --mr-menu-focus: var(--maru-menu-focus, var(--maru-body, #4f6ef7));
  position: fixed;
  z-index: 2147483000;
  display: flex;
  flex-direction: column;
  min-width: 140px;
  max-width: 260px;
  padding: 4px;
  background: var(--mr-menu-bg);
  color: var(--mr-menu-fg);
  border: 1px solid var(--mr-menu-border);
  border-radius: 10px;
  box-shadow: 0 6px 20px rgb(0 0 0 / 0.18), 0 1px 3px rgb(0 0 0 / 0.1);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.35;
  animation: maru-menu-in 0.12s ease-out;
  transform-origin: var(--mr-tail) 100%;
}
.maru-menu[data-below] { transform-origin: var(--mr-tail) 0; }
/* The tail: a small square turned on its corner, half tucked under the card. */
.maru-menu::after {
  content: "";
  position: absolute;
  left: calc(var(--mr-tail) - 5px);
  bottom: -6px;
  width: 10px;
  height: 10px;
  background: var(--mr-menu-bg);
  border-right: 1px solid var(--mr-menu-border);
  border-bottom: 1px solid var(--mr-menu-border);
  transform: rotate(45deg);
}
.maru-menu[data-below]::after {
  bottom: auto;
  top: -6px;
  transform: rotate(225deg);
}
.maru-menu-item {
  all: unset;
  box-sizing: border-box;
  display: block;
  width: 100%;
  padding: 6px 12px;
  border-radius: 6px;
  color: inherit;
  font: inherit;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
}
.maru-menu-item:hover:not(:disabled) { background: var(--mr-menu-hover); }
.maru-menu-item:focus-visible { background: var(--mr-menu-hover); outline: 2px solid var(--mr-menu-focus); outline-offset: -2px; }
.maru-menu-item:disabled { color: var(--mr-menu-muted); cursor: default; }
@keyframes maru-menu-in {
  from { opacity: 0; transform: translateY(4px) scale(0.98); }
  to { opacity: 1; transform: none; }
}
.maru-menu[data-below] { animation-name: maru-menu-in-below; }
@keyframes maru-menu-in-below {
  from { opacity: 0; transform: translateY(-4px) scale(0.98); }
  to { opacity: 1; transform: none; }
}
.maru-menu[data-still] { animation: none; }
@media (prefers-reduced-motion: reduce) {
  .maru-menu, .maru-menu[data-below] { animation: none; }
}
`;
