# Integrating maru-kit into a harness

A procedure for an agent (or a person) wiring this library into an AI coding harness. Follow the steps in order. Each step says what to produce and how to check it.

## What you are building

Three things, and nothing else:

1. **A bridge**: one module that listens to the harness and calls `avatar.send(event)`.
2. **A mount**: the `<Maru>` component rendered once per composer, pointed at the composer and the panels above it.
3. **Settings**: a handful of per-user choices stored by the harness.

You do not change the library. If something cannot be done through its events and props, stop and report it; do not patch `node_modules` or reach into internals.

## How it works, in four sentences

The avatar has one input: `avatar.send(event)`. Events are facts about the harness ("a tool started", "the user must approve something"), not instructions about how to look. An engine turns the facts into one state at a time and decides what wins when several apply. The component draws that state and needs no further calls.

So the integration is correct when **every relevant fact reaches the engine, once, when it happens**.

## Before you start

Read these, all short:

| File | Why |
|---|---|
| [examples/bridge.ts](examples/bridge.ts) | The bridge, complete. Your bridge will look like this |
| [examples/bridge.test.ts](examples/bridge.test.ts) | How to prove a bridge is right without a browser |
| [examples/copilot-bridge.ts](examples/copilot-bridge.ts) | The bridge for a harness built on `@microsoft/copilot-sdk`. If that is your harness, use this one and read "Step 3, on the Copilot SDK" |
| [examples/Composer.tsx](examples/Composer.tsx) | The mount, complete |
| [SETTINGS.md](SETTINGS.md) | The settings panel: what it controls, and how to rebuild it in the harness's own toolkit |
| [src/core/events.ts](src/core/events.ts) | Every event, with comments. The source of truth |

The examples import from `../src`. In the harness, import from `maru-kit` (React component and everything else) or `maru-kit/core` (no React; use this in the bridge).

Ask the human these before writing code, because you cannot find the answers in the codebase:

- Which element is the composer, and is there a single container holding the notifications and panels that appear above it?
- Which mode counts as "max effort" for the power-up, if any?
- Should it be on by default? What default size and loudness?
- Is katakana sound-effect lettering acceptable for every user, or should it default off?
- What counts as a milestone worth a full celebration?
- The complete list of the harness's tools, by the exact name each is called with, and what each does. You need it for the tool table in Step 3; do not infer it from names.

## Step 1. Install

In this repository:

```
npm install
npm run check
npm pack
```

That checks, builds and writes `maru-kit-2.0.1.tgz`. In the harness, install it from a registry:

```
npm install maru-kit
```

If no registry is acceptable, install that tarball instead, from its path:

```
npm install /path/to/maru-kit-2.0.1.tgz
```

