/**
 * The heap after a full collection, measured as this module evaluates: after
 * the superpower packs and sprites (see heap-start.ts for why it is exported).
 */
export const heapAfter = heapAfterCollection();

function heapAfterCollection(): number {
  const host = globalThis as { gc?: () => void };
  host.gc?.();
  host.gc?.();
  return process.memoryUsage().heapUsed;
}
