/**
 * Where the avatar stands. The host's UI is reduced to ledges: the top edges
 * of the composer and of whatever panels are stacked above it. The avatar
 * always rides the topmost ledge at its position. When one appears under it,
 * it hops up; when one goes away, it falls to the next; when thrown, it lands
 * on whichever ledge it meets.
 *
 * Framework-free. Positions are viewport pixels, time is seconds. `x, y` is
 * the point between the avatar's feet.
 */

export interface Ledge {
  id: string;
  left: number;
  right: number;
  top: number;
}

export type WorldMode = 'perched' | 'walking' | 'windup' | 'airborne' | 'held';

export interface WorldOptions {
  /** Half the avatar's width in pixels. */
  radius: number;
  /** 0..1: where along the home ledge it lives. */
  home?: number;
  gravity?: number;
  walkSpeed?: number;
}

export interface WorldFrame {
  x: number;
  y: number;
  mode: WorldMode;
  vx: number;
  vy: number;
  facing: -1 | 1;
  /** Downward speed at the moment of landing, this step only; otherwise 0. */
  landed: number;
  /** A ledge that was not there before, this step only: the direction to it. */
  appeared: { dx: number; dy: number } | null;
  /** Set once, after the user throws or drops it somewhere new: the new home, 0..1. */
  homeChanged: number | null;
}

const WINDUP_S = 0.11;
/** How quickly the speed it is carried at follows the pointer: long enough to smooth pointer events that fall between frames. */
const HELD_SMOOTHING_S = 0.05;
/** A ledge within this many pixels is stepped onto rather than jumped to. */
const STEP_PX = 10;

export class World {
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  mode: WorldMode = 'perched';
  facing: -1 | 1 = 1;
  home: number;
  radius: number;

  private readonly gravity: number;
  private readonly walkSpeed: number;
  private ledges: Ledge[] = [];
  private homeId = '';
  private bounds = { width: 0, height: 0 };
  private ledgeId: string | null = null;
  private placed = false;
  private known = new Set<string>();
  private appeared: { dx: number; dy: number } | null = null;
  private jump: { ledgeId: string; x: number } | null = null;
  private windup = 0;
  private walkTarget: number | null = null;
  private thrown = false;
  /** Where it was at the last step while held, to tell how fast it is being carried. */
  private heldX = 0;
  private heldY = 0;
  private homeChanged: number | null = null;
  /** The ledge a body landed on inside its edge margin, while it walks in from there. */
  private landedIn: string | null = null;

  constructor(options: WorldOptions) {
    this.radius = options.radius;
    this.home = typeof options.home === 'number' && Number.isFinite(options.home) ? clamp(options.home, 0, 1) : 0.08;
    this.gravity = options.gravity !== undefined && options.gravity > 0 && Number.isFinite(options.gravity) ? options.gravity : 2600;
    this.walkSpeed = options.walkSpeed !== undefined && options.walkSpeed > 0 && Number.isFinite(options.walkSpeed) ? options.walkSpeed : 90;
  }

  /** Call every frame with the current ledges. `homeId` is the composer's. */
  setLedges(given: Ledge[], homeId: string, bounds: { width: number; height: number }): void {
    // A ledge with a side that is not a number cannot be stood on.
    const ledges = Array.isArray(given) ? given.filter(usable) : [];
    this.ledges = ledges;
    this.homeId = homeId;
    this.bounds = {
      width: Number.isFinite(bounds?.width) ? bounds.width : 0,
      height: Number.isFinite(bounds?.height) ? bounds.height : 0,
    };
    for (const ledge of ledges) {
      if (this.known.has(ledge.id)) continue;
      this.known.add(ledge.id);
      if (this.placed) {
        this.appeared = { dx: (ledge.left + ledge.right) / 2 - this.x, dy: ledge.top - this.y };
      }
    }
    for (const id of this.known) {
      if (!ledges.some((ledge) => ledge.id === id)) this.known.delete(id);
    }
  }

