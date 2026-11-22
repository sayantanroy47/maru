# maru-buddy

A small companion for an AI agent's composer, drawn and animated in the language of manga and anime. Maru (丸, "round") is a flat-shaded round body with big glossy eyes: each running tool call is a dot circling it, each subagent a larger satellite on an outer ring. It never speaks; it acts everything out with oversized props, focus lines, impact flashes, lettered sound effects and a great deal of body language.

**It mirrors the agent honestly.** One state at a time, driven only by the events you send: thinking, working with the right prop in hand, stalled when nothing is arriving, pleading when it needs you, crushed when a turn fails.

**It has a life of its own.** How the session has been going moves three slow numbers: its spirits, its stress and its tiredness. They colour how it idles, and decide which of 39 pastimes it reaches for and how each one turns out, 157 ways in all: a coffee that is perfect or scalding, a game it wins, loses or rage-quits, popcorn spilled in the dark. Each ends on one of several feelings that fit, so spilled popcorn is tears one day and a huff the next. It knows morning from night, says hello once a day, and sleeps under a moon.

**It stands on your UI.** It rides the top of whatever panels and notifications are stacked above the composer, hops up when one appears, falls when one goes, strolls along the edge, and can be dragged or thrown.

**It is a library**: a framework-free TypeScript core, a React component, and a settings panel, with colours, proportions, shading, behaviour and every emote configurable.

Status: prototype. It runs in the playground and installs cleanly into another project; it has not yet been wired into a real harness.

## Try it

```
npm install
npm run dev      # playground at http://localhost:5183
npm test         # engine and animator unit tests
npm run build    # library build into dist/
```

The playground has a mock composer with a scripted session, a button for every event, a **Customize** panel for every option (it prints the props to copy), a wardrobe, and a gallery holding every state at a readable size. `#art` is an art board: every drawing on its own, large, which is how the art gets judged and redrawn.

Two more tools, for working on it:

```
npm run bench                                    # speed, garbage per frame, an eight-hour run: see bench/README.md
node tools/look.mjs "pastime=game&version=ragequit&feeling=angry&at=0.2,0.5,0.8,1.07" out.png
```

`tools/look.mjs` photographs the playground's `#look` page with a headless browser (the dev server has to be running). The page freezes each avatar on a clock of its own at exactly the moment asked for, so a drawing, a moment of a pastime (`at` is the fraction of its length; past 1 is the feeling after it), a feeling (`feeling=sulk&at=300,900,1500`) or a wearable (`wear=beanie,scope&state=working&hour=23`) can be judged from a picture in about two seconds. [playground/Look.tsx](playground/Look.tsx) lists every option.

## Install it elsewhere

```
npm pack                                  # builds, then writes maru-buddy-0.1.0.tgz
npm install ../maru-buddy/maru-buddy-0.1.0.tgz
```

`package.json` is marked `private` so it cannot be published to the public registry by accident. To publish to an internal registry, remove that flag and add `publishConfig.registry`.

It needs React and React DOM 18 or later. It ships ES modules with type declarations, about 41 kB gzipped, and has no other dependencies. The shading uses CSS `color-mix()`, which Electron's Chromium supports.

## Use it

```tsx
import { Maru, useAvatarEngine } from 'maru-buddy';

function Composer() {
  const avatar = useAvatarEngine();

  // In your own event handlers:
  //   avatar.send({ type: 'message_sent' });
  //   avatar.send({ type: 'tool_start', id: call.id, kind: 'shell' });
  //   avatar.send({ type: 'tool_end', id: call.id, ok: result.ok });
  //   avatar.send({ type: 'needs_input', reason: 'approval' });

  return (
    <Maru
      engine={avatar}
      size={settings.avatarSize}        // 'small' | 'medium' | 'large' | pixels
      palette="classic"
      look={{ wearable: settings.avatarWearable }}
      behavior={{ attention: settings.avatarLoudness }}
      perch={{
        home: composerRef,               // the composer element
        stack: panelStackRef,            // element whose children are the panels above it
        align: settings.avatarAlign,
        onAlignChange: saveAvatarAlign,  // the user dragged it somewhere new
      }}
      attentionTarget={approveButtonRef} // it looks between this and the user when blocked
      onSideChat={openSideChat}          // double-click, or Enter when focused
      onOpenMenu={openAvatarMenu}        // right-click
    />
  );
}
```

## Wiring it into a harness

**[INTEGRATION.md](INTEGRATION.md) is the step-by-step procedure**, written so an agent can follow it: survey the harness, write the bridge, mount the component, verify, with a symptom-to-cause table and a definition of done. What follows here is the summary.

The avatar has one input, `avatar.send(event)`. Everything it shows follows from the events it is sent, so the integration is one function that listens to your harness and translates. [examples/bridge.ts](examples/bridge.ts) is a complete version, [examples/bridge.test.ts](examples/bridge.test.ts) tests it without a browser, and [examples/Composer.tsx](examples/Composer.tsx) mounts it; the mapping is:

| When your harness... | Send |
|---|---|
| sees a keystroke in the composer | `user_typing` |
| submits the user's message | `message_sent` |
| starts / stops reasoning | `thinking_start` / `thinking_end` |
| receives any reasoning or tool output | `activity` |
| starts / receives / ends response text | `stream_start` / `stream_delta` / `stream_end` |
| starts a tool | `tool_start {id, kind, prop}`, from your tool table: `tools.look(name)` |
| gets output from a running tool | `tool_progress {id}` |
| finishes a tool | `tool_end {id, ok}` |
| starts / finishes a subagent | `subagent_start {id}` / `subagent_end {id, ok}` |
| needs approval or asks a question | `needs_input {reason, id}`, then `input_resolved {id}`. With ids, it stays blocked until every request is answered |
| ends the turn | `turn_done`, `turn_failed`, or `turn_stopped` when the user cancelled: no celebration, no despair |
| compacts context | `compact_start` / `compact_end` |
| loses / regains the network, or is rate limited | `offline` / `online` |
| hits a real milestone (tests green, PR merged) | `celebrate` |
| turns max-effort mode on / off | `power_up` / `power_down`, or the `powered` prop |
| loses window focus | `sleep` |
| starts a new session | `reset` |

