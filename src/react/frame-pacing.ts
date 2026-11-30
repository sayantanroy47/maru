/**
 * When the frame loop wakes.
 *
 * The avatar draws about 60 frames a second, 30 at rest, on a display that may
 * refresh far more often, so most refreshes go by undrawn. The loop sleeps
 * through those on a timer and asks for an animation frame for the refresh it
 * will draw in. Each frame it is given that it does not draw in still costs
 * the browser a frame of its own work, so the aim is one frame asked for to
 * each frame drawn.
 *
 * Where in a refresh interval to wake depends on the browser. Chromium
 * (measured in Chrome 158, headless and in a window) answers a request made
 * part-way through an interval in one of three ways:
 *
 * - In the interval straight after a frame it gave: at once, with a frame
 *   stamped with that interval's start. There is nothing new to draw in it.
 * - In the interval after that: at the next refresh.
 * - Later than that: at once, with the frame of the interval it is in.
 *
 * So a frame wanted 2 refreshes after the last one given cannot be had without
 * a frame in between (72 frames a second on a 144 Hz display cost 144
 * callbacks). 3 refreshes after, waking in the interval before the wanted
 * refresh gets it directly. 4 or more, waking just after the wanted refresh
 * gets its frame at once.
 *
 * An engine that holds every request until the next refresh wants the loop to
 * wake in the interval before the wanted one, always. `FramePacer` wakes there
 * for a frame 2 or 3 refreshes ahead, which suits both kinds. For one further
 * ahead it starts by waking after the refresh and learns from what it is given.
 * A timer that oversleeps looks like an engine that holds requests and is
 * answered the same way: waking an interval early leaves a refresh of slack.
 */

/** How far into a refresh interval to wake: the refresh has surely begun, and its frame is still served and shown on time. */
const WAKE_AT = 0.2;
/** A frame at least this many refreshes from the wanted one came early or late. */
const OFF_BY = 0.5;
/** A frame this many refreshes ahead or fewer is woken for in the interval before it, whatever the browser. */
const ALWAYS_LEAD = 3;
/** This many late frames in a row and the loop wakes an interval early instead. */
const LATE_FRAMES_TO_LEAD = 2;
/** How long it then keeps waking early before trying the cheaper way again, doubling each time up to the limit. */
const HOLD_LEAD_MS = 10_000;
const MAX_HOLD_LEAD_MS = 60_000;
/** A shorter sleep than this is not worth a timer. */
const MIN_SLEEP_MS = 1;

/**
 * How many display refreshes there are to each drawn frame, for frames wanted
 * every `frameMs` on a display that refreshes every `vsync` ms: the nearest
 * whole number, a half going to the smaller so a display right on one (90 Hz
 * for 60 frames a second) does not change its mind with every measurement.
 */
export function refreshesPerFrame(frameMs: number, vsync: number): number {
  if (!(vsync > 0)) return 1;
  return Math.max(1, Math.floor(frameMs / vsync + 0.45));
}

/**
 * The display's refresh interval, from the gaps between frames that came back
 * to back: the mean of the gaps that agree with the middle one. A gap that
 * does not (a refresh that was skipped, a frame that came early as a page
 * starts up) is left out. The smallest gap alone reads a little short, and the
 * error is multiplied by every refresh slept through. Null when there is
 * nothing to go by.
 */
export function refreshInterval(gaps: readonly number[]): number | null {
  if (gaps.length === 0) return null;
  const sorted = [...gaps].sort((a, b) => a - b);
  const middle = sorted[sorted.length >> 1] as number;
  let sum = 0;
  let count = 0;
  for (const gap of sorted) {
    if (gap > middle * 0.8 && gap < middle * 1.2) {
      sum += gap;
      count++;
    }
  }
  return count > 0 && sum > 0 ? sum / count : null;
}

/** Further apart than this, a small error in the interval could miscount the refreshes between two stamps. */
const MAX_REFINE_REFRESHES = 40;

/**
 * A closer measure of the refresh interval, from the stamps of two frames some
 * refreshes apart. Stamps fall on refreshes, so the two are a whole number of
 * intervals apart, and a long stretch measures the interval more finely than
 * the gaps between neighbours do. Moves `vsync` half-way to what they say.
 */
export function refinedInterval(vsync: number, from: number, to: number): number {
  if (!(vsync > 0)) return vsync;
  const refreshes = Math.round((to - from) / vsync);
  if (!(refreshes >= 2 && refreshes <= MAX_REFINE_REFRESHES)) return vsync;
  return vsync + ((to - from) / refreshes - vsync) / 2;
}

export class FramePacer {
  /** For a frame more than `ALWAYS_LEAD` refreshes ahead: 0 wakes just after the wanted refresh, 1 in the interval before it. */
  private lead: 0 | 1 = 0;
  private late = 0;
  private holdMs = HOLD_LEAD_MS;
  private holdUntil = 0;
  /** The stamp of the frame the last sleep was for, and whether there is something to learn from the one that comes. */
  private wanted = 0;
  private learns = false;

  /** Whether the frame stamped `time` is one to draw in, the last drawn being stamped `last`. */
  due(time: number, last: number, frameMs: number, vsync: number): boolean {
    return time - last >= (refreshesPerFrame(frameMs, vsync) - OFF_BY) * vsync;
  }

  /**
   * How long to sleep before asking for the frame after the one drawn, stamped
   * `last`, or 0 to ask at once. `given` is the stamp of the frame in hand,
   * drawn in or not, and `now` the time as this is called, on the clock the
   * stamps are on.
   */
  sleepFor(last: number, frameMs: number, vsync: number, now: number, given: number = last): number {
    const refreshes = refreshesPerFrame(frameMs, vsync);
    if (refreshes <= 1) return 0;
    const wanted = last + refreshes * vsync;
    const ahead = Math.round((wanted - given) / vsync);
    if (ahead <= 1) return 0;
    const learns = ahead > ALWAYS_LEAD;
    const wait = wanted + (WAKE_AT - (learns ? this.lead : 1)) * vsync - now;
    if (wait < MIN_SLEEP_MS) return 0;
    this.wanted = wanted;
    this.learns = learns;
    return wait;
  }

  /** The first frame after a sleep that ran its course was stamped `time`: learn from which refresh that was. */
  woke(time: number, vsync: number, now: number): void {
    if (!this.learns || !(vsync > 0)) return;
    const off = (time - this.wanted) / vsync;
    if (this.lead === 0) {
      if (off < OFF_BY) {
        this.late = 0;
      } else if (++this.late >= LATE_FRAMES_TO_LEAD) {
        // Held for the next refresh, or the timer overslept: wake an interval early.
        this.lead = 1;
        this.late = 0;
        this.holdUntil = now + this.holdMs;
        this.holdMs = Math.min(MAX_HOLD_LEAD_MS, this.holdMs * 2);
      }
    } else if (off <= -OFF_BY && now >= this.holdUntil) {
      // Woken early and served at once, with nothing to draw: this engine serves the interval it is asked in.
      this.lead = 0;
    }
  }

  /** True while it wakes an interval early for a frame far ahead (see `woke`). */
  get leading(): boolean {
    return this.lead === 1;
  }
}
