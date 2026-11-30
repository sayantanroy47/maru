# Results

Measured on 2026-11-22 on the development machine: Windows 11, node 22.17.1,
headless Chrome on a 144 Hz display, with five other agents working in the
same folder, so absolute timings are noisy. Compare the two sides of each
cell, which were run back to back: every cell reads **before → after**.
"Before" is the original `engine.ts`, `animator.ts`, `spring.ts`, `world.ts`,
`expressions.ts`, `life.ts` and `Maru.tsx` built against the rest of the code
as it stood at the time of the run (`--swap`), so changes other people made to
the flair layer and the pastimes count equally on both sides. Reproduce with
`npm run bench` and `node bench/browser.mjs` (see README.md).

## Headline

| | before | after |
| --- | ---: | ---: |
| Main-thread time in a real browser, idle (ms per second, 144 Hz screen) | 78 | 32 |
| ... asleep | 96 | 23 |
| ... working, 8 tools and 2 subagents | 174 | 92 |
| ... powered up | 265 | 136 |
| Frames drawn per second on a 144 Hz screen: busy / idle / asleep | 144 / 140 / 144 | about 78 / 43 / 32 |
| DOM attribute writes per animation frame, busy (browser) | 79 | 41 |
| `Animator.step()`, mean over an 8-hour session (µs) | 36.0 | 17.0 |
| Garbage per frame, idle (bytes) | 23,700 | 16,900 |
| Garbage per frame, asleep / reduced motion (bytes) | 23,200 / 20,000 | 11,400 / 7,400 |
| `paintFrame()`'s own JavaScript, idle (µs) | 58 | 12 |
| `engine.tick()` garbage per call (bytes) | 641 | 54 |
| `engine.read()` garbage per call (bytes) | 1,426 | 472 |
| Heap after 8 simulated hours (MB, after a full collection) | 11.1 | 12.2; levels off at 12.4 over 24 hours |

What is left of the garbage per frame is roughly half the frame itself (a new
`Frame` with its numbers every frame, as the API promises) and half the flair
layer and pastimes, which live in other files.

## In node

### Engine

| what | throughput | cost |
| --- | ---: | ---: |
| send(), realistic mix | 1,852,003 → 2,124,402 events/s | 540 → 471 ns |
| send(), flood of stream_delta | 6,619,268 → 6,884,890 events/s | 151 → 145 ns |
| send(), flood of new tool_start | 648,508 → 920,073 events/s | 1542 → 1087 ns |
| tick(), 8 tools running |  | 335 → 291 ns |
| read(), 8 tools running |  | 358 → 218 ns |
| tick() allocation |  | 641 → 54 B/call |
| read() allocation |  | 1426 → 472 B/call |

### Animator: Animator.step() per frame

| situation | step mean µs | p50 µs | p99 µs | bytes/frame | new objects in Frame |
| --- | ---: | ---: | ---: | ---: | ---: |
| idle | 38.4 → 31.4 | 32.9 → 29.1 | 159.0 → 70.7 | 23,676 → 16,872 | 22.0 → 16.0 |
| thinking | 33.6 → 34.5 | 31.5 → 33.2 | 73.5 → 66.2 | 26,437 → 18,986 | 28.0 → 24.0 |
| working: 1 tool | 34.9 → 32.5 | 32.7 → 31.0 | 59.2 → 47.7 | 31,337 → 21,439 | 28.5 → 23.6 |
| working: 8 tools + 2 subagents | 39.7 → 34.0 | 34.7 → 32.9 | 110.2 → 64.3 | 37,061 → 23,541 | 45.0 → 44.0 |
| working: 30 tools + 8 subagents | 25.9 → 26.3 | 22.5 → 25.5 | 38.9 → 51.2 | 35,799 → 19,706 | 44.0 → 43.0 |
| needs input, waving | 35.1 → 22.4 | 28.3 → 19.1 | 131.2 → 63.7 | 22,898 → 7992 | 24.2 → 11.3 |
| powered up, working | 97.7 → 95.6 | 89.2 → 87.4 | 213.9 → 254.4 | 66,666 → 55,347 | 62.9 → 61.7 |
| celebrate | 41.7 → 47.4 | 33.7 → 37.4 | 116.5 → 192.1 | 48,083 → 27,731 | 67.6 → 63.9 |
| pastime: coffee | 35.6 → 35.0 | 32.7 → 30.3 | 79.0 → 141.9 | 28,376 → 16,227 | 26.0 → 19.2 |
| pastime: game | 31.4 → 29.8 | 29.8 → 27.2 | 51.0 → 92.7 | 25,060 → 15,374 | 26.2 → 22.2 |
| pastime: juggle | 18.7 → 29.1 | 17.4 → 23.7 | 55.2 → 153.1 | 25,294 → 14,971 | 26.9 → 22.8 |
| pastime: dance | 18.5 → 16.5 | 17.4 → 15.1 | 45.4 → 56.8 | 26,145 → 13,444 | 26.1 → 22.1 |
| pastime: bubbles | 17.8 → 14.6 | 16.5 → 13.4 | 27.3 → 67.8 | 24,531 → 11,837 | 27.4 → 20.2 |
| pastime: movie | 27.7 → 26.1 | 27.0 → 24.8 | 69.3 → 74.6 | 29,100 → 16,728 | 27.6 → 22.7 |
| pastime: cat | 30.6 → 23.2 | 29.1 → 22.1 | 71.3 → 35.9 | 22,207 → 13,961 | 25.1 → 18.3 |
| feeling: cry | 33.2 → 30.3 | 29.0 → 26.0 | 92.4 → 140.6 | 23,108 → 12,641 | 25.5 → 21.5 |
| feeling: joy | 23.3 → 18.7 | 22.6 → 17.5 | 36.5 → 52.3 | 22,516 → 11,794 | 24.7 → 20.7 |
| asleep | 27.3 → 23.5 | 26.4 → 23.0 | 48.2 → 34.9 | 23,243 → 11,355 | 25.7 → 10.8 |
| reduced motion: idle | 22.1 → 17.3 | 19.7 → 16.6 | 58.5 → 34.2 | 19,987 → 7365 | 22.0 → 7.0 |
| reduced motion: working 8 | 27.9 → 19.3 | 25.5 → 20.3 | 78.5 → 44.7 | 31,280 → 13,096 | 33.0 → 20.0 |

