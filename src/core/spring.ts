/** A damped spring, integrated in small fixed substeps so it stays stable. */
export class Spring {
  value: number;
  velocity = 0;
  target: number;

  constructor(
    initial: number,
    public stiffness: number,
    public damping: number,
  ) {
    this.value = initial;
    this.target = initial;
  }

  step(dt: number): number {
    // Settled exactly where it was asked to be: nothing to integrate. Most
    // springs spend most frames here, so this is most of what a calm frame costs.
    if (this.velocity === 0 && this.value === this.target) return this.value;
    // No time, negative time or no time at all: hold still rather than run backwards.
    if (!(dt > 0)) return this.value;
    // At most a second of substeps: a longer step replays only its first second, so a stall cannot run the spring far ahead.
    const steps = Math.min(MAX_SUBSTEPS, Math.ceil(dt / SUBSTEP));
    const h = Math.min(dt, MAX_SUBSTEPS * SUBSTEP) / steps;
    const k = this.stiffness;
    const c = this.damping;
    const target = this.target;
    let value = this.value;
    let velocity = this.velocity;
    for (let i = 0; i < steps; i++) {
      velocity += (k * (target - value) - c * velocity) * h;
      value += velocity * h;
    }
    // Close enough to rest that no one could see the difference: land on it,
    // so the next frames cost nothing.
    if (Math.abs(target - value) < REST_DISTANCE && Math.abs(velocity) < REST_SPEED) {
      value = target;
      velocity = 0;
    }
    if (Number.isFinite(value) && Number.isFinite(velocity)) {
      this.value = value;
      this.velocity = velocity;
    } else {
      // A target or a setting that was not a number got in. Recover instead of
      // carrying NaN for ever: settle on the target if it is usable.
      this.value = Number.isFinite(target) ? target : Number.isFinite(this.value) ? this.value : 0;
      this.velocity = 0;
    }
    return this.value;
  }

  snap(): number {
    if (Number.isFinite(this.target)) this.value = this.target;
    else if (!Number.isFinite(this.value)) this.value = 0;
    this.velocity = 0;
    return this.value;
  }
}

const SUBSTEP = 1 / 240;
const MAX_SUBSTEPS = 240;
/** Far below anything drawn: a ten-thousandth of a unit, where the body is 52 across. */
const REST_DISTANCE = 1e-4;
const REST_SPEED = 1e-3;

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const smoothstep = (edge0: number, edge1: number, x: number): number => {
  // Equal edges are a step, not a division by zero.
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Sine oscillator. `t` and `period` in seconds. */
export const osc = (t: number, period: number, phase = 0): number =>
  Math.sin((t / period) * Math.PI * 2 + phase);

/** Overshoots past 1, then settles. For things that pop in. */
export const easeOutBack = (x: number): number => {
  const t = clamp(x, 0, 1) - 1;
  return 1 + 2.70158 * t * t * t + 1.70158 * t * t;
};

/** Repeatable pseudo-random number in 0..1 for an integer seed. */
export const hash = (seed: number): number => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