**Say what your tools are; nothing is guessed.** Declare each tool once, and the declaration is checked when it is made:

```ts
import { defineTools } from 'maru-buddy/core';

const tools = defineTools(
  {
    read_file: { kind: 'read' },
    search_code: { kind: 'search', failureIsNormal: true },   // no matches is not a failure
    run_tests: { kind: 'shell', prop: 'flask' },               // a prop of your own
  },
  { props: MY_PROPS, onUnknown: (name) => log.warn(`avatar: undeclared tool ${name}`) },
);

const { kind, prop } = tools.look(toolName);
avatar.send({ type: 'tool_start', id, kind, prop });
```

A tool that is not in the table is shown plainly (kind `other`, no prop) and reported once through `onUnknown`, so a new tool gets noticed and declared instead of silently mis-drawn. A kind that does not exist, or a prop that is not in your registry, is reported when the table is defined (`tools.problems`; `strict: true` throws).

**On the Copilot SDK** (`@microsoft/copilot-sdk`): [examples/copilot-bridge.ts](examples/copilot-bridge.ts) is the bridge already written: `connectCopilotSession(session, avatar, { tools })`. For a tool you have not declared it uses only what the SDK itself states (its shell tool, its read-only flag). [examples/copilot-bridge.check.ts](examples/copilot-bridge.check.ts) is a type check that fails if an SDK upgrade renames an event or field the bridge relies on. See "Step 3, on the Copilot SDK" in the guide.

Three habits make it work well:

1. **Send the heartbeats.** `activity`, `stream_delta` and `tool_progress` drive how lively it is. Without them it looks stalled, which is correct when nothing is arriving and wrong when you simply did not forward it.
2. **Declare your tools.** The kind picks the prop and the eye behaviour; the table is the one place that says so.
3. **Do not manage its state yourself.** Send facts as they happen, in any order and at any rate. The engine decides what to show: it debounces fast tool calls, keeps "needs you" on top, and never shows idle in the middle of a turn.

### Feelings

Most feelings need nothing from you: they follow from the agent's events.

| Feeling | Comes from |
|---|---|
| Pleased, clapping | `turn_done` |
| Full celebration | `celebrate` |
| Despair, tears | `turn_failed` |
| A wince; annoyed if it happens twice | `tool_end` with `ok: false` |
| Pleading, waving | `needs_input` |
| Bored | the agent busy for `boredAfterMs` with nothing arriving; never from a run that stays busy |
| Sleepy, asleep | no activity for `sleepAfterMs` |
| Startled | waking, or something appearing in the UI beside it |

For anything the agent's own events cannot say, act a feeling out on demand:

```ts
avatar.send({ type: 'express', emotion: 'love' });            // the user gave a thumbs up
avatar.send({ type: 'express', emotion: 'proud', ms: 3000 }); // held for three seconds
```

There are thirty feelings (`EMOTIONS` exports the list): `joy`, `laugh`, `love`, `proud`, `determined`, `greet`, `yes`, `no`, `shock`, `confused`, `nervous`, `embarrassed`, `sad`, `cry`, `angry`, `sleepy`, `relieved`, `smug`, `curious`, `bored`, `awe`, `disgust`, `mischief`, `grateful`, `excited`, `scared`, `sulk`, `shy`, `exhausted`, `panic`. A sulk comes with its own rain cloud, boredom with a tumbleweed, exhaustion with its soul drifting off. Each has its own face, body language, marks and lettering, lasts one to three seconds, and then the avatar goes back to mirroring the agent. A feeling plays over whatever the agent is doing but never over a failure or "needs you", which matter more. Good uses: `greet` when a session opens, `love` or `sad` on feedback, `shock` on a surprising result, `determined` when the user asks for another attempt, `confused` when a request is ambiguous.

## Standing on your UI

Pass `perch` and the avatar renders in its own fixed layer on `document.body` and positions itself. Every frame it reads the rectangles of `home` (the composer), the direct children of `stack`, and any extra `ledges`, and stands on the topmost one under it.

- **A panel appears over it**: it crouches, hops up and lands with a squash and a puff of dust. A panel that grows from nothing is simply ridden up.
- **The panel goes away**: it hangs for an instant, then falls to the next ledge.
- **Something appears beside it**: it stays put and glances over, startled.
- **Idle**: it strolls along its ledge now and then (`behavior.roam`), and walks back to its spot when work starts or it falls asleep.
- **Dragged**: it hangs from the pointer. Dropped, it falls onto whatever ledge is below; thrown, it flies, bounces off the window's sides and lands dizzy. Wherever it lands becomes its new spot, reported through `onAlignChange`. Thrown out of the window, it drops back in from the top.
- **Reduced motion**: it moves to the right ledge without any travel.

Ledges narrower than the avatar, or less than 2 px tall, are ignored. The layer's `z-index` defaults to 40 (`perch.zIndex`).

Without `perch` it renders in place and you position it yourself; it then stays where you put it. Rings, props and symbols paint outside the `size` box either way.

The package knows nothing about the harness. `maru-buddy/core` is the framework-free part (engine, animator, config) for a different renderer.

## Props for your own tools

The six tool kinds each have a built-in prop. For a tool of your own you can draw one, say how it is held and how it moves, and name it when the tool starts:

```tsx
import { Maru, defineProps } from 'maru-buddy';

// Once, outside the component.
const props = defineProps({
  flask: {
    shapes: [{ d: 'M-4 -17V-6L-13 12H13L4 -6V-17Z', fill: 'glass', stroke: 'outline', width: 1.7 }],
    motion: 'shake',
    emits: 'dot',
  },
});

<Maru engine={avatar} customProps={props} />;

avatar.send({ type: 'tool_start', id, kind: 'shell', prop: 'flask' });
```

