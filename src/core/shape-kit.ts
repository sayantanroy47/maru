/**
 * Helpers for drawing sprites: path builders and the outline weight. Sprites
 * are plain path data in body units (the body is a circle of radius 26).
 */

import type { Shape } from './shapes';

/**
 * A pack of sprites, typed by its names alone. Without this the type
 * declarations carry every drawing's path data a second time, which is most
 * of their size and of no use to anyone reading them.
 */
export function spritePack<K extends string>(sprites: Record<K, readonly Shape[]>): Record<K, readonly Shape[]> {
  return sprites;
}

/** Outline weight for props and wearables: bold, like inked line art. */
export const O = 1.7;

export const r2 = (value: number): number => Math.round(value * 100) / 100;

/** Repeatable noise in 0..1, so generated shapes are the same every run. */
export const noise = (i: number, seed: number): number => {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** A star or spiky burst: `points` tips at `outer`, valleys at `inner`. */
export function star(points: number, outer: number, inner: number, turn = -90, cx = 0, cy = 0): string {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = ((turn + (i * 180) / points) * Math.PI) / 180;
    d += `${i === 0 ? 'M' : 'L'}${r2(cx + Math.cos(angle) * radius)} ${r2(cy + Math.sin(angle) * radius)}`;
  }
  return d + 'Z';
}

/** Short lines radiating from the centre, between two radii. */
export function rays(count: number, from: number, to: number): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + 0.2;
    const reach = i % 2 === 0 ? to : to * 0.86;
    d +=
      `M${r2(Math.cos(angle) * from)} ${r2(Math.sin(angle) * from)}` +
      `L${r2(Math.cos(angle) * reach)} ${r2(Math.sin(angle) * reach)}`;
  }
  return d;
}

/**
 * Manga focus lines: thin wedges pointing in at the subject from all round.
 * Two seeds give two drawings to flick between, like a hand-inked loop.
 */
export function focus(seed: number): string {
  const count = 34;
  let d = '';
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (noise(i, seed) - 0.5) * 0.14;
    const inner = 37 + noise(i, seed + 1) * 15;
    const half = 0.01 + noise(i, seed + 2) * 0.022;
    const outer = 70;
    d +=
      `M${r2(Math.cos(angle - half) * outer)} ${r2(Math.sin(angle - half) * outer)}` +
      `L${r2(Math.cos(angle) * inner)} ${r2(Math.sin(angle) * inner)}` +
      `L${r2(Math.cos(angle + half) * outer)} ${r2(Math.sin(angle + half) * outer)}Z`;
  }
  return d;
}

/** A sunburst: alternating wedges behind a triumphant character. */
export function sunburst(wedges: number, inner: number, outer: number): string {
  let d = '';
  const half = Math.PI / wedges / 2;
  for (let i = 0; i < wedges; i++) {
    const angle = (i / wedges) * Math.PI * 2;
    d +=
      `M${r2(Math.cos(angle - half * 0.35) * inner)} ${r2(Math.sin(angle - half * 0.35) * inner)}` +
      `L${r2(Math.cos(angle - half) * outer)} ${r2(Math.sin(angle - half) * outer)}` +
      `L${r2(Math.cos(angle + half) * outer)} ${r2(Math.sin(angle + half) * outer)}` +
      `L${r2(Math.cos(angle + half * 0.35) * inner)} ${r2(Math.sin(angle + half * 0.35) * inner)}Z`;
  }
  return d;
}

export const circle = (cx: number, cy: number, r: number): string =>
  `M${r2(cx - r)} ${cy}a${r} ${r} 0 1 0 ${r2(r * 2)} 0a${r} ${r} 0 1 0 ${r2(-r * 2)} 0Z`;

export const ellipse = (cx: number, cy: number, rx: number, ry: number): string =>
  `M${r2(cx - rx)} ${cy}a${rx} ${ry} 0 1 0 ${r2(rx * 2)} 0a${rx} ${ry} 0 1 0 ${r2(-rx * 2)} 0Z`;

export const hexagon = (r: number): string => star(3, r, r, 0);

/** An ellipse turned by `deg` about its centre. */
export const tilted = (cx: number, cy: number, rx: number, ry: number, deg: number): string => {
  const a = (deg * Math.PI) / 180;
  const dx = Math.cos(a) * rx;
  const dy = Math.sin(a) * rx;
  return (
    `M${r2(cx - dx)} ${r2(cy - dy)}A${rx} ${ry} ${deg} 1 0 ${r2(cx + dx)} ${r2(cy + dy)}` +
    `A${rx} ${ry} ${deg} 1 0 ${r2(cx - dx)} ${r2(cy - dy)}Z`
  );
};