‡ a collection ran inside the window, so that figure is a lower bound.

### Painter: paintFrame() in node, against a counting fake DOM

| situation | mean µs | p99 µs | DOM writes/frame | of which attributes |
| --- | ---: | ---: | ---: | ---: |
| idle | 57.9 → 12.1 | 153.6 → 48.1 | 10.6 → 10.6 | 10.6 → 10.6 |
| thinking | 62.3 → 20.2 | 215.5 → 54.3 | 25.7 → 25.7 | 25.7 → 25.7 |
| working: 1 tool | 59.7 → 21.8 | 113.6 → 45.7 | 23.3 → 20.2 | 20.2 → 20.2 |
| working: 8 tools + 2 subagents | 62.7 → 38.2 | 105.9 → 97.2 | 99.3 → 79.3 | 79.0 → 79.0 |
| working: 30 tools + 8 subagents | 59.9 → 29.8 | 92.6 → 45.6 | 109.3 → 87.3 | 87.3 → 87.3 |
| needs input, waving | 54.9 → 6.1 | 104.3 → 15.8 | 5.2 → 5.2 | 5.2 → 5.2 |
| powered up, working | 119.3 → 78.3 | 245.0 → 184.6 | 153.4 → 147.8 | 103.4 → 102.9 |
| celebrate | 114.9 → 70.3 | 233.2 → 161.2 | 114.8 → 113.1 | 93.4 → 93.1 |
| pastime: coffee | 49.0 → 13.1 | 72.6 → 28.0 | 18.7 → 18.3 | 18.2 → 18.1 |
| pastime: game | 58.8 → 15.4 | 118.8 → 28.1 | 23.0 → 23.0 | 22.8 → 22.8 |
| pastime: juggle | 56.2 → 14.9 | 99.3 → 52.0 | 26.4 → 26.4 | 26.3 → 26.3 |
| pastime: dance | 43.6 → 13.8 | 87.9 → 25.7 | 29.3 → 29.1 | 29.0 → 29.0 |
| pastime: bubbles | 43.2 → 11.6 | 87.9 → 28.3 | 18.8 → 18.5 | 18.4 → 18.4 |
| pastime: movie | 42.3 → 17.1 | 73.0 → 44.6 | 26.7 → 26.4 | 25.8 → 25.7 |
| pastime: cat | 41.1 → 12.9 | 54.9 → 23.2 | 20.7 → 20.6 | 19.5 → 19.4 |
| feeling: cry | 38.1 → 13.8 | 50.8 → 41.5 | 25.0 → 24.8 | 24.9 → 24.8 |
| feeling: joy | 38.4 → 13.9 | 54.4 → 23.0 | 28.7 → 28.5 | 27.6 → 27.6 |
| asleep | 38.0 → 7.7 | 74.0 → 14.8 | 4.3 → 4.1 | 4.2 → 4.1 |
| reduced motion: idle | 31.8 → 2.7 | 44.8 → 3.1 | 0.0 → 0.0 | 0.0 → 0.0 |
| reduced motion: working 8 | 42.3 → 4.8 | 110.4 → 12.4 | 8.0 → 0.0 | 0.0 → 0.0 |

