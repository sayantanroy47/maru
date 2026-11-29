/**
 * Its inner life: three slow numbers that follow what has really happened,
 * and so give it a temperament that makes sense.
 *
 *   spirits  how the session has been going. Turns that finish lift it,
 *            failures drop it, and it drifts back to mildly cheerful.
 *   stress   failures, errors and long waits on the user wind it up; rest,
 *            a good turn or a bit of attention winds it down.
 *   fatigue  builds while it works, fades while it rests, fastest asleep.
 *
 * Nothing here is random and nothing is invented: every change has a cause
 * in the events the host sent. The renderer reads these to colour what it
 * does when idle, which pastime it reaches for and in what mood, and how
 * soon it nods off.
 */
import type { PastimeId, PastimeName } from './events';
import { addedPastime } from './registry';
import { smoothstep } from './spring';

/**
 * How much further apart its little idle doings (fidgets, strolls, a hum)
 * come, the longer it has been idle: lively for the first three minutes,
 * settled to a third of that by twelve, so half an hour awake with nothing
 * happening is calm company rather than constant bustle. Pastimes are the
 * highlights and keep their own schedule.
 */
export function idleCalm(idleMs: number): number {
  return 1 + 2 * smoothstep(180_000, 720_000, idleMs);
}

export interface AvatarLife {
  /** -1 crushed .. 1 delighted. */
  spirits: number;
  /** 0 calm .. 1 frazzled. */
  stress: number;
  /** 0 fresh .. 1 worn out. */
  fatigue: number;
  /** How many turns it has seen through to the end. */
  turns: number;
  /** The day (`yyyy-mm-dd`) it last said hello, so it greets once a day. */
  greeted: string | null;
}

export const NEUTRAL_LIFE: AvatarLife = { spirits: 0.1, stress: 0, fatigue: 0, turns: 0, greeted: null };

/** Where its spirits settle when nothing is happening: mildly cheerful. */
const RESTING_SPIRITS = 0.1;

/** The one word for how it is, for a label or a `data-` attribute. */
export type LifeMood = 'happy' | 'content' | 'glum' | 'stressed' | 'tired';

export function lifeMood(life: AvatarLife): LifeMood {
  if (life.stress >= 0.55) return 'stressed';
  if (life.fatigue >= 0.6) return 'tired';
  if (life.spirits <= -0.35) return 'glum';
  if (life.spirits >= 0.45) return 'happy';
  return 'content';
}

export type DayPart = 'morning' | 'day' | 'evening' | 'night';

/** `hour` is 0..24, local time. */
export function dayPart(hour: number): DayPart {
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'day';
  if (hour >= 17 && hour < 22) return 'evening';
  return 'night';
}

const finite = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;
const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/** A whole, in-range life from whatever was stored or passed in. */
export function sanitizeLife(value: unknown, base: AvatarLife = NEUTRAL_LIFE): AvatarLife {
  const from = (value && typeof value === 'object' ? value : {}) as Partial<Record<keyof AvatarLife, unknown>>;
  return {
    spirits: clamp(finite(from.spirits, base.spirits), -1, 1),
    stress: clamp(finite(from.stress, base.stress), 0, 1),
    fatigue: clamp(finite(from.fatigue, base.fatigue), 0, 1),
    turns: Math.max(0, Math.floor(finite(from.turns, base.turns))),
    // Persisted as a local date, so only a YYYY-MM-DD string is kept; anything else falls back.
    greeted: typeof from.greeted === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(from.greeted) ? from.greeted : from.greeted === null ? null : base.greeted,
  };
}

/** A copy, field by field: made every frame, so kept to one small object. */
export function copyLife(life: AvatarLife): AvatarLife {
  return { spirits: life.spirits, stress: life.stress, fatigue: life.fatigue, turns: life.turns, greeted: life.greeted };
}

/** Things that happen to it. Each is caused by an event the host sent. */
export type LifeCause =
  | 'turn_done'
  | 'turn_failed'
  | 'tool_failed'
  | 'celebrate'
  | 'pet'
  | 'dizzy'
  | 'offline'
  | 'cheered'
  | 'saddened';

/** Move toward a limit by a fraction of what is left, so nothing overshoots. */
const toward = (value: number, limit: number, fraction: number): number => value + (limit - value) * fraction;

export function feel(life: AvatarLife, cause: LifeCause): void {
  switch (cause) {
    case 'turn_done':
      life.spirits = toward(life.spirits, 1, 0.12);
      life.stress = toward(life.stress, 0, 0.15);
      life.turns += 1;
      break;
    case 'turn_failed':
      life.spirits = toward(life.spirits, -1, 0.22);
      life.stress = toward(life.stress, 1, 0.3);
      break;
    case 'tool_failed':
      life.spirits = toward(life.spirits, -1, 0.03);
      life.stress = toward(life.stress, 1, 0.07);
      break;
    case 'celebrate':
      life.spirits = toward(life.spirits, 1, 0.45);
      life.stress = toward(life.stress, 0, 0.4);
      break;
    case 'pet':
      life.spirits = toward(life.spirits, 1, 0.04);
      life.stress = toward(life.stress, 0, 0.06);
      break;
    case 'dizzy':
      life.stress = toward(life.stress, 1, 0.05);
      break;
    case 'offline':
      life.stress = toward(life.stress, 1, 0.1);
      break;
    case 'cheered':
      life.spirits = toward(life.spirits, 1, 0.06);
      break;
    case 'saddened':
      life.spirits = toward(life.spirits, -1, 0.06);
      break;
  }
}