  step(given: number): WorldFrame {
    let landed = 0;
    // No time, or nonsense time, moves nothing; a long stall counts for a tenth of a second and the rest of it is dropped.
    const dt = given > 0 ? Math.min(given, 0.1) : 0;
    if (!this.placed) this.place();

    if (this.placed) {
      switch (this.mode) {
        case 'held':
          // Carried by the pointer: how fast, so that what it wears streams
          // behind it and the body stretches along the way, as when thrown.
          if (dt > 0) {
            const ease = 1 - Math.exp(-dt / HELD_SMOOTHING_S);
            this.vx = clamp(this.vx + ((this.x - this.heldX) / dt - this.vx) * ease, -2400, 2400);
            this.vy = clamp(this.vy + ((this.y - this.heldY) / dt - this.vy) * ease, -2400, 2400);
            this.heldX = this.x;
            this.heldY = this.y;
          }
          break;
        case 'airborne':
          landed = this.fly(dt);
          break;
        case 'windup':
          this.windup -= dt;
          if (this.windup <= 0) this.launch();
          break;
        case 'walking':
          this.walk(dt);
          this.settle();
          break;
        case 'perched':
          this.settle();
          break;
      }
    }

    // However it happened, a position that is not a number puts it back on its ledge.
    if (!Number.isFinite(this.x) || !Number.isFinite(this.y) || !Number.isFinite(this.vx) || !Number.isFinite(this.vy)) {
      this.x = 0;
      this.y = 0;
      this.vx = 0;
      this.vy = 0;
      this.mode = 'perched';
      this.jump = null;
      this.walkTarget = null;
      this.placed = false;
      this.place();
    }

    const frame: WorldFrame = {
      x: this.x,
      y: this.y,
      mode: this.mode,
      vx: this.vx,
      vy: this.vy,
      facing: this.facing,
      landed,
      appeared: this.appeared,
      homeChanged: this.homeChanged,
    };
    this.appeared = null;
    this.homeChanged = null;
    return frame;
  }

  // ── what the user and the character can do ──────────────────────────────

  grab(): void {
    this.mode = 'held';
    this.vx = 0;
    this.vy = 0;
    this.heldX = this.x;
    this.heldY = this.y;
    this.jump = null;
    this.walkTarget = null;
  }

  dragTo(x: number, y: number): void {
    if (this.mode !== 'held' || !Number.isFinite(x) || !Number.isFinite(y)) return;
    this.x = x;
    this.y = y;
  }

  /** Let go, with a velocity in pixels per second. */
  release(vx: number, vy: number): void {
    if (this.mode !== 'held') return;
    this.mode = 'airborne';
    this.vx = Number.isFinite(vx) ? clamp(vx, -2400, 2400) : 0;
    this.vy = Number.isFinite(vy) ? clamp(vy, -2400, 2400) : 0;
    this.ledgeId = null;
    this.thrown = true;
  }

  /** Stroll along the current ledge by this many pixels. */
  walkBy(dx: number): void {
    if (this.mode !== 'perched' || !Number.isFinite(dx)) return;
    this.walkTarget = this.x + dx;
    this.mode = 'walking';
  }

  /** Skip any travel and stand on the right ledge now. For reduced motion. */
  settleNow(): void {
    if (!this.placed || this.mode === 'held') return;
    const ledge = this.best(this.x) ?? this.find(this.homeId);
    if (!ledge) return;
    this.x = this.clampTo(ledge, this.walkTarget ?? this.x);
    this.y = ledge.top;
    this.vx = 0;
    this.vy = 0;
    this.mode = 'perched';
    this.ledgeId = ledge.id;
    this.jump = null;
    this.walkTarget = null;
    // Let go of without the fall: where it was dropped is home all the same.
    this.dropped(this.x);
  }

  goHome(): void {
    if (this.mode !== 'perched' && this.mode !== 'walking') return;
    const target = this.homeX();
    if (target === null || Math.abs(target - this.x) < 4) return;
    this.walkTarget = target;
    this.mode = 'walking';
  }