| Field | Default | What it does |
|---|---|---|
| `shapes` | required | The drawing: SVG path data, back to front. Each shape has `d` and `fill` and/or `stroke` with `width`, and optional `opacity`. Colours are the avatar's named paints (`outline`, `paper`, `metal`, `wood`, `glass`, `leaf`, `love`, `spark`, `drop` and the rest of `Paint`), which follow its theme, or any CSS colour |
| `viewBox`, `size` | none, `34` | Without `viewBox`, draw in body units around (0, 0); the body's radius is 26 and about 40 units across reads well. With `viewBox: [minX, minY, width, height]` the drawing is fitted to `size` and centred, so the paths of an existing 24 x 24 icon can be pasted in unchanged |
| `frames`, `frameMs` | none, `240` | More drawings to flip through, for hand-drawn animation |
| `hold` | `'side'` | `side`, `front` (both hands, low), `high`, `overhead` (both hands) |
| `motion` | `'bob'` | `bob`, `shake`, `swing`, `ratchet` (winds back, then heaves), `spin`, `pump`, `still` |
| `grip` | from the hold | Where the hand or hands grip, in the drawing's coordinates |
| `emits` | none | Something thrown off on each beat while output is arriving: `spark`, `puff`, `dot`, `note`, `bolt`, `glint`, `heart`, `drop`, `ember`, `dust`. The long form says where from and how often |
| `scale`, `offset`, `watch` | `1`, none, `true` | Fine tuning; `watch` is whether its eyes follow the prop |
| `careful` | `false` | Handle with care: eyes narrowed on the job, holding still. For tools that touch something real |
| `wear` | none | Something it puts on its head while it holds the prop, such as `'hardhat'` |

`prop` on `tool_start` may also name a built-in (`book`, `magnifier`, `pencil`, `wrench`, `globe`, `broom`, `plug`) or `none`. A name it does not know falls back to the prop for the kind. `look.kindProps` gives a whole kind a prop, for example `{ other: 'flask' }`. Registering a prop under a built-in's name replaces that built-in. `defineProps` reports mistakes (bad path data, an invisible shape) on the console at start-up; `checkProp(def)` returns the same list. `<MaruSprite prop={def} />` draws one on its own. [examples/props.ts](examples/props.ts) is a working set, one per family of tool: a ticket on a clipboard (issue tracker), a blueprint (architecture), a ring-bound page (wiki), a logger feeding out tape (log streams), a network plug with packets (network captures), the branch symbol (version control), a control unit on probe leads with a hard hat on (live hardware), a little network (code graph) and a sonar scope (static analysis). Which of your tools holds which is yours to say, in your tool table. Build the registry from your own code, never from untrusted input.

## Pastimes

Every so often it does something for itself, so there is always something to catch it at. Each pastime is a short story with three to five ways of turning out, each different through its whole middle and not only at the end. The first version listed is the one where things go well. Every version has two to four feelings it may end on, and one is picked each time.

| Pastime | What it is | How it can go |
|---|---|---|
| `coffee` | A mug of coffee | `good`, `hot`, `empty`, `bitter` |
| `cookie` | A cookie | `yum`, `dropped`, `raisin`, `share` |
| `game` | A handheld game | `win`, `lose`, `highscore`, `ragequit`, `battery` |
| `gum` | Bubble gum | `popped`, `huge`, `float` |
| `comic` | A manga volume | `funny`, `sad`, `twist`, `romance`, `scary` |
| `music` | Headphones on | `jam`, `ballad`, `earworm`, `wrong` |
| `plane` | A paper plane | `caught`, `bonk`, `lost`, `loop` |
| `stretch` | A big stretch | `good`, `cramp`, `crack`, `topple` |
| `juggle` | Three balls | `caught`, `dropped`, `bonk` |
| `doze` | Nodding off | `caught`, `deep`, `falling`, `bubble` |
| `sneeze` | A sneeze building | `big`, `false`, `chain`, `stifled` |
| `bubbles` | Soap bubbles | `drift`, `nose`, `giant`, `dud` |
| `selfie` | A photo of itself | `great`, `blinked`, `photobomb`, `flash` |
| `balloon` | A balloon | `popped`, `away`, `animal`, `deflate` |
| `umbrella` | A rain cloud turns up | `dry`, `soaked`, `inside`, `rainbow` |
| `dance` | A dance | `nailed`, `tripped`, `spin` |
| `hiccup` | Hiccups | `cured`, `again`, `jump` |
| `meditate` | Hovering, eyes shut | `serene`, `asleep`, `fly`, `levitate` |
| `workout` | Exercise | `strong`, `wiped`, `heavy` |
| `butterfly` | A butterfly lands on it | `stays`, `shy`, `sneeze`, `friends` |
| `plant` | Watering a sprout | `blooms`, `wilts`, `giant` |
| `stargaze` | A moon and stars | `wish`, `missed`, `shower`, `ufo` |
| `squeeze` | A stress ball | `calm`, `burst`, `slime` |
| `teeth` | Brushing its teeth | `fresh`, `foam`, `mint` |
| `noodles` | A steaming bowl | `slurp`, `splash`, `spicy`, `endless` |
| `movie` | A film and a tub of popcorn | `comedy`, `weepy`, `horror`, `spilled`, `dull` |
| `fishing` | A rod, a float and a pond | `bigCatch`, `tiddler`, `boot`, `snapped`, `nothing` |
| `kite` | Flying a kite | `soar`, `tangled`, `away`, `noWind` |
| `painting` | An easel and a brush | `masterpiece`, `smudge`, `facePaint`, `accident` |
| `cards` | A house of cards | `stands`, `collapse`, `sneeze`, `breath` |
| `magic` | A hat and a wand | `rabbit`, `nothing`, `wrong`, `droop`, `bunnies` |
| `tea` | A pot of tea | `perfect`, `hot`, `spilled`, `lucky` |
| `origami` | Folding paper | `crane`, `crumple`, `papercut`, `frog` |
| `yoyo` | A yo-yo | `trick`, `tangle`, `bonk`, `snap`, `sleeper` |
| `cube` | A colour puzzle cube | `solved`, `oneoff`, `apart`, `peel`, `fluke` |
| `cat` | A cat comes by | `purr`, `scratch`, `snub`, `nap` |
| `icecream` | An ice cream cone | `yum`, `freeze`, `dropped`, `melted`, `catch` |
| `karaoke` | A microphone | `highnote`, `crack`, `ballad`, `squeal`, `blank` |
| `soccer` | Keeping a ball up | `record`, `face`, `away`, `trick` |

