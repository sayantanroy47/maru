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

/** The largest count in a set of counts, without spreading the set into arguments on every frame. */
function largest(counts: Set<number>): number {
  let most = 0;
  for (const count of counts) if (count > most) most = count;
  return most;
}

export class RepeatTimers {
  /** When each named timer may next fire. */
  private readonly named = new Map<string, number>();
  /**
   * When each unnamed timer may next fire: by interval, then by the call's order
   * among the unnamed calls with that interval. Nested maps keep every pair
   * apart, where a single number would collide once intervals grow long.
   */
  private readonly unnamed = new Map<number, Map<number, number>>();
  /** Unnamed calls with each interval made so far this frame. */
  private readonly calls = new Map<number, number>();
  /** For each interval, every count of unnamed calls a frame has made with it. */
  private readonly counts = new Map<number, Set<number>>();
  private who = '';

  /** A new run begins: forget every timer. `who` names it in any doubt. */
  reset(who: string): void {
    this.named.clear();
    this.unnamed.clear();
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
      if (seen.size > 1 && largest(seen) > 1) REPEAT_DOUBTS.add(`${this.who}: unnamed every(${ms}) calls that are not all made each frame`);
    }
    this.calls.clear();
  }

  /** True when the timer for this call is due, and starts it again. Pass `live` false to count the call without firing. */
  due(ms: number, now: number, live: boolean, id?: string): boolean {
    if (id !== undefined) {
      if (!this.positive(ms) || !live) return false;
      return this.fire(this.named, id, ms, now);
    }
    // An unnamed call is counted even when it cannot fire, so the calls after it keep their place.
    const nth = this.calls.get(ms) ?? 0;
    this.calls.set(ms, nth + 1);
    if (!this.positive(ms) || !live) return false;
    let byCall = this.unnamed.get(ms);
    if (!byCall) this.unnamed.set(ms, (byCall = new Map()));
    return this.fire(byCall, nth, ms, now);
  }

  /** An interval that is not a positive finite number never comes due: `every(0)` would fire on every frame. */
  private positive(ms: number): boolean {
    return ms > 0 && Number.isFinite(ms);
  }

  private fire<K>(timers: Map<K, number>, key: K, ms: number, now: number): boolean {
    if (now < (timers.get(key) ?? -Infinity)) return false;
    timers.set(key, now + ms);
    if (this.timerCount() > MOST_TIMERS) {
      REPEAT_DOUBTS.add(`${this.who}: an unnamed every() whose interval changes from frame to frame`);
      this.forgetDue(now);
    }
    return true;
  }

  private timerCount(): number {
    let count = this.named.size;
    for (const byCall of this.unnamed.values()) count += byCall.size;
    return count;
  }

  /** Keep memory bounded all the same: timers already due can go. */
  private forgetDue(now: number): void {
    for (const [name, at] of this.named) if (at <= now) this.named.delete(name);
    for (const [ms, byCall] of this.unnamed) {
      for (const [nth, at] of byCall) if (at <= now) byCall.delete(nth);
      if (byCall.size === 0) this.unnamed.delete(ms);
    }
  }
}