/** What it is doing, as far as rest goes. */
export type Rest = 'busy' | 'idle' | 'asleep';

const MINUTE = 60_000;
/** The most working time one step of `passTime` may count, so a long gap does not wear it out. */
const BUSY_STEP_MAX = 5 * MINUTE;
const decay = (value: number, dt: number, halfLife: number): number => value * 0.5 ** (dt / halfLife);

/**
 * A saved life, aged by the time it was put away: closed, it was resting, so
 * tiredness and stress have faded and spirits drifted home. Used when a
 * stored life is read back after a restart.
 */
export function ageStoredLife(life: AvatarLife, awayMs: number): void {
  // A day away is as rested as it gets; a clock that went backwards ages nothing.
  passTime(life, Math.min(Math.max(0, awayMs), 24 * 60 * MINUTE), 'asleep', false);
}

/** Let time pass. `waiting` is whether it is stuck waiting on the user. */
export function passTime(life: AvatarLife, dt: number, rest: Rest, waiting: boolean): void {
  if (!(dt > 0)) return;
  // Spirits drift back to mildly cheerful, whatever it is doing.
  life.spirits = RESTING_SPIRITS + decay(life.spirits - RESTING_SPIRITS, dt, 40 * MINUTE);
  if (rest === 'busy') {
    // About an hour and a half of solid work wears it out. One step counts
    // for at most a few minutes: a laptop that slept mid-turn has not been
    // working all that while.
    life.fatigue = clamp(life.fatigue + Math.min(dt, BUSY_STEP_MAX) / (95 * MINUTE), 0, 1);
    life.stress = decay(life.stress, dt, 60 * MINUTE);
  } else {
    life.fatigue = decay(life.fatigue, dt, rest === 'asleep' ? 3 * MINUTE : 10 * MINUTE);
    life.stress = decay(life.stress, dt, rest === 'asleep' ? 4 * MINUTE : 12 * MINUTE);
  }
  // Being kept waiting frays its nerves, up to a point.
  if (waiting && life.stress < 0.6) life.stress = clamp(life.stress + dt / (25 * MINUTE), 0, 0.6);
}

/** How far a pastime eases fatigue and stress toward nothing, 0..1 each; a negative amount pushes that one up. */
export interface PastimeRest {
  fatigue?: number;
  stress?: number;
}

/**
 * What the built-in pastimes do for its inner life, besides lifting its
 * spirits when they go well and fraying it a little when they do not:
 * `rests` when one goes well, `restsBadly` when it does not, in the terms a
 * pack's pastime uses (`PackPastimeDef.rests`). A pastime not here does
 * nothing more.
 */
export const PASTIME_RESTS: Readonly<Partial<Record<PastimeName, { rests?: PastimeRest; restsBadly?: PastimeRest }>>> = {
  coffee: { rests: { fatigue: 0.3 } },
  cookie: { rests: { fatigue: 0.12 } },
  noodles: { rests: { fatigue: 0.12 } },
  meditate: { rests: { stress: 0.35 }, restsBadly: { stress: 0.1 } },
  squeeze: { rests: { stress: 0.35 }, restsBadly: { stress: 0.1 } },
  stretch: { rests: { fatigue: 0.1, stress: 0.06 }, restsBadly: { fatigue: 0.1, stress: 0.06 } },
  teeth: { rests: { fatigue: 0.1, stress: 0.06 }, restsBadly: { fatigue: 0.1, stress: 0.06 } },
  // A workout calms it and tires it, however it goes.
  workout: { rests: { stress: 0.18, fatigue: -0.06 }, restsBadly: { stress: 0.18, fatigue: -0.06 } },
  doze: { rests: { fatigue: 0.15 }, restsBadly: { fatigue: 0.15 } },
  music: { rests: { stress: 0.1 }, restsBadly: { stress: 0.1 } },
  dance: { rests: { stress: 0.1 }, restsBadly: { stress: 0.1 } },
  stargaze: { rests: { stress: 0.1 }, restsBadly: { stress: 0.1 } },
};

/** What a finished pastime does for it. `good` is whether it went well. */
export function afterPastime(life: AvatarLife, name: PastimeId, good: boolean): void {
  if (good) life.spirits = toward(life.spirits, 1, 0.04);
  else {
    life.spirits = toward(life.spirits, -1, 0.03);
    life.stress = toward(life.stress, 1, 0.02);
  }
  // What it does for its inner life besides: a built-in pastime's is in
  // PASTIME_RESTS, a pack's says for itself. When it went well, `rests`;
  // when it did not, `restsBadly`.
  const def = Object.hasOwn(PASTIME_RESTS, name) ? PASTIME_RESTS[name as PastimeName] : addedPastime(name);
  const rests = good ? def?.rests : def?.restsBadly;
  if (rests) {
    life.fatigue = restOne(life.fatigue, rests.fatigue);
    life.stress = restOne(life.stress, rests.stress);
  }
}

/** One of `PastimeDef.rests` applied: a positive amount eases `value` toward 0, a negative one pushes it toward 1. */
function restOne(value: number, amount: number | undefined): number {
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount === 0) return value;
  const fraction = Math.min(1, Math.abs(amount));
  return amount > 0 ? toward(value, 0, fraction) : toward(value, 1, fraction);
}
