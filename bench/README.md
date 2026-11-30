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

## Superpowers: `node bench/run.mjs --superpowers` and `node bench/superpowers-browser.mjs`

The special moves (`behavior.superpowers`, 160 of them in `src/core/superpowers/`)
cost two things to measure, so there are two scripts for them.

```
node bench/run.mjs --superpowers                 every move, back to back, in node (about 20 s)
node bench/run.mjs --superpowers --only a,b      just these
node bench/run.mjs --superpowers --json out.json save every number, one entry per move
node bench/superpowers-browser.mjs               every move in headless Chrome (about 20 minutes)
node bench/superpowers-browser.mjs --only a,b --tail 2 --seconds 3   a quick check
```

`superpowers.ts` plays each move in one avatar as the animator would see it,
after an idle baseline, and reports: the module load's heap (measured by
evaluation order, so the packs and sprites are counted once), the animator and
painter cost per frame (mean, p95, p99, max), DOM writes, garbage per frame, the
ten costliest moves by mean and by p95, the heap before and after the whole
sequence, and whether any collection the animator keeps grows from the first
third of the moves to the last. Every run prints a fingerprint of the source it
measured (`bench/source-fingerprint.mjs`), because the packs are edited while
they are being tuned.

`superpowers-browser.mjs` builds `bench/superpowers.html` and runs three things,
each in a browser of its own (heap readings drift upwards when pages follow one
another in one browser): the avatar idle with superpowers off; idle with them
on but nothing played; and every move once, back to back, then an idle tail.
Chrome's own metrics are read at every move boundary, so each move has its own
main-thread time per frame (script, style, layout), the DOM nodes it puts on the
page and its writes. The avatar's own JavaScript per frame (mean, p95) is timed
in the page. Headless Chrome follows the display, so on a 144 Hz screen the moves
run at about 144 frames a second.

### Is it a leak? `node bench/run.mjs --superpowers-leak --passes 16`

Plays every move back to back, `--passes` times over, keeping nothing per frame, and collects the heap after each pass, with a count of the drawing's elements and attributes. Growth in the first pass is the moves' code being compiled and their drawings built the first time; growth that never stops would be a leak. On 2026-11-23 the first pass added 14.7 MB, passes 2 to 7 added 1.2 to 3.8 MB each, and from pass 8 it stayed between 55 and 57 MB. The drawing stayed at about 410 elements throughout. A heap-snapshot diff of passes 2 and 4 put almost all of the growth in V8's compiled code (re-optimised functions and their deopt data) and about 3 KB in objects: the JIT settling, not something the avatar keeps. Set `MARU_SNAP=<path prefix>` to write a heap snapshot after each pass.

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

## Every thread, and the frames: `node bench/trace.mjs`

```
node bench/trace.mjs [--only idle,busy] [--seconds 3] [--size 44] [--css "<rules>"] [--swap <dir>] [--window] [--label name] [--top 12] [--json out.json] [--raw <prefix>]
```

`browser.mjs` reads the main thread only. This records a DevTools trace of the
same page and adds up each event's own time by thread, so the compositor and
the GPU process are counted too: for a small avatar they do more than the main
thread does. It prints, in ms of CPU per second:

- the CPU each kind of process used (the page's renderer, the GPU process, the
  browser), as the browser counts it, over a stretch with no trace running.
  This is the figure to quote: tracing adds work of its own, and the rest of
  the report is measured while it runs;
- the main thread split into script, style, layout, paint and the rest;
- every thread of the page's renderer and of the GPU process;
- the costliest events on each thread (`--top`).

And for the frames, per second: animation-frame callbacks, how many of those
drew, main-thread commits, frames handed to the display, and how evenly those
came (the usual gap, the 95th-percentile gap, and the share half as long again
as usual). Callbacks beyond the frames drawn are ones the frame loop had no use
for; `src/react/frame-pacing.ts` says which of them a browser makes unavoidable.

`--window` measures in a real Chrome window instead of headless, which is how
an Electron app draws: on the graphics card, through the system compositor.
The window opens on screen for the run. Measure there before deciding
anything about frame rates: headless Chrome draws in software and its pipeline
keeps different hours. In a window, Chromium keeps its whole pipeline awake for
a few refreshes after every frame (the Viz compositor begins about four frames
for each one the page draws at rest), so above about 36 frames a second on
144 Hz it is awake at every refresh. Busy at 48 frames a second instead of 72
cost the same, and Viz began more frames, not fewer. At rest, where frames are
far apart, each one dropped counts. The JSON has how often each trace event ran
on each thread (`often`), which shows how many refreshes each stage of the
pipeline woke for.

Two things used to swamp a window's figures, and the script now keeps both
out. A pointer passing over the window is input the page handles at every
refresh, with a frame for the display at each, which costs more than a resting
avatar does: the page ignores input while it is measured
(`Input.setIgnoreInputEvents`). And a fresh profile spends its first seconds
fetching components and starting extensions, hundreds of ms a second in the
browser and network processes: the script turns those services off, as an
Electron app has none, and waits for the browser to settle before the first
situation. With either let in, the same page read up to twice as high, and
varied from run to run far more.

`--raw <prefix>` also writes each situation's trace to `<prefix>-<situation>.json`,
with the stacks that installed each timer and asked for each frame, for
DevTools' Performance panel or ui.perfetto.dev.

`--css` adds a style sheet before measuring, to switch an effect off and see
what it cost. The first situation measured runs high, so `empty` goes first.
Runs differ by 5–20%, and a situation with random behaviour (idle) by more:
compare by alternating `--swap <old files>` runs with runs of the working tree,
three of each.

## Comparing two versions

Copy the files you are about to change into a folder first; afterwards
`--swap <that folder>` builds the old versions against everything else as it
stands now, which keeps other changes out of the comparison:

```
npm run bench -- --swap ../old --json before.json
npm run bench -- --compare before.json
```