The commands for each route (public registry, private registry, tarball) are in [Distributing it](README.md#distributing-it) in the README.

Requirements: React and React DOM 18 or later for `maru-kit` (`maru-kit/core` needs neither), a bundler (the type declarations assume `moduleResolution: "bundler"`), and a browser engine with CSS `color-mix()` (Chromium 111 or later; any current Electron). The package is ES modules only, with no `require` build.

**Check**: this compiles in the harness.

```ts
import { Maru, useAvatarEngine } from 'maru-kit';
import { AvatarEngine, defineTools } from 'maru-kit/core';
```

## Step 2. Survey the harness

Before writing the bridge, find where the harness produces each fact below. Write the file and symbol next to each one. This table is the plan for the bridge; do not skip it.

| # | Fact | Send | Needed |
|---|---|---|---|
| 1 | The user submits a message | `message_sent` | Required |
| 2 | The turn ends: success, error, or cancelled | `turn_done`, `turn_failed`, `turn_stopped` | Required |
| 3 | A tool call starts, with an id and a name | `tool_start {id, kind}` | Required |
| 4 | A tool call ends, with the same id and whether it succeeded | `tool_end {id, ok}` | Required |
| 5 | The harness needs approval or asks the user a question | `needs_input {id, reason}` | Required |
| 6 | That request is answered, dismissed or withdrawn | `input_resolved {id}` | Required |
| 7 | Response text starts, arrives, ends | `stream_start`, `stream_delta`, `stream_end` | Required |
| 8 | Reasoning tokens arrive, or any other sign the model is alive | `activity` | Strongly recommended |
| 9 | A running tool produces output | `tool_progress {id}` | Strongly recommended |
| 10 | Reasoning starts and stops | `thinking_start`, `thinking_end` | Recommended |
| 11 | A subagent starts and ends | `subagent_start {id}`, `subagent_end {id, ok}` | If the harness has subagents |
| 12 | A keystroke in the composer | `user_typing` | Recommended |
| 13 | Context compaction starts and ends | `compact_start`, `compact_end` | If the harness compacts |
| 14 | The network drops or returns; rate limiting starts or ends | `offline`, `online` | Recommended |
| 15 | A new session starts, or the conversation is cleared | `reset` | Required if sessions share an engine |
| 16 | Max-effort mode turns on and off | the `powered` prop | Optional |
| 17 | A real milestone: tests green, PR merged | `celebrate` | Optional |
| 18 | The window loses focus or the screen locks | `sleep` | Optional |

If a required fact has no single place in the harness where it happens, that is the first thing to fix: add one event or callback in the harness for it. Do not approximate it by polling or by inferring it from other facts.

If the harness has no notion of "thinking" (row 10), skip it. While a turn is open and nothing else is running, the avatar shows thinking anyway.

## Step 3. Write the bridge

Create one module. Start from [examples/bridge.ts](examples/bridge.ts) and replace the stand-in `Harness` with the real event source.

```ts
import { defineTools, type AvatarEngine } from 'maru-kit/core';

const tools = defineTools({ read_file: { kind: 'read' }, run_command: { kind: 'shell' } /* every tool */ });

export function connectAvatar(harness: Harness, avatar: AvatarEngine): () => void {
  const off = [
    harness.on('turn:start', () => avatar.send({ type: 'message_sent' })),
    harness.on('tool:start', ({ id, name }) => {
      const { kind, prop } = tools.look(name);
      avatar.send({ type: 'tool_start', id, kind, prop });
    }),
    harness.on('tool:end', ({ id, ok }) => avatar.send({ type: 'tool_end', id, ok })),
    // one line per fact from the survey
  ];
  return () => off.forEach((stop) => stop());
}
```

Rules. Each one prevents a specific bug listed under "Symptoms" below.

1. **The bridge keeps no state and makes no decisions.** One harness fact in, one `send` out. No timers, no debouncing, no "only send if". The engine already debounces fast tool calls, orders priorities and holds states for a minimum time.
2. **Every turn ends.** Whatever opens a turn (`message_sent`, or the first `thinking_start`, `stream_start` or `tool_start`) must be followed by exactly one of `turn_done`, `turn_failed` or `turn_stopped`, on every path: success, error, user cancel, abort, timeout, crash recovery. An open turn shows "thinking" for ever.
3. **Cancelled is not failed.** A turn the user stopped is `turn_stopped`: no clapping, no tears. Use `turn_failed` only when the harness itself reports an error.
4. **Tool ids match.** `tool_end` must carry the same `id` as its `tool_start`. An unknown id is ignored. Ids must be unique among running tools; reusing an id replaces the earlier call.
5. **Every `needs_input` gets an `input_resolved`.** Pass an `id` on both if more than one request can be pending; the avatar then stays blocked until all are answered. Include the paths where a request is dismissed or times out.
6. **Forward the heartbeats.** `activity`, `stream_delta` and `tool_progress` make it lively. Without them it looks stalled and, after two quiet minutes, bored. Send them at whatever rate they occur; there is no need to throttle.
7. **Declare every tool; guess nothing.** Build one table with `defineTools`: for each tool, its `kind` (`read`, `search`, `edit`, `shell`, `web` or `other`), optionally a `prop` of its own, and `failureIsNormal` where that applies. Look each call up with `tools.look(name)`. Never derive a kind from a tool's name: a tool that is not in the table is shown plainly and reported through `onUnknown`, which you wire to the harness's log so that a new tool gets noticed and declared. The table is checked when it is defined; `tools.problems` must be empty.
8. **Report tool failure honestly.** `ok: false` means the tool errored. If the harness reports expected outcomes as errors (a search with no matches, a test run that was meant to fail), mark that tool `failureIsNormal` in the table and send `ok: ok || tools.look(name).failureIsNormal`: map those to `ok: true`, or the avatar will wince at nothing and get annoyed after two.
9. **Send nothing the component sends.** `poke`, `pet`, `flick` and `user_active` come from the component itself.

**Short status lines.** A harness with a short line worth a glance (a finished command's summary, a count) can send it as `{ type: 'say', text }`. It shows over the avatar's head for a few seconds, and `{ type: 'hush' }` takes it away. It is for a few words: long text, or anything that needs an answer, is `needs_input`.

**Check**: write a test like [examples/bridge.test.ts](examples/bridge.test.ts). It needs no browser: create an `AvatarEngine` with a fake clock, connect the bridge to a fake harness, emit events, and assert on `avatar.getSnapshot()`. At minimum assert:

- a normal turn passes through `thinking`, `working`, `streaming` and ends `idle`;
- after `turn:end` with each outcome (ok, error, cancelled), three seconds later the state is `idle` and `toolCount` is 0, even if a tool and an approval were still open;
- with two approvals pending, resolving one leaves it in `needs_input`;
- after disconnecting, events no longer reach the engine.

If the harness can record a real session's events, replay a recording through the bridge and assert it ends `idle`. That catches the unended-turn bug better than anything else.

## Step 3, on the Copilot SDK

If the harness is built on `@microsoft/copilot-sdk`, do not write the bridge from scratch. Copy [examples/copilot-bridge.ts](examples/copilot-bridge.ts) into the harness, change its import to `maru-kit/core`, and call it once per session:

```ts
import { defineTools } from 'maru-kit/core';
import { connectCopilotSession } from './copilot-bridge';
import { MY_PROPS } from './avatar-props';

// Every tool the harness registers, by the exact name it is called with.
const tools = defineTools(
  {
    read_file: { kind: 'read' },
    search_code: { kind: 'search', failureIsNormal: true },
    apply_patch: { kind: 'edit' },
    run_command: { kind: 'shell' },
    fetch_page: { kind: 'web' },
    search_issues: { kind: 'search', prop: 'ticket' },
    flash_board: { kind: 'other', prop: 'device' },
  },
  {
    props: MY_PROPS,
    onUnknown: (name) => logger.warn(`avatar: tool "${name}" is not declared`),
  },
);

const disconnect = connectCopilotSession(session, avatar, {
  tools,
  // Only for a tool whose look depends on its arguments.
  lookOf: (name, args) => (name === 'file_tool' && (args as { mode?: string })?.mode === 'write' ? { kind: 'edit' } : undefined),
  // Reasoning efforts that count as powered up. Omit to use the `powered` prop.
  powerEfforts: ['high', 'xhigh'],
});
```

**Your part is the tool table.** Build it from the harness's own tool registry, not from guesses: list every tool by the name the SDK reports in `tool.execution_start`. If the harness registers tools in one place, generate the table from that place so the two cannot drift, and add a test that every registered tool `tools.has(name)`. A tool that is not declared is still shown (plainly, or as the SDK itself describes it: its own shell tool, a tool it marks read-only) and its name goes to `onUnknown` once. Nothing is inferred from what a tool is called.

It was written against the type definitions of version 2.0.1. What it maps:

| The session emits | The avatar is sent |
|---|---|
| `user.message` | `message_sent` |
| `assistant.turn_start`, `assistant.reasoning_delta` | `thinking_start` (once), and `activity` for each delta |
| `assistant.message_start`, `assistant.message_delta` | `stream_start` (once), `stream_delta` |
| `assistant.message`, `assistant.turn_end` | `stream_end`, `thinking_end` |
| `tool.execution_start` | `tool_start {id: toolCallId, kind}` |
| `tool.execution_progress`, `tool.shell_output` | `tool_progress` |
| `tool.execution_complete` | `tool_end {id, ok: success}` |
| `subagent.started` | `subagent_start`; the tool call that launched it becomes the satellite |
| `subagent.completed`, `subagent.failed` | `subagent_end {ok}` |
| any event with an `agentId` (a sub-agent's own steps) | `activity` only |
| `permission.requested`, `exit_plan_mode.requested` | `needs_input {id: requestId, reason: 'approval'}` |
| `user_input.requested`, `elicitation.requested` | `needs_input {id: requestId, reason: 'question'}` |
| the matching `.completed` events | `input_resolved {id}` |
| `session.compaction_start`, `session.compaction_complete` | `compact_start`, `compact_end` |
| `session.model_change` | `power_up` / `power_down`, if you gave `powerEfforts` |
| `session.context_cleared` | `reset` |
| `session.idle` | `turn_done`; `turn_stopped` if it was aborted; `turn_failed` if `session.error` came first and the session did not recover |

Three things about the SDK shaped it, and they are why rule 1 above ("keeps no state") does not hold for this bridge:

- **A turn is not one event pair.** `assistant.turn_start` and `assistant.turn_end` wrap one model step, and a user's turn is many of them. The user's turn ends at `session.idle`, which the SDK sends when nothing is in flight, background agents included.
- **An error and the end of the turn arrive separately.** `session.error` or `abort` comes first, `session.idle` afterwards. The bridge remembers which it was. An error the session retried past is forgiven: the next `assistant.turn_start` clears it.
- **A permission request may already be answered.** One marked `resolvedByHook` is skipped; nobody is being asked.

**What the session cannot tell it.** Send these from the harness yourself:

| Fact | Send |
|---|---|
| A keystroke in the composer | `user_typing` |
| The network drops or returns | `offline`, `online` |
| A real milestone | `celebrate` |
| The window loses focus | `sleep` |
| A new conversation in the same engine, other than a cleared context | `reset` |

**Check, twice.**

1. Types. Copy [examples/copilot-bridge.check.ts](examples/copilot-bridge.check.ts) next to the bridge and include it in the harness's type check. It compiles only if a real `CopilotSession` is accepted, every event name the bridge listens for exists in the installed SDK, and every field it reads has the type it expects. It caught nothing against 2.0.1; its job is the next upgrade. Keep it in the project.
2. Behaviour. Adapt [examples/copilot-bridge.test.ts](examples/copilot-bridge.test.ts): add your tool names to the table test, and if you can record a real session's events, replay the recording and assert it ends `idle` with `toolCount` 0.

If the harness wraps sessions in its own event layer, connect the bridge to the raw SDK session, not to the wrapper, unless the wrapper passes `type`, `agentId` and `data` through unchanged.

## Step 4. Decide the engine's lifetime

| The harness has | Do this |
|---|---|
| One conversation per window | `useAvatarEngine()` in the composer. Send `reset` when the conversation is cleared |
| Several sessions, one visible at a time | One engine per session: `createAvatarEngine()` stored with the session, connected to that session's events. Render one `<Maru>` with the visible session's engine |
| Several sessions visible at once | One engine and one `<Maru>` per composer |

An engine with no component attached still accepts events and is correct when a component is attached later, so background sessions can keep their engines up to date.

Connect the bridge in an effect and return its disconnect function, so it survives React's strict mode and unmounting:

```tsx
useEffect(() => connectAvatar(harness, avatar), [harness, avatar]);
```

`offline` and the power-up are not cleared by turn ends. `reset` clears everything except `offline`, which is a fact about the network, not the session.

## Step 5. Mount it

Start from [examples/Composer.tsx](examples/Composer.tsx). A harness that is not written in React can mount the avatar with `mount` from `maru-kit/dom` instead; see [API.md](API.md#maru-kitdom).

```tsx
<Maru
  engine={avatar}
  perch={{ home: composerRef, stack: panelStackRef, align, onAlignChange: saveAlign }}
  attentionTarget={approveButtonRef}
  powered={maxEffort}
  size={settings.size}
  look={{ wear: settings.wear, eyeStyle: settings.eyeStyle }}
  behavior={{ attention: settings.loudness }}
  calm={settings.calm}
/>
```

`settings.wear` says what it wears in each of four slots (`head`, `face`, `body` and `back`), one thing or `'none'` in each. To dress it in a ready-made outfit instead, such as `wizard` or `pyjamas`, use `withOutfit(settings, name)` from `maru-kit/core`, which sets every slot and the trailing cloth at once; `withWear(settings, slot, name)` changes one slot. Settings saved by an earlier version are brought up to date by `sanitizeSettings`, which moves the old single `wearable` into its slot.

What each reference must be:

- **`perch.home`**: the composer's outer element. The avatar stands on its top edge.
- **`perch.stack`**: an element whose **direct children** are the notifications and panels shown above the composer. The avatar rides the topmost child under it. If the panels are not siblings in one container, pass them individually as `perch.ledges` instead.
- **`attentionTarget`**: the control that answers the pending request (the Approve button). While blocked, the avatar looks back and forth between it and the user.

With `perch`, the avatar renders into `document.body` in a `position: fixed` layer and positions itself; where you put the JSX does not matter. On the server, and on the first client render, it is drawn in place and moves to its layer once mounted, so it is safe to server-render. Without `perch` it renders in place and stays where you put it.

Things that break the perch, and how to tell:

| Condition | Effect | Fix |
|---|---|---|
| A ledge is under 2 px tall or narrower than the avatar | It is ignored | Expected for collapsed panels; nothing to do |
| The refs are not attached when the avatar first renders | It appears once they are | Nothing to do |
| A CSS `zoom` on an ancestor of the page | It is drawn in the wrong place | Use the browser's or Electron's zoom factor instead |
| Another layer has a higher `z-index` | It is hidden behind it | Set `perch.zIndex` (default 40) |
| A strict Content Security Policy without inline styles | It renders unstyled | Pass `styleNonce` |

**Check**, in the running app's console:

```js
const el = document.querySelector('.maru-root');
el.dataset.state;                                   // "idle"
el.getBoundingClientRect().bottom;                  // about the composer's top
document.querySelector('<composer selector>').getBoundingClientRect().top;
```

The two numbers should be within about 3 px. Then show a panel above the composer: `bottom` should move to that panel's top within a second.

## Step 6. Settings

Everything a person can choose is one plain object, `AvatarSettings`. Store it per user as JSON; hiding is done by not rendering the component.

```tsx
import { Maru, MaruSettings, sanitizeSettings, settingsToEngineOptions, settingsToProps } from 'maru-kit';

const [settings, setSettings] = useState(() => sanitizeSettings(store.get('avatar')));
useEffect(() => store.set('avatar', settings), [settings]);
// One setting is the engine's: how long before it falls asleep.
useEffect(() => avatar.setOptions(settingsToEngineOptions(settings)), [avatar, settings]);

// In the harness's settings screen:
<MaruSettings value={settings} onChange={setSettings} name="Maru" />

// At the composer:
{settings.enabled && (
  <Maru
    engine={avatar}
    {...settingsToProps(settings)}
    powered={maxEffort}
    perch={{ home: composer, stack: panels, align: settings.align, onAlignChange: (align) => setSettings((now) => ({ ...now, align })) }}
  />
)}
```

- Always read stored settings through `sanitizeSettings`. It fills in anything missing, clamps anything out of range and drops anything it does not know, so settings saved by an older version never break a newer one.
- `<MaruSettings>` is the panel, complete: a live preview, a try-it row, the everyday controls, and a "Fine tuning" group that folds away every other dial the library has (each colour, eye proportions, shading, which parts and emotes show, bounce and snap, timings). Use it as it is where the harness's settings screen can host a React component.
- Everything a person can change is in that one object, so there is nothing left that needs a prop set by hand. What stays in code is wiring, not taste: the tool table, your own props, where it stands (`perch`) and what it looks at.
- If the settings screen must be built in the harness's own toolkit, follow [SETTINGS.md](SETTINGS.md). It specifies every control, the key it changes, its range and default, the layout and the behaviour, and how to check a rebuilt panel against this one. The model needs no React: import `sanitizeSettings`, `settingsToProps` and the control table `FINE_CONTROLS` from `maru-kit/core` and draw the controls from the table.
- Position along the composer (`align`) is not a control: save it from `perch.onAlignChange` when the user drags the avatar.
- Reduced motion needs no setting: `reducedMotion` defaults to `'auto'` and follows the operating system.
- The right-click menu over the avatar's head is the natural place for Hide, Calm mode and "Settings…": pass them as `actions` (README, "The action menu"). It already has the side chat and, while superpowers are on, "Play a superpower". Pass `onOpenMenu` only if you also want a native menu behind a "More…" item.

**Its inner life** is kept separately from the settings, because it is the avatar's state and not the user's choice. Give the engine a key and it looks after itself: `useAvatarEngine({ persistKey: 'avatar-life' })`. Without it the avatar starts fresh at every launch, greets the user again and forgets how the day has gone.

## Step 7. Power-up and feelings

**Power-up.** Pass the max-effort flag: `powered={maxEffort}`. Nothing else is needed. (On the Copilot SDK, `powerEfforts` in the bridge does the same from the session's model changes; use one or the other.)

The flag says the mode is on; the avatar decides how hard to show it. It charges and bursts once when the mode turns on, **blazes only while the agent is working**, settles to a quiet glow with a few embers when the turn ends, flares up again when the next turn starts, and shows nothing while asleep or offline. So leaving max effort on all day does not mean a bonfire over the composer all day.

**Pastimes.** Nothing to wire. Every 15 to 20 minutes, while it is idle (waking itself from a nap for it, for up to an hour after anyone was last about) or waiting on quiet work, it does something for itself (sips coffee, watches a film, is visited by a cat; 39 in all, each with three to five ways of turning out and a feeling that follows from it). They stop the moment anything real happens. Offer the user a switch for `behavior.pastimes` next to calm mode, and do not send `pastime` events on a timer of your own: the avatar already schedules them.

**Superpowers.** Off unless the user switches them on (`superpowers` in the settings object). On, an Alt+click makes it perform a special move, a different one each time, and the right-click menu gains "Play a superpower"; there is nothing to wire. Only with `actionMenu={false}` and a menu of your own do you add a "Superpower" item, shown only while the setting is on, that calls `avatar.send({ type: 'superpower' })`. Never send that event from a timer or in response to what the agent does: they play only when the user asks. They draw outside the avatar's box for a few seconds (a beam off to the right, a glow around it), so do not clip the avatar's container.

The moves are a separate chunk, fetched the first time one is wanted, so a request made meanwhile waits for it (up to 15 seconds). To have them ready when the setting is switched on, call `loadSuperpowers()` then. To have them in the main bundle instead (a bundler that cannot split code, an offline app, or a server), import `SUPERPOWER_LIBRARY` from `maru-kit/superpowers` and call `registerSuperpowers(SUPERPOWER_LIBRARY)` once at start-up.

**Its mood.** Also nothing to wire. Finished turns lift its spirits, failures and failing tools wind it up, long work wears it out, and rest undoes all three; that shows on its face and in what it does with its free time. The one word for it is `avatar.getSnapshot().mood`. Do not set it from the harness: it is only honest if it follows the events.

**Feelings that need nothing from you.** These follow from the facts in Step 2:

| It shows | Because the bridge sent |
|---|---|
| Pleased, clapping | `turn_done` |
| Despair, tears, a bandage afterwards | `turn_failed` |
| A wince; annoyed on the second within 25 s | `tool_end` with `ok: false` |
| Pleading, waving, a big `!` or `?` | `needs_input` |
| Bored | two minutes busy with no heartbeat events |
| Drowsy, then asleep | no events for `sleepAfterMs` (30 min) while idle; drowsy for the last minute |

**Feelings you send.** For anything those facts cannot say:

```ts
avatar.send({ type: 'celebrate' });                    // a real milestone
avatar.send({ type: 'express', emotion: 'love' });     // thumbs up
avatar.send({ type: 'express', emotion: 'sad' });      // thumbs down
avatar.send({ type: 'express', emotion: 'greet' });    // a session opens
```

The thirty are in `EMOTIONS`: joy, laugh, love, proud, determined, greet, yes, no, shock, confused, nervous, embarrassed, sad, cry, angry, sleepy, relieved, smug, curious, bored, awe, disgust, mischief, grateful, excited, scared, sulk, shy, exhausted, panic. Each lasts one to three seconds and then it goes back to mirroring the agent.

Only send a feeling when the harness has a real signal for it. The library does not read the conversation and cannot tell whether an answer was good; do not add a classifier to guess. Unused feelings are fine.

Keep `celebrate` rare. It is three seconds of confetti; on every turn it becomes noise. `turn_done` already shows it is pleased.

**What it costs.** Nothing to wire here either, but worth knowing before someone asks. It draws about 60 frames a second while something moves and 30 at rest, whatever the screen's refresh rate, and only writes what changed; asleep it takes about 23 ms of main-thread time per second, busy about 92 ms (measured in a browser, not in the harness: measure there too, with the harness's own profiler). Off screen it repaints twice a second, and not at all while the window is hidden; a perched avatar keeps its full rate while it walks, falls or is held, even if its composer is off screen. `npm run bench` in the library reproduces the numbers.

**The clock.** Send events without a time unless the harness has a reason to stamp them, and then use the same clock as the engine (`performance.now()` by default), never `Date.now()`. The engine protects itself if this goes wrong (a time more than a second ahead of its clock is replaced by the clock; a clock that jumps back is taken up from where it was), but an honest clock keeps `explain()` honest.

## Letting people talk to it (optional)

The avatar can take a spoken question and show an answer, but it neither hears nor thinks. The harness supplies two async functions and gives them to `createConversation`:

```ts
const talk = createConversation(avatar, {
  listen: (io) => recogniseSpeech(io),              // resolves with the words heard
  answer: (question, io) => askModel(question, io), // sends the answer through io.add or io.set
});

<Maru engine={avatar} conversation={talk} />         // adds "Talk" to the action menu
```

Both functions must resolve or reject in the end. Check that the browser or device can recognise speech before offering a microphone button. The conversation times out a listen after `maxListenMs` (30 seconds) and an answer that stops moving after `maxAnswerMs` (60 seconds); the engine has its own, `listenTimeoutMs` and `answerTimeoutMs`, as a second line of defence. The README section [Talking with it](README.md#talking-with-it) has the phases, the behaviour in each case and a working example, and [API.md](API.md#talking-with-it) lists every type.

## Step 8. Verify

Three levels. Do all three.

**1. The bridge test from Step 3 passes.**

**2. State follows the harness.** In the running app, do each action and read `document.querySelector('.maru-root').dataset`:

| Do this in the harness | `state` | Also |
|---|---|---|
| Nothing | `idle` | |
| Type in the composer | `watching` | Back to `idle` 1.5 s after you stop |
| Send a message | `thinking`, then others | Never `idle` until the turn ends |
| A tool is running | `working` | A dot circles it; it holds the prop for that tool's kind |
| Text is arriving | `streaming` | |
| An approval prompt appears | `needs_input` | `tone` is `attention`; it has hopped onto the prompt's panel |
| Answer the prompt | back to the working states | |
| The turn completes | `idle` | `reaction` is `done` for about 1.5 s |
| Cancel a turn midway | `idle` | `reaction` is not `done` or `failed` |
| A turn errors | `idle` | `reaction` is `failed`; `tone` is `error` briefly |
| Turn on max effort | unchanged | `powered` is `"true"`; `tone` is `power` |
| Leave it alone for 30 min, pointer still (or `sleepAfterMs: 5_000` to check quickly) | `sleeping` | Hovering over it wakes it |

**3. Soak.** Run one long real task (ten minutes or more, many tool calls, at least one approval). Afterwards the state must be `idle` with no dots left circling. If it is stuck in `thinking` or `working`, a turn or a tool was never ended: go back to rules 2 and 4.

## Symptoms and causes

When it looks stuck, ask it. `avatar.explain()` returns what it is showing, why, and everything it believes is still open (the open turn and how long it has been open, running tool ids, pending request ids, the last event, how many events it ignored). Log that before reading the table below.

| Symptom | Cause | Fix |
|---|---|---|
| Stuck on thinking after the agent finished | A turn was never ended, usually on cancel, error or abort | Rule 2: send `turn_stopped` or `turn_failed` on that path |
| Busy again a moment after the turn ended | A tool or text event arrived after `turn_done` and reopened the turn | Send the turn end last, or send `turn_stopped` when the stragglers finish |
| Dots keep circling for ever | `tool_end` missing, or its id differs from `tool_start` | Rule 4 |
| Stays amber after the user answered | `input_resolved` not sent on dismiss or timeout, or sent with a different id | Rule 5 |
| Stops asking while a second approval is still open | Requests sent without ids, so one answer resolved both | Rule 5: pass ids |
| Looks frozen or bored during real work | Heartbeats not forwarded | Rule 6 |
| Holds no prop while a tool runs | The tool is not in the tool table, its kind is `other`, or the call ended in under about 170 ms | Rule 7: check `tools.unknown()`. Very fast calls deliberately show no prop |
| Events seem to be ignored | They are malformed: no `type`, an unknown one, a tool call without an id | Pass `onInvalid` to the engine and log what it reports; `explain().ignoredEvents` counts them |
| Three dots over its head, prop hanging still | Nothing wrong: a tool is running and nothing has arrived from it for about ten seconds | Forward the tool's output as `tool_progress` if it has any |
| Winces or gets angry during normal work | Expected outcomes reported as `ok: false` | Rule 8 |
| Clapping when the user cancelled | `turn_done` sent for a cancel | Rule 3 |
| Flickers between states | The bridge is debouncing, batching or re-sending | Rule 1: send each fact once, when it happens |
| Reacts twice to everything | The bridge is connected twice | Return the disconnect function from the effect |
| In the wrong place, or not on the panel | Wrong element for `home` or `stack`, or a CSS `zoom` | Step 5 |
| Stuck on `working` or `thinking` after the agent has stopped | A turn or tool call was never ended, and the bridge cannot end it | Find the missing end event first (rules 2 and 4). As a last resort set `stuckAfterMs` in the engine options, longer than the longest real silence, and log `onStuck`; `explain().gaveUp` counts how often it gave up. See [API.md](API.md#engineoptions) |
| Unstyled: black shapes, no colour | Inline styles blocked by CSP | `styleNonce` |
| Empty boxes where lettering should be | No Japanese font installed | `behavior={{ emotes: { sfx: false } }}` |
| Asleep after the agent has worked in the background | Nothing wrong with the avatar: `sleep` was sent on blur. The agent's states show while it works, and it goes back to sleep after, until a person does something | Send `sleep` only if that is wanted |
| It keeps listening, or never answers | The `listen` or `answer` function has not resolved or rejected. Until a timeout ends the exchange, nothing else does: the conversation gives up after `maxListenMs` or `maxAnswerMs` and shows that it failed, and the engine's own limits (`listenTimeoutMs`, `answerTimeoutMs`) apply only once the conversation has stopped reporting | Make the hook resolve or reject when its work ends, and log `onError`. `explain().talk` shows the phase (`listening`, `thinking` or `speaking`) and the id of the exchange |

## Do not

- Do not modify the library or depend on anything not exported from `maru-kit` or `maru-kit/core`.
- Do not compute the avatar's state in the harness and try to force it. There is no "set state" call on purpose.
- Do not add timers, throttles or queues to the bridge.
- Do not render more than one avatar for the same engine in the same window.
- Do not send feelings on a guess about the conversation's mood.
- Do not ship it without the hide setting.

## Done when

- [ ] The survey table from Step 2 is filled in, with a file and symbol for every required fact.
- [ ] The bridge is one module with no state, and its test passes, including the three turn outcomes and two pending approvals.
- [ ] The avatar stands on the composer and rides a panel that appears above it.
- [ ] Every row of the Step 8 table behaves as listed.
- [ ] A ten-minute real task ends with the state `idle` and nothing circling it.
- [ ] Cancelling a turn shows neither celebration nor despair.
- [ ] The tool table lists every tool the harness registers, `tools.problems` is empty, and a full real task leaves `tools.unknown()` empty.
- [ ] `onInvalid` is wired to the log and reports nothing during a real task.
- [ ] The settings object is stored per user, read back through `sanitizeSettings`, and survives a restart; so does the avatar's inner life.
- [ ] The position saved from dragging survives a restart.
- [ ] It was checked in the harness's light and dark themes.
- [ ] Anything that could not be done through events and props is written up for the human.

## Reference

**Which state wins**, highest first: `needs_input`, `offline`, `compacting`, `working`, `streaming`, `thinking`, `watching`, `idle`, `sleeping`. A higher state takes over at once; a lower one waits 300 ms.

**Which reaction wins**, highest first: failed; done and celebrate; dizzy and on-demand feelings; a tool failure and waking; the small ones (acknowledging a message, poke, pet). A reaction never interrupts a higher one.

**What a turn end clears**: thinking, streaming, compacting, every pending request, and every running tool. It leaves subagents (they may outlive the turn; end each with `subagent_end`), `offline`, and the power-up.

**What begins a turn**: `message_sent`, `thinking_start`, `stream_start`, `tool_start`. Not `subagent_start`.

**Engine options** (`useAvatarEngine({...})` or `createAvatarEngine({...})`): `sleepAfterMs` 1 800 000, `watchMs` 1 500, `minHoldMs` 300, `minToolMs` 450, `failedToolMs` 700, `energyHalfLifeMs` 3 000, `typingHalfLifeMs` 500, `energyPerEvent` 0.6, `verdictDedupeMs` 800, `drowsyMs` 60 000, `pokesForDizzy` 4, `pokeWindowMs` 2 500, `maxTools` 64, `maxSubagents` 32, `reactionMs` (the length of each reaction), `stuckAfterMs` 0 (never gives up), `listenTimeoutMs` 15 000, `answerTimeoutMs` 30 000, `now` (a clock, for tests). Ranges and callbacks are in [API.md](API.md#engineoptions).

**Extra content.** A pack adds wearables, feelings, pastimes, drawings, superpowers, outfits, colour sets and temperaments without changing the library: see the README section [Packs: adding your own](README.md#packs-adding-your-own) and [API.md](API.md#packs). A pack's wearable is worn in the slot its `place` names, and appears in the settings panel's wardrobe under that place; its outfits, colour sets and temperaments appear in the panel beside the built-in ones, under their titles.

**Reading the engine**: `avatar.getSnapshot()` gives `{ state, reaction, toolCount, subagentCount, needsReason, powered, mood }`; `avatar.explain()` says why; `avatar.getLife()` returns its inner life; `avatar.subscribe(fn)` calls back when it changes; `describeSnapshot(snapshot)` gives a plain-language phrase such as "running 2 tools". The component's root is `.maru-root` and carries `data-state`, `data-reaction`, `data-tone`, `data-powered`, and `data-pastime` while a pastime plays.

Full prop, colour, look and behaviour tables are in [README.md](README.md).
