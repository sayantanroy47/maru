/**
 * The heap after a full collection, measured as this module evaluates.
 * bench/superpowers.ts imports it before the superpower packs, so ES module
 * order puts the mark ahead of them. The value is exported and used, because
 * the root package is `sideEffects: false` and a bare import would be dropped.
 */
export const heapBefore = heapAfterCollection();

function heapAfterCollection(): number {
  const host = globalThis as { gc?: () => void };
  host.gc?.();
  host.gc?.();
  return process.memoryUsage().heapUsed;
}
