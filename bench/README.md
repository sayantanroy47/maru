# Benchmarks

Numbers for the engine, the animator and the renderer, so a change that makes
them slower, hungrier or leakier shows up as a number rather than a feeling.
The latest results, before and after the performance work, are in
[RESULTS.md](RESULTS.md).

## In node: `npm run bench`

```
npm run bench                                   everything (about two minutes)
npm run bench -- --only engine,animator,alloc,paint
npm run bench -- --only long --hours 1 --fps 30
npm run bench -- --json out.json                save the numbers
npm run bench -- --compare bench/baseline.json  print each number as "before → after"
npm run bench -- --swap <dir>                   build with the files in <dir> in place of
                                                the source files of the same name
npm run bench -- --profile "idle"               where the time and garbage go, by function,
                                                for one situation (names as in sim.ts)
```

`run.mjs` bundles `bench.ts` with the bundler already installed (rolldown) and
runs it under `node --expose-gc` with a 64 MB young generation, so that no
collection lands inside an allocation measurement (the table marks any figure
where one did with ‡). Sections:

- **Engine**: `send()` throughput for a realistic mix of whole turns, for a
  flood of stream deltas and for a flood of new tool calls; the cost of
  `tick()` and `read()`, and what each allocates.
- **Animator**: `Animator.step()` per frame (mean, p50, p99) in each situation
  in `sim.ts`: idle, thinking, working with 1, 8 and 30 tools, waving while it
  waits on the user, powered up, celebrating, several pastimes, two feelings,
  asleep, and reduced motion. Allocation is the heap's growth over the
  situation's frames between forced collections; "new objects in Frame" counts
  objects in each frame that were not in the frame before.
- **Painter**: `paintFrame()` (exported from `src/react/Maru.tsx` for this)
  against a fake DOM that counts every write (`fake-dom.ts`). This is the
  renderer's own JavaScript and its write count; it says nothing about what the
  browser then spends on style, layout and paint.
- **Long run**: eight simulated hours of a working day on an accelerated clock
  (turns, tool calls, failures, waits on the user, play, feelings, power-ups,
  pastimes, naps), checking every frame's numbers now and then, the heap after
  a full collection each hour, and the largest size of every array, map and set
  the engine and animator keep, hour by hour.

`sim.ts` is shared with `src/core/perf.test.ts`, which holds generous budgets
that fail on a real regression.

## In a real browser: `node bench/browser.mjs`

```
node bench/browser.mjs [--seconds 4] [--size 44] [--only idle,busy] [--swap <dir>] [--json out.json] [--compare old.json]
```

Builds `perf.html` with production React, serves it on a free port, and runs
each situation for a few seconds in headless Chrome (or Edge; `LOOK_BROWSER`
picks another Chromium). The page times every animation-frame callback and
counts attribute writes; the script reads Chrome's own performance metrics
(script, style, layout, and all main-thread work) over the same window.
`empty` is the page with no avatar at all, as a floor. Main thread ms/s is the
number that matters for a laptop: divide by ten for the share of one core.

Headless Chrome follows the display's refresh rate, so on a 144 Hz screen
frames/s reads about 144 before pacing; the numbers are per frame and per
second so either can be compared.

## Comparing two versions

Copy the files you are about to change into a folder first; afterwards
`--swap <that folder>` builds the old versions against everything else as it
stands now, which keeps other changes out of the comparison:

```
npm run bench -- --swap ../old --json before.json
npm run bench -- --compare before.json
```