  // ── internals ───────────────────────────────────────────────────────────

  private inset(): number {
    return Number.isFinite(this.radius) && this.radius > 0 ? this.radius * 0.6 : 0;
  }

  private find(id: string | null): Ledge | null {
    if (id === null) return null;
    return this.ledges.find((ledge) => ledge.id === id) ?? null;
  }

  private contains(ledge: Ledge, x: number): boolean {
    const inset = Math.min(this.inset(), (ledge.right - ledge.left) / 2);
    return x >= ledge.left + inset - 0.5 && x <= ledge.right - inset + 0.5;
  }

  /** The topmost ledge under `x`. */
  private best(x: number): Ledge | null {
    let best: Ledge | null = null;
    for (const ledge of this.ledges) {
      if (!this.contains(ledge, x)) continue;
      if (!best || ledge.top < best.top) best = ledge;
    }
    return best;
  }

  private clampTo(ledge: Ledge, x: number): number {
    const inset = Math.min(this.inset(), (ledge.right - ledge.left) / 2);
    return clamp(x, ledge.left + inset, ledge.right - inset);
  }

  /** Wherever the user drops it becomes home. Does nothing unless it was let go of. */
  private dropped(standX: number): void {
    if (!this.thrown) return;
    this.thrown = false;
    const home = this.find(this.homeId);
    if (!home) return;
    const inset = Math.min(this.inset(), (home.right - home.left) / 2);
    const span = home.right - home.left - inset * 2;
    this.home = span > 0 ? clamp((standX - home.left - inset) / span, 0, 1) : 0.5;
    this.homeChanged = this.home;
  }

  private homeX(): number | null {
    const home = this.find(this.homeId);
    if (!home) return null;
    const inset = Math.min(this.inset(), (home.right - home.left) / 2);
    return home.left + inset + this.home * (home.right - home.left - inset * 2);
  }

  private place(): void {
    const x = this.homeX();
    if (x === null) return;
    const ledge = this.best(x) ?? this.find(this.homeId);
    if (!ledge) return;
    this.x = x;
    this.y = ledge.top;
    this.ledgeId = ledge.id;
    this.placed = true;
  }

  /** Stay on the right ledge while perched or walking. */
  private settle(): void {
    const current = this.find(this.ledgeId);
    // Walking in from a landing in the edge margin: still on the ledge it landed on, so do not leave it.
    const walkingIn = current !== null && this.mode === 'walking' && this.landedIn === current.id && this.x >= current.left && this.x <= current.right;
    const onCurrent = current !== null && (walkingIn || this.contains(current, this.x));
    if (onCurrent) this.y = current.top;

    const best = this.best(this.x);
    if (best && onCurrent && best.id === current.id) return;
    if (!best && walkingIn) return;

    if (best) {
      if (Math.abs(best.top - this.y) <= STEP_PX) {
        this.ledgeId = best.id;
        this.y = best.top;
        return;
      }
      this.leave(best, this.x);
      return;
    }

    // Nothing under it: head for the nearest ledge, the highest if tied.
    let nearest: Ledge | null = null;
    let distance = Infinity;
    for (const ledge of this.ledges) {
      const gap = Math.abs(this.clampTo(ledge, this.x) - this.x);
      if (gap < distance - 0.5 || (Math.abs(gap - distance) <= 0.5 && nearest && ledge.top < nearest.top)) {
        nearest = ledge;
        distance = gap;
      }
    }
    if (nearest) this.leave(nearest, this.clampTo(nearest, this.x));
    else this.drop();
  }

  /** Leave the current spot for a ledge: jump up or across, or just fall. */
  private leave(ledge: Ledge, x: number): void {
    this.walkTarget = null;
    this.facing = x < this.x ? -1 : x > this.x ? 1 : this.facing;
    const straightDown = ledge.top > this.y && Math.abs(x - this.x) < 1;
    if (straightDown) {
      // The floor went away: a tiny hang, then gravity.
      this.drop();
      this.vy = -70;
      return;
    }
    this.jump = { ledgeId: ledge.id, x };
    this.windup = WINDUP_S;
    this.mode = 'windup';
  }