That is 39 pastimes and 157 versions. A few of them: the film is a comedy, a tearjerker, a horror (it sinks behind the tub; the jump scare empties it) or so dull it falls asleep; the cat purrs, scratches, snubs it or goes to sleep on its head; stargazing can end with a saucer coming down for a look; the house of cards stands, collapses, or is sneezed away. Each run is also played in a mood (`easy`, `cheerful`, `sleepy`, `grumpy`, `dreamy`, `hyper`) that changes its pace, its face and what drifts off it, and ends with one of the feelings that fit the outcome (proud of the win; sad, angry or in tears about the loss), so the same pastime rarely looks the same twice. `PASTIME_VERSIONS` lists every version and its feelings, and `PASTIME_LEANINGS` what each one suits.

The first 25 pastimes are drawn in [src/core/pastimes.ts](src/core/pastimes.ts). The rest are each a `PastimeDef` (see [src/core/pastime-kit.ts](src/core/pastime-kit.ts)) in a file under [src/core/pastimes/](src/core/pastimes), with their props in a pack under [src/core/sprites/](src/core/sprites): that is the way to add one.

**When.** One plays 15 to 20 minutes after the last, never the same one twice running. It plays only when nothing needs attention: while idle and awake, or while waiting on work that has gone quiet for 20 seconds (it puts its tool down for the break). Anything real, such as a message, tool output, a request for input or a poke, puts it away at once, without the feeling. It never plays in calm mode or with reduced motion. Because it falls asleep after 90 idle seconds, a pastime that came due while it slept plays the next time it is idle and awake, typically just after a turn ends.

**Which.** What it reaches for depends on the hour and on how it is (see "Its inner life"): coffee, a stretch and its teeth in the morning; noodles at lunch; stargazing only after dark; a stress ball or meditation when it is wound up; a nap or coffee when it is worn out; dancing and juggling when it is happy. Wound up, more goes wrong; in good spirits, more goes right.

| `behavior` field | Default | What it does |
|---|---|---|
| `pastimes` | `true` | Play them at all |
| `pastimeEveryMs` | `900000` | Shortest wait between two |
| `pastimeJitterMs` | `300000` | Up to this much more, at random |
| `pastimeKinds` | all `true` | Which may be picked, for example `{ sneeze: false }` |
| `pastimeFeelings` | `true` | Versions, moods and feeling endings. Off, each always goes well and plays plainly |

`avatar.send({ type: 'pastime', name: 'coffee', version: 'hot' })` plays one now (it wakes for it). `name`, `version`, `mood` and `feeling` are each picked for you when left out. The root element carries `data-pastime` while one plays.

## Its inner life

Three slow numbers, each moved only by things that really happened:

| | Rises with | Falls with |
|---|---|---|
| **spirits** (-1 to 1) | turns that finish, `celebrate`, being petted | failed turns, failing tools; drifts back to mildly cheerful over about 40 minutes |
| **stress** (0 to 1) | failed turns, failing tools, going offline, being kept waiting on you | rest (fastest asleep), a finished turn, being petted, meditating |
| **fatigue** (0 to 1) | working: about an hour and a half of solid work wears it out | rest (fastest asleep), a good coffee |

What they change:

- **Its face when idle**, and faintly while it works. Wound up: worried brows, eyes that will not settle, a bead of sweat running down its temple, a tremble. Worn out: heavy lids, sagging, mostly yawns and stretches for fidgets, and it falls asleep sooner. Pleased: colour in its cheeks, a bounce, humming. Low: drooping, eyes down, the odd sigh.
- **Which pastime it picks, how it goes and in what mood**, as above.
- **One word**, `snapshot.mood`: `happy`, `content`, `glum`, `stressed` or `tired`, also on the root as `data-mood`.

**Day and night.** It reads the clock: pastimes fit the hour, it sleeps under a moon after ten at night, and the first time it sees you each day it says hello in a way that fits the time (a coffee and a wave in the morning).

**Keeping it.** `useAvatarEngine({ persistKey: 'my-app-avatar' })` keeps its life in `localStorage`, so it is the same character after a restart. Without React: `engine.getLife()` returns it, and the `life` option takes it back.

| `behavior` field | Default | What it does |
|---|---|---|
| `life` | `true` | Let its inner life show. Off, it is the same every time (the numbers are still kept) |
| `dayNight` | `true` | Follow the time of day: hour-fitting pastimes, the moon, the daily hello |

## The settings panel

`<MaruSettings>` is a ready-made panel with every choice a person has, and a live preview that shows what each one does as it is changed. The everyday choices come first; a "Fine tuning" group folds away every other dial in the library, 68 of them: each colour, eye proportions, shading, which parts and emotes show, bounce and snap, and the timings.

```tsx
import { Maru, MaruSettings, sanitizeSettings, settingsToEngineOptions, settingsToProps, useAvatarEngine } from 'maru-buddy';

const [settings, setSettings] = useState(() => sanitizeSettings(loadFromYourStore()));
useEffect(() => avatar.setOptions(settingsToEngineOptions(settings)), [avatar, settings]); // when it falls asleep

<MaruSettings value={settings} onChange={setSettings} name="Maru" />

{settings.enabled && <Maru engine={avatar} {...settingsToProps(settings)} perch={{ home: composer }} />}
```

- **One plain object.** `AvatarSettings` is JSON: store it however you store settings. `sanitizeSettings` makes whatever comes back whole again (missing keys, values out of range, settings from an older version), and `settingsToProps` turns it into the avatar's props.
- **Nothing left out.** A test fails if the configuration gains an option that the panel has no control for. Fine-tuned values are kept only where the person changed something, each can be handed back on its own, and a temperament or colour set chosen later still shows through.
- **Built from a table.** The settings object, its validation and the table of controls (`FINE_CONTROLS`) are in `maru-buddy/core` and need no React, so a panel in another toolkit can draw the same controls from the same table.
- **A preview that answers.** Its own avatar on a little stage, with buttons to try each state (thinking, working, done, failed, needs you, asleep, a pastime, the power-up). Switching a pastime on plays it; letting go of the loudness slider shows "needs you" at that loudness.
- **Self-contained.** It carries its own styles, follows light and dark (`theme`: `auto`, `light`, `dark`), takes its accent from the colour chosen for the avatar, and is restyled with `--maru-panel-*` variables.