## In a real browser

Headless Chrome, production React, the avatar at 44 px, five seconds per
situation after a warm-up. "frames/s" counts animation-frame callbacks, and
"frames drawn" the share of them in which the avatar did any work. A second
paired run gave the same picture (idle 85 → 34, asleep 108 → 25, busy 147 → 83,
powered 261 → 149 ms/s). "empty" is the same page with no avatar on it.

| situation | frames/s | frames drawn | rAF ms mean | rAF ms p99 | attribute writes/frame | script ms/frame | style ms/frame | layout ms/frame | main thread ms/frame | main thread ms/s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| empty | 0 → 0 | 0.00 → 0.00 | 0.000 → 0.000 | 0.000 → 0.000 | 0.0 → 0.0 | 0.244 → 0.303 | 0.017 → 0.019 | 2.244 → 2.261 | 17.724 → 17.291 | 3.5 → 3.5 |
| idle | 141 → 81 | 0.99 → 0.53 | 0.179 → 0.090 | 0.400 → 0.300 | 6.4 → 6.2 | 0.193 → 0.112 | 0.041 → 0.031 | 0.027 → 0.019 | 0.554 → 0.402 | 78.3 → 32.4 |
| thinking | 144 → 144 | 1.00 → 0.55 | 0.287 → 0.113 | 0.600 → 0.400 | 21.6 → 12.5 | 0.296 → 0.131 | 0.112 → 0.054 | 0.047 → 0.023 | 0.851 → 0.444 | 122.6 → 63.9 |
| busy | 144 → 143 | 1.00 → 0.55 | 0.451 → 0.191 | 1.200 → 1.100 | 78.9 → 41.0 | 0.467 → 0.213 | 0.154 → 0.105 | 0.063 → 0.031 | 1.208 → 0.646 | 173.9 → 92.2 |
| powered | 144 → 144 | 1.00 → 0.54 | 0.641 → 0.247 | 1.400 → 0.700 | 104.3 → 52.0 | 0.660 → 0.268 | 0.204 → 0.096 | 0.294 → 0.200 | 1.842 → 0.947 | 265.2 → 136.2 |
| needs | 144 → 144 | 1.00 → 0.54 | 0.202 → 0.075 | 0.500 → 0.200 | 2.7 → 1.4 | 0.212 → 0.089 | 0.043 → 0.020 | 0.030 → 0.014 | 0.640 → 0.338 | 92.2 → 48.7 |
| pastime | 144 → 141 | 1.00 → 0.55 | 0.291 → 0.124 | 0.600 → 0.600 | 22.8 → 12.5 | 0.304 → 0.140 | 0.079 → 0.044 | 0.117 → 0.081 | 0.895 → 0.520 | 129.1 → 73.5 |
| asleep | 144 → 59 | 1.00 → 0.54 | 0.233 → 0.082 | 0.500 → 0.300 | 3.7 → 2.1 | 0.241 → 0.099 | 0.044 → 0.021 | 0.034 → 0.016 | 0.669 → 0.381 | 96.2 → 22.6 |

## Eight hours

864,001 frames in 15.3 s of real time; 1377 turns, 3453 tool calls (279 failed), 97 failed turns, 90 waits on the user, 127 pastimes played (18 asked for), 249 pokes, 25 feelings, 31 power-ups, 4 naps, 17031 snapshot changes. 8,907 frames checked: every number finite.

### Long run: heap

| when | heap used (MB, after a full collection) |
| --- | ---: |
| start | 9.08 → 9.22 |
| hour 1 | 11.14 → 11.36 |
| hour 2 | 11.43 → 11.72 |
| hour 3 | 11.55 → 11.79 |
| hour 4 | 11.72 → 11.97 |
| hour 5 | 11.72 → 11.97 |
| hour 6 | 10.96 → 12.08 |
| hour 7 | 10.80 → 12.14 |
| hour 8 | 11.09 → 12.20 |
| end | 11.06 → 12.17 |
| mean step µs | 36.0 → 17.0 |

### Long run: every collection the engine and animator keep (largest size seen)