  private drop(): void {
    this.mode = 'airborne';
    this.ledgeId = null;
    this.jump = null;
    this.vx = 0;
    this.vy = 0;
  }

  /** After the wind-up: a ballistic arc that lands on the target. */
  private launch(): void {
    const jump = this.jump;
    const ledge = jump ? this.find(jump.ledgeId) : null;
    if (!jump || !ledge) {
      this.drop();
      return;
    }
    const targetX = this.clampTo(ledge, jump.x);
    const rise = Math.max(26, Math.abs(ledge.top - this.y) * 0.3 + Math.abs(targetX - this.x) * 0.12);
    const apex = Math.min(this.y, ledge.top) - rise;
    const up = Math.sqrt((2 * (this.y - apex)) / this.gravity);
    const down = Math.sqrt((2 * (ledge.top - apex)) / this.gravity);
    this.vy = -this.gravity * up;
    this.vx = (targetX - this.x) / (up + down);
    this.mode = 'airborne';
    this.ledgeId = null;
  }

  private fly(dt: number): number {
    const previousY = this.y;
    this.vy += this.gravity * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.vx !== 0) this.facing = this.vx < 0 ? -1 : 1;

    // The window's sides are walls.
    if (this.bounds.width > 0) {
      if (this.x < this.radius) {
        this.x = this.radius;
        this.vx = Math.abs(this.vx) * 0.5;
      } else if (this.x > this.bounds.width - this.radius) {
        this.x = this.bounds.width - this.radius;
        this.vx = -Math.abs(this.vx) * 0.5;
      }
    }

    if (this.vy > 0) {
      let hit: Ledge | null = null;
      for (const ledge of this.ledges) {
        if (previousY > ledge.top + 0.5 || this.y < ledge.top) continue;
        if (this.x < ledge.left || this.x > ledge.right) continue;
        if (!hit || ledge.top < hit.top) hit = ledge;
      }
      if (hit) {
        const impact = this.vy;
        // Where it should stand. If it came down in the edge margin, it walks in from there rather than jumping sideways on landing.
        const standX = this.clampTo(hit, this.x);
        this.y = hit.top;
        this.vx = 0;
        this.vy = 0;
        this.mode = 'perched';
        this.ledgeId = hit.id;
        this.jump = null;
        this.dropped(standX);
        if (standX !== this.x) {
          this.landedIn = hit.id;
          this.walkTarget = standX;
          this.mode = 'walking';
        } else {
          this.landedIn = null;
        }
        return impact;
      }
    }

    // Fell out of the window: come back in from the top, above home.
    if (this.bounds.height > 0 && this.y > this.bounds.height + this.radius * 4) {
      const x = this.homeX();
      if (x !== null) this.x = x;
      this.y = -this.radius * 2;
      this.vx = 0;
      this.vy = 0;
      this.thrown = false;
    }
    return 0;
  }

  private walk(dt: number): void {
    const ledge = this.find(this.ledgeId);
    if (this.walkTarget === null || !ledge) {
      this.mode = 'perched';
      this.vx = 0;
      this.landedIn = null;
      return;
    }
    const target = this.clampTo(ledge, this.walkTarget);
    const gap = target - this.x;
    const step = this.walkSpeed * dt;
    if (Math.abs(gap) <= step) {
      this.x = target;
      this.walkTarget = null;
      this.mode = 'perched';
      this.vx = 0;
      this.landedIn = null;
      return;
    }
    this.facing = gap < 0 ? -1 : 1;
    this.vx = this.facing * this.walkSpeed;
    this.x += this.facing * step;
  }
}

function usable(ledge: Ledge): boolean {
  return (
    ledge !== null &&
    typeof ledge === 'object' &&
    Number.isFinite(ledge.left) &&
    Number.isFinite(ledge.right) &&
    Number.isFinite(ledge.top) &&
    ledge.right >= ledge.left
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