[SETTINGS.md](SETTINGS.md) is the full specification: every control, the setting it changes, its range and default, and how the panel is laid out and behaves, written so the panel can be rebuilt in another toolkit.

## An engine that is hard to break

The engine is the one part that must never be wrong, so it is built defensively:

- **Bad events are ignored and reported, never thrown.** No `type`, an unknown one, a tool call without an id, a feeling that does not exist: each is dropped and passed to `onInvalid(event, problem)`.
- **Time never runs backwards, and never freezes.** A clock that returns nonsense is ignored. One that jumps back by more than a second (a suspended laptop, a corrected system clock) is taken up from where time had got to, instead of leaving the avatar stuck until the clock catches up. An event stamped more than a minute ahead of the clock (an epoch time handed to an engine that runs on `performance.now()`) is given the clock's time.
- **Listeners cannot break it.** One that throws does not stop the others; events sent from inside a listener are handled in order after the current one; a listener that keeps sending cannot spin it for ever.
- **What it tracks is bounded.** At most `maxTools` (64) tool calls, `maxSubagents` (32) and 64 requests waiting on the user at once; beyond that the oldest is dropped. Over a simulated eight-hour day every list, map and set it keeps ends the day the size it was after the first hour.
- **A bad number cannot reach the screen.** A configuration value that is `NaN` or a string (from storage, from a slider) falls back to its default; a pointer, caret or ledge position that is not a number is dropped. If the layer that draws props and marks ever throws, the body and eyes are still drawn and the error is reported once.
- **Unusable options are refused.** A zero half-life or a negative timing is ignored instead of producing `NaN`.
- **The same verdict twice counts once.** A repeated `turn_done` does not clap twice, and a `turn_done` with no turn behind it earns no credit.
- **It can explain itself.** `engine.explain()` says what it is showing and why, with everything it believes is still open:

```ts
engine.explain();
// { state: 'thinking',
//   why: 'a turn is open with nothing running: it stays that way until turn_done, turn_failed or turn_stopped is sent',
//   turnOpenForMs: 734000, runningTools: [], runningSubagents: [], pendingRequests: [],
//   lastEvent: 'tool_end', ignoredEvents: 0 }
```

The tests include ten thousand random events per seed, sensible and junk, in and out of order, with time jumping about, after which the engine must still be sane and must come home to idle. Every pastime, every version, every feeling and every wearable is also driven through the animator under six configurations (among them reduced motion, calm, everything off and everything turned up), and every number in every frame must be one that can be drawn.

## Speed and memory

It sits beside a text box all day, so it has to cost almost nothing. `npm run bench` measures it; [bench/RESULTS.md](bench/RESULTS.md) has the full tables. On the development machine:

