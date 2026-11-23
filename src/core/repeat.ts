/**
 * The timers behind a pastime's or a superpower's `every(ms, id?)`.
 *
 * A move often runs several repeating effects at once (smoke here, sparks
 * there), so each call keeps a timer of its own. A call that names its timer
 * (`every(90, 'sparks')`) is told apart by that name. An unnamed call is told
 * apart by its interval and by its order among unnamed calls with that
 * interval in the frame, which is right as long as the interval is fixed and
 * calls sharing an interval are not skipped on some frames and not others.
 * When that does not hold, a call can borrow another's timer, or (with an
 * interval that changes every frame) fire every frame. Such calls are noted
 * in `REPEAT_DOUBTS` so a test can insist they be named.
 */

/** Calls whose timer could not be told apart, by who made them. Read by tests; never cleared by the engine. */
export const REPEAT_DOUBTS = new Set<string>();

/** More unnamed timers than any move needs means an interval is changing from frame to frame. */
const MOST_TIMERS = 48;

export class RepeatTimers {
  /** When each timer may next fire. */
  private readonly next = new Map<string | number, number>();
  /** Unnamed calls with each interval made so far this frame. */
  private readonly calls = new Map<number, number>();
  /** For each interval, every count of unnamed calls a frame has made with it. */
  private readonly counts = new Map<number, Set<number>>();
  private who = '';

  /** A new run begins: forget every timer. `who` names it in any doubt. */
  reset(who: string): void {
    this.next.clear();
    this.calls.clear();
    this.counts.clear();
    this.who = who;
  }

  /** Call once at the start of each frame, before any `due`. */
  frame(): void {
    for (const [ms, n] of this.calls) {
      let seen = this.counts.get(ms);
      if (!seen) this.counts.set(ms, (seen = new Set()));
      seen.add(n);
      // Two or more calls share this interval, but not on every frame: they cannot be told apart.
      if (seen.size > 1 && Math.max(...seen) > 1) REPEAT_DOUBTS.add(`${this.who}: unnamed every(${ms}) calls that are not all made each frame`);
    }
    this.calls.clear();
  }

  /** True when the timer for this call is due, and starts it again. Pass `live` false to count the call without firing. */
  due(ms: number, now: number, live: boolean, id?: string): boolean {
    let key: string | number;
    if (id !== undefined) key = id;
    else {
      const nth = this.calls.get(ms) ?? 0;
      this.calls.set(ms, nth + 1);
      // Intervals are milliseconds well under a million, so this key is unique per call.
      key = nth * 1_000_000 + ms;
    }
    if (!live || now < (this.next.get(key) ?? -Infinity)) return false;
    this.next.set(key, now + ms);
    if (this.next.size > MOST_TIMERS) {
      REPEAT_DOUBTS.add(`${this.who}: an unnamed every() whose interval changes from frame to frame`);
      // Keep memory bounded all the same: timers already due can go.
      for (const [old, at] of this.next) if (at <= now) this.next.delete(old);
    }
    return true;
  }
}