| collection | first hour | middle hour | last hour | max |
| --- | ---: | ---: | ---: | ---: |
| animator.context.view.subagents | 2 | 1 | 2 | 3 |
| animator.context.view.tools | 1 | 2 | 4 | 4 |
| animator.eyeCache.left.glints | 2 | 2 | 2 | 2 |
| animator.eyeCache.out.centers | 2 | 2 | 2 | 2 |
| animator.eyeCache.out.eyes | 2 | 2 | 2 | 2 |
| animator.eyeCache.out.shine | 4 | 4 | 4 | 4 |
| animator.eyeCache.right.glints | 2 | 2 | 2 | 2 |
| animator.faceSprings | 10 | 10 | 10 | 10 |
| animator.flair.arcs | 1 | 1 | 1 | 1 |
| animator.flair.failTimes | 3 | 2 | 4 | 4 |
| animator.flair.handRig | 2 | 2 | 2 | 2 |
| animator.flair.pastimes.fired | 10 | 9 | 9 | 14 |
| animator.flair.petTimes | 1 | 1 | 1 | 1 |
| animator.lastFrame.arcs | 1 | 1 | 1 | 1 |
| animator.lastFrame.backdrop | 0 | 0 | 0 | 2 |
| animator.lastFrame.emotes | 32 | 15 | 26 | 64 |
| animator.lastFrame.held | 4 | 3 | 5 | 5 |
| animator.lastFrame.ripples | 1 | 3 | 3 | 3 |
| animator.lastFrame.subagents | 2 | 1 | 2 | 3 |
| animator.lastFrame.toolTrails | 2 | 4 | 10 | 10 |
| animator.lastFrame.tools | 1 | 2 | 5 | 5 |
| animator.lastFrame.worn | 1 | 1 | 1 | 1 |
| animator.particles | 32 | 15 | 26 | 86 |
| animator.present | 2 | 1 | 2 | 3 |
| animator.ripples | 1 | 3 | 3 | 3 |
| animator.subagentElectrons | 2 | 1 | 2 | 3 |
| animator.subagentRecords | 2 | 1 | 2 | 3 |
| animator.toolElectrons | 1 | 2 | 5 | 5 |
| animator.toolRecords | 1 | 2 | 5 | 5 |
| engine.listeners | 1 | 1 | 1 | 1 |
| engine.needs.pending | 1 | 1 | 1 | 1 |
| engine.pokes | 3 | 3 | 3 | 3 |
| engine.queue | 0 | 0 | 0 | 0 |
| engine.subagentList | 2 | 1 | 2 | 3 |
| engine.subagents | 2 | 1 | 2 | 3 |
| engine.toolList | 1 | 2 | 4 | 4 |
| engine.tools | 1 | 2 | 4 | 4 |

A 24-hour run at 10 frames a second levels off at 12.4 MB from about hour 10
(the climb in the first hours is compiled code and the benchmark's own
records), and every collection stays at the sizes it had in hour one: nothing
grows with time.

## 2026-11-29: number formatting, electrons and hands

Every number written into a path or a transform (the eyes, the body's
outline, the aura's flames, the painter's attributes) went through the
general number-to-text conversion. `src/core/format.ts` writes the same text
from whole hundredths or thousandths, about three times as fast per number
(`format.test.ts` checks it gives identical text over millions of values).
The animator also stopped making iterators and a sort's working copy for its
electrons every frame, and the hands stopped copying and sorting their jobs.
Every parity take is unchanged. "Before" is the previous commit's
`animator.ts`, `flair.ts`, `jelly.ts` and `Maru.tsx` (`--swap`); each figure
is the average of two runs on each side, run alternately.

| | before | after |
| --- | ---: | ---: |
| `paintFrame()`, idle / busy (8 tools) / celebrating (µs) | 14.2 / 35.2 / 69.0 | 10.8 / 25.4 / 49.7 |
| `paintFrame()`, every situation | | 15–36% less, the same writes |
| `Animator.step()`, powered up, median (µs) | 78.8 | 59.5 |
| `Animator.step()`, working, 8 tools (µs) | 37.9 | 35.3 |
| Garbage per frame, reduced motion working / 30 tools (bytes) | 14,845 / 14,747 | 11,824 / 12,781 |
| Real browser, main thread, idle / asleep / pastime (ms per second) | 34.6 / 43.3 / 81.1 | 32.6 / 38.4 / 68.1 |
| Real browser, script per frame, powered / pastime (ms) | 0.404 / 0.243 | 0.368 / 0.207 |

The other situations moved within the noise of this machine, which is
5–20% from one run to the next; alternating runs on single situations
(`pastime: movie`, `cat`, `dance`) showed them level or faster.

## What could not be measured

- Raster and compositing: Chrome's metrics cover script, style, layout and
  main-thread work; raster runs on other threads and is not counted.
- A 60 Hz laptop screen: this one runs at 144 Hz. At 60 Hz the busy rate stays
  at every vsync and the rest rate halves it.
- Battery, GPU, and Electron itself (same Chromium, not measured here).
- The floating, perched mode (`perch`): the browser page renders in place.