| | |
|---|---|
| Working out one frame (`Animator.step`), averaged over an eight-hour simulated day | 16 µs |
| The same while powered up, the dearest state | 76 µs |
| Painting one idle frame (the renderer's own JavaScript) | 12 µs |
| Main-thread time in a real browser, per second: asleep / idle / busy / powered up | 23 / 32 / 92 / 136 ms |
| Frames drawn per second: busy / idle / asleep | about 60 / 43 / 30, whatever the screen's refresh rate |
| DOM attribute writes per busy frame | 41 |
| Heap over eight simulated hours | 10.9 MB at the start, 12.9 MB at the end, level from about the tenth hour of a longer run |

- **It draws only as often as it needs to.** About 60 frames a second while anything moves, 30 at rest, on a timer between frames rather than waking on every refresh of a 144 Hz screen. Any event, pointer movement or hover brings it back to full rate on the next frame.
- **It writes only what changed.** The painter remembers what it last wrote and skips any part that has not moved; hidden parts are not visited.
- **Off screen or in a hidden window it nearly stops**: two repaints a second to keep its state honest, and none while the window is hidden.
- **Frames are read-only.** Parts that did not change (an eye at rest) are the same objects from one frame to the next, so do not alter a frame you are handed.

The browser figures were taken with other work running on the machine and on a 144 Hz screen; raster and compositing time, a 60 Hz screen, battery use and Electron itself were not measured.

## Events

| Event | Meaning |
|---|---|
| `user_typing`, `user_active` | Keystroke in the composer; any other sign of presence |
| `message_sent` | Starts a turn |
| `thinking_start` / `thinking_end` | Reasoning |
| `stream_start` / `stream_delta` / `stream_end` | Response text |
| `activity` | Any other sign of life (reasoning tokens, tool output) |
| `tool_start {id, kind, prop?}` / `tool_progress` / `tool_end {id, ok}` | One electron per call. `kind`: `read`, `search`, `edit`, `shell`, `web`, `other`. `prop` names a prop of your own for this call |
| `pastime {name?, version?, mood?, feeling?}` | Play a pastime now: the one named, the version named, or whatever comes up |
| `life {set}` | Set its inner life directly: to restore what was saved, or to try things out |
| `subagent_start {id}` / `subagent_end {id, ok}` | One satellite each. They survive `turn_done` |
| `needs_input {reason, id}` / `input_resolved {id}` | Blocked on the user: `approval` or `question`. Ids are optional; with them several requests can be pending |
| `turn_done` / `turn_failed` / `turn_stopped` | Ends the turn: pleased, crushed, or quietly (cancelled or interrupted) |
| `compact_start` / `compact_end`, `offline` / `online` | System states |
| `celebrate` | A real success (tests passed, PR merged) |
| `power_up` / `power_down` | Enter and leave the powered-up form, for example while a max-effort mode is on |
| `sleep`, `reset` | Sleep now; clear everything |

Send `activity`, `stream_delta` or `tool_progress` whenever something real happens. Motion and electron trails are driven by those events and decay without them, so a stalled agent looks stalled.

## Props

| Prop | Default | |
|---|---|---|
| `engine` | required | From `useAvatarEngine(options)` or `createAvatarEngine(options)` |
| `size` | `'medium'` | `'small'` (32), `'medium'` (44), `'large'` (60), or pixels. `AVATAR_SIZES` exports the presets |
| `perch` | none | `{ home, stack, ledges, align, onAlignChange, zIndex }`: stand on the host's UI and follow it |
| `attentionTarget` | none | The element that needs the user's answer; it looks between that and the user |
| `palette` | none | `classic`, `violet`, `mint`, `rose`, `graphite`, `sun` |
| `colors` | `{}` | Individual colours; see below |
| `look` | `{}` | How it is drawn; see below |
| `personality` | `'balanced'` | `calm`, `balanced`, `playful`: a starting point for `behavior` |
| `behavior` | `{}` | How it moves; overrides the personality |
| `customProps` | none | Props you drew for your own tools, by name. See "Props for your own tools" |
| `powered` | none | Declare the powered-up form: pass your max-effort flag and it sends `power_up` / `power_down` for you |
| `calm` | `false` | Shortcut: the calm personality, no cursor tracking, no play |
| `reducedMotion` | `'auto'` | Still poses that change with state. `'auto'` follows the OS |
| `trackCursor` | `true` | Eyes follow the pointer; pointer movement keeps it awake |
| `interactive` | `true` | Poke, pet, drag and flick |
| `getCaretPoint` | none | Viewport point of the text caret, so it can watch typing |
| `onSideChat`, `onOpenMenu` | none | Double-click / right-click |
| `label` | `'Maru'` | Name in the accessible label |
| `styleNonce` | none | A nonce for the stylesheet it injects, if your Content Security Policy blocks inline styles |

To hide it, do not render it. Size, colour, personality and hiding are per-user choices for the harness to store.

Everything in the playground's **Customize** panel is one of these props; the panel prints the exact JSX for whatever is dialled in. The only controls that are not props are the playground's own: its theme switch, the simulated agent heartbeat, and "sleeps after", which is the `sleepAfterMs` engine option.

Engine options (`useAvatarEngine({...})`): `sleepAfterMs` (90 000), `watchMs` (1 500), `minHoldMs` (300), `minToolMs` (450), `failedToolMs` (700), `energyHalfLifeMs` (3 000), `now`.

### `colors`

Any CSS colour. Each can also be set as a CSS custom property on an ancestor (`--maru-body`, `--maru-eye-on-attention`, and so on); props win.

| Key | Default | |
|---|---|---|
| `body` | `#4f6ef7` | The signature colour |
| `eye` | `#ffffff` | |
| `eyeOnAttention` | `#2b1b04` | Eyes while the body is the attention colour |
| `attention` | `#f5a524` | Body when blocked on the user |
| `error` | `#e5484d` | Body when a turn fails; failed electrons |
| `muted` | `#7d828d` | Body when offline |
| `ink` | text colour | Electrons, rings, z's, `!` and `?` |
| `shade` | mixed from body | The darker tone of the two-tone shading |
| `highlight` | mixed from body | The highlight chip |
| `blush`, `love`, `spark`, `drop`, `shadow` | | Cheeks, hearts, sparkles, sweat, contact shadow |
| `outline`, `paper` | `#17181f`, `#ffffff` | Lines around symbols and props; the shout bubble and book pages |
| `wear`, `wearAccent` | `#ff6b57`, `#ffffff` | Whatever it is wearing |
| `power`, `powerCore` | `#25bfff`, `#e9fbff` | Body and aura while powered up; the aura's core and lightning |
| `mouth` | `#3b1232` | |

### `look`

| Key | Default | |
|---|---|---|
| `shading` | `'cel'` | `cel`: flat two-tone, the shaded crescent moves with state. `flat`: one colour. `soft`: a gradient |
| `shadeDepth` | `1` | How far the crescent reaches |
| `highlight`, `shadow`, `blush`, `ripples` | `true` | Individual parts |
| `rings`, `electrons`, `trails` | `true` | The ring lines, the dots, the trails behind fast dots |
| `morph` | `1` | 0..1: how much the silhouette changes shape. 0 keeps a circle |
| `eyeWidth` | `8.4` | Thickness, in units where the body's radius is 26 |
| `eyeHeight` | `19` | |
| `eyeSpacing` | `10.4` | Centre line to each eye |
| `eyeY` | `-2.5` | Vertical position; negative is higher |
| `eyeLean` | `7` | Degrees both eyes lean at rest |
| `eyeReach` | `1` | How far the eyes travel when looking around |
| `eyeStyle` | `'anime'` | `anime`: dark glossy eyes with white glints. `glow`: solid light eyes, like a screen |
| `wearable` | `'none'` | `glasses`, `halfGlasses`, `bow`, `antenna`, `cap`, `beanie`, `headphones`, `visor`, `hardhat`, `propeller`, `dish`, `headband`, `catEars`, `sprout`, `scope`, `shades`, `monocle`, `goggles`, `crown`, `topHat`, `wizardHat`, `strawHat`, `chefHat`, `halo`, `flowerCrown`, `bunnyEars`, `earmuffs`, `headlamp`. `WEARABLES` exports the list. Some have a life of their own: the propeller spins faster the busier the agent is, the `scope`'s readout flickers while it works and overloads on power-up, the `shades` catch the light, the `headlamp` comes on when it works after dark |
| `propScale` | `1` | Size of held props. They are oversized on purpose |
| `activityProps` | `true` | Acts out the running tool with a big prop: reads a book with both hands, peers through a magnifier with one huge eye, scribbles with a pencil, ratchets a wrench, holds up a globe with a paper plane circling; sweeps with a broom while compacting, holds an unplugged plug when offline |
| `momentProps` | `true` | Party hat on celebrate, nightcap asleep, a bandage for a while after a failed turn |
| `hands`, `feet`, `mouth` | `true` | Body parts that only appear when needed: hands to hold, wave and clap; feet to walk and jump; a mouth to yawn, gasp, shout and grin |

### `behavior`

| Key | Default | |
|---|---|---|
| `motion` | `1` | Size of every movement, 0 to about 1.5 |
| `bounce` | `1` | Springiness of the body, 0 (no overshoot) to 1.5 (rubbery) |
| `snap` | `0.35` | How fast the face moves between expressions. 0 eases over about half a second with no overshoot; 1 snaps like limited animation |
| `fidgets` | `1` | How often it fidgets; 0 never |
| `boredom` | `true` | Gets visibly bored when the agent is busy but nothing arrives for a long while |
| `blinkRate` | `1` | |
| `hover` | `true` | Perks up under the pointer |
| `saccades` | `true` | Idle gaze jumps between points instead of drifting |
| `attention` | `1` | How loud "needs you" is. 0.4: a modest badge. 1: a big ! in a shout bubble, a wave, a ring. 1.5: theatrical. A per-user dial |
| `roam` | `1` | How much it strolls along its ledge when idle; 0 stays put. Needs `perch` |
| `powerUp` | `true` | Show the power-up form on `power_up`; off ignores those events |
| `boredAfterMs` | `120000` | How long a quiet stretch must be before boredom shows: busy, but no `activity`, `stream_delta` or tool events arriving. Complete at three times this. Quiet time drains three times faster than it builds, so an event every 15 s or so holds it off indefinitely, and run length alone never causes it |
| `needsFirstWaveMs`, `needsRepeatFromMs`, `needsRepeatEveryMs` | `20000`, `60000`, `12000` | Escalation while blocked on the user |
| `emotes` | | All on by default: `sleep`, `attention`, `celebrate`, `love`, `dizzy`, `sweat`, `music`, `thinking` (thought bubble), `manga` (marks, symbol eyes, tears, soul), `confetti`, `idea`, `sfx` (katakana sound-effect lettering) |

`resolveConfig(personality, overrides)` returns the full config; `DEFAULT_CONFIG`, `PALETTES` and `PERSONALITIES` are exported.

## What it does

**One state at a time**, by priority: needs you, offline, compacting, working, streaming, thinking, watching you type, idle, asleep. More urgent states take over immediately; calmer ones wait 300 ms, and a tool's electron stays at least 450 ms, so fast calls are visible without flicker.

| State | Eyes | Body and shading |
|---|---|---|
| Idle | Capsules; gaze darts between points, follows the pointer | Breathes; fidgets now and then |
| Watching you type | Looks at the caret, widens as you type faster | Leans in, bobs with your typing |
| Thinking | Up and away, one eye narrowed, swaps sides | A thought bubble with the dots working inside, hand on chin; the shaded crescent circles like a moon phase |
| Streaming | Sweeps left to right along its own writing | Its mouth moves, but only while text is really arriving |
| Read | Down at the page | A big open book held in both hands; a page turns now and then |
| Search | One eye looms huge through the lens | A big magnifying glass held up to its eye |
| Edit | Down at the tip | Scribbling furiously with a big pencil; the line appears under it |
| Shell | On the bolt | Ratcheting a big wrench on a nut, a spark at each heave |
| Web | Up at it | Holding a globe aloft with a paper plane circling it |
| Stalled | Half-lidded, looking out at you | A tool is running but nothing has come from it: the prop hangs all but still, and three dots hang over its head. Picks up again with the next output |
| Compacting | Scrunched `> <` | Squashed and squared, sweeping with a broom |
| Needs you | Big round eyes that look between you and the thing to approve | Amber, fully lit. A big hand-drawn `!` or `?` slams in inside a shout bubble with impact lines; it waves a hand; a ring pulses out. Waves again after 20 s, then every 12 s from 60 s, shouting if loudness is 1 or more |
| Offline | Small and sad | Grey, all in shade, drooped, holding an unplugged plug |
| Asleep | Closed, lids curving down; z z z and a nose bubble | Melted, shaded from above, in a nightcap; after ten at night, under a moon with stars coming out |
| Done | Happy arcs, blush | A crouch, a double hop, clapping hands, a grin, a little confetti |
| Celebrate | Star eyes, a wide grin | Three seconds of victory: a deep crouch, an impact flash, a leap with a full spin and both arms up, a sunburst and focus lines behind it, やったー lettered across the top, a confetti cannon, streamers, three fireworks, twinkles all round, a hard landing, then bouncing in a party hat |
| Failed | Sad slant, tears pouring from both eyes | Red, slumped, wailing; gloom lines overhead, its soul drifting up out of it, ガーン lettered beside it; a bandage for a while afterwards |
| Tool failed | A wince | One sweat drop, a red electron; the body stays its colour. Twice in a row: an anger vein and a puff of steam |
| Powered up | Fierce, flat-lidded | Staged. **Charge** (about a second): it sinks, shakes harder and harder, pebbles lift off the ground, the aura flickers, ゴゴゴゴ rumbles up. **Burst**: an impact frame, three shockwaves, ドンッ, lightning. **Sustained**: a three-layer flame aura twice its height, embers, wind streaks, floating pebbles, lightning crawling over it, fists clenched, hovering, the body glowing white-hot. **It blazes only while the agent works**: between turns it settles to a low glow with a few embers, flares again when work resumes, and goes out while asleep or offline. Sits on top of any state; needs-you still turns it amber |
| Long think ends | | A lightbulb pops up |

**Play**: click pokes (ぷに; four quick pokes make it dizzy, with spiral eyes and stars), stroking pets it (hearts, then heart eyes), drag and throw. Wearing glasses, it now and then pushes them up and a lens flashes (キラーン).

**Lettering** is manga sound effects in katakana, used as drawing rather than speech: ゴゴゴゴ (rumbling), ドンッ (boom), やったー (did it!), ガーン (despair), イラッ (irritation), ピコーン (idea), ハッ (gasp), ぷに (squish), ぐるぐる (spinning), ドスン (thud), キラーン (glint). It needs a Japanese font, which Windows and macOS have; switch it off with `emotes.sfx`.

**`<MaruSprite kind="cap" onBody />`** draws any single sprite in the avatar's colours, for a wardrobe picker or a legend. **Idle life**: winks, double takes, eye rolls, stretches, a skeptical look. **Boredom** during long quiet waits: sighs, yawns, a sideways look at you, whistling.

Colour is never the only signal: every exception also has its own pose and symbol. With reduced motion it shows still poses, including a fixed z z z.

## Smooth transitions

What keeps it from popping between states:

- **The engine debounces.** A more urgent state takes over at once; a calmer one waits out 300 ms, so a burst of quick tool calls is one "working", not ten flickers.
- **Everything is on springs**, and the face has its own dial, `behavior.snap`. Turn it down for slow, soft changes; up for snappy ones.
- **A blink covers each change of state**, the way an animator hides a cut.
- **Hands travel.** Going from holding a book to a pencil to clapping is one continuous movement, and a hand with nothing to do draws back into the body.
- **Props wait and linger.** A tool that finishes in under about 170 ms does not get its prop out; between two calls close together it keeps the prop in hand. A prop comes out from behind the body and goes back the same way.
- **The thought bubble waits** 450 ms, so a blip of thinking between tools shows nothing.
- **It costs little.** Attributes are only written when they change, the drawing is built once per avatar, and an avatar scrolled out of view does no work. Measured in the playground with 56 avatars on the page: a steady 144 frames per second through a whole scripted session, worst frame 14 ms.

If transitions still feel abrupt in your harness, the usual cause is upstream: facts arriving late or in bursts. Send events as they happen and let the engine pace them.

## Themes

Every drawing has a dark outline, so it reads on light and dark backgrounds without configuration. `ink` (electrons, rings, focus lines, z's) defaults to the surrounding text colour, so it follows your theme by itself. Checked in the light and dark themes: every held state, the power-up, celebrate, failure and the first sixteen feelings. The fourteen newer feelings, the newer pastimes and the newer wearables were checked in the dark theme, with a handful in the light one.

## Decisions behind it

From the design interviews:

- Ships on by default to everyone, so it is silent, has a calm mode and honours reduced motion.
- A full honest mirror of agent state, plus delight and company on long runs.
- Round body, flat shading. Signature colour for the normal loop; other colours only for needs-you, failure, offline and the power-up.
- Emotion in full manga style: shout bubbles, focus lines, impact frames, lettered sound effects, anger veins, gloom lines, waterfall tears, star and spiral eyes, a nose bubble.
- Props are oversized and acted with, the way a chibi character handles things, not small icons held to one side.
- Hands, feet and a mouth exist only as temporary body parts: they appear for a moment when there is something for them to do.
- "Needs you" is loud by default with a per-user dial; the power-up is driven by the harness's own events.
- Temperament: calm and curious at rest, eager on send and done, a little mischievous when idle or poked. Never deadpan.
- Perched on the composer's top edge, at a size each person picks. One avatar per session.
- Code-driven SVG with springs: no animator, no runtime dependency beyond React.

From the research (web research by subagents; product details are from secondary sources and worth re-checking before quoting):

- Comparable work converges on the same few states (idle, thinking, working, needs input, done, blocked): Codex pets, VS Code's experimental chat pet, Cursor's Grok Bot, Notion's agent face.
- Speech bubbles and quirky status text are what people mute and complain about; silent state-driven characters draw the fewest complaints. The emotes here are symbols, not words, and each can be switched off.
- Clippy's failure was behaviour, not art: it interrupted and did not learn. This avatar never interrupts.
- People get attached. Claude Code's `/buddy` was removed without notice and the request to bring it back drew over a thousand reactions. Do not ship a companion you may take away, and always give a one-step hide.
- A 2023 study found mascots shortened perceived waits in leisure apps but not utilitarian ones, which is one reason the status mirror comes first.
- WCAG 2.2.2 wants a way to pause or hide motion that runs longer than five seconds; reduced motion alone may not satisfy it.
- For riding a changing UI, the closest precedent is VS Code's experimental chat pet, which falls and re-lands when the chat panel changes. Tracking the host's rectangles every frame and animating the trip in the avatar's own loop was recommended over CSS anchor positioning, whose transitions are unreliable.
- Alert symbols in games and manga are hand-drawn shapes in a bubble with a pop and impact lines, not font glyphs; props read at small sizes when they are one simple silhouette, and nothing may cover the eyes.
- The power-up is an original take on the generic anime transformation: it copies no existing character.
- The stroke-eye and morphing techniques were studied from [bloub](https://github.com/jeremy-prt/bloub). That project recreates the x.ai bot avatar and its licence covers the code, not the design, so Maru keeps its own look and copies no code or measurements from it.

## Not done yet

- Not tried inside a real Electron app, and the Copilot SDK bridge has not been run against a live session. It compiles against the SDK's 2.0.1 type definitions and passes its tests with a stand-in session, so the order events really arrive in (for example `session.error` before `session.idle`) is taken from the SDK's types and docs, not observed.
- Looked at as frozen moments with `tools/look.mjs`, in the dark theme at 96 px: all 157 versions of the 39 pastimes at six moments each, the thirty feelings at 44 px, and the 28 wearables while working, asleep and at night. That is stills, not motion: timing and the feel of a movement were judged only for the handful watched live in the playground. Moods other than `easy`, and each ending's other feelings, are covered by tests for bad numbers, not by eye.
- Hands are plain rings. Two of them held together under the mouth (a wish, a stifled sneeze) can read as a snout.
- The mouth is always symmetric, so `smug` and `mischief` have no lopsided smirk; the eyes and marks carry them.
- Not watched end to end by eye: the daily hello at each time of day, the tired and glum looks, strolling, the 20 s wave, boredom, each fidget, petting and heart eyes, the lens flash. The tests run those paths but cannot judge how they look.
- The inner life's rates (how fast stress fades, how long before it is worn out) are first guesses. They are in one file, `src/core/life.ts`, and want tuning against real sessions.
- The art is hand-written vector paths. An illustrator would improve it; the sprite format (a list of paths with named colours) is built so drawings can be replaced one at a time.
- Much of this is too detailed to read at 32 px; it is designed for 44 px and up.
- A CSS `zoom` on an ancestor of the page throws off the floating layer's position; browser or Electron zoom is fine.
- The perch reads layout every frame for a handful of elements. That is cheap, but it has not been profiled inside a large real app.
- The type declarations assume a bundler (`moduleResolution: "bundler"`), which suits Vite, webpack and Electron builds.
