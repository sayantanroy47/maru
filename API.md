# Maru API reference

Maru is an animated SVG mascot that mirrors the state of an AI coding tool. It is published as the npm package `maru-buddy`, with a headless TypeScript engine and React components. This page documents every public export of both entry points.

For narrative guides, see [README.md](README.md) (overview and guides), [INTEGRATION.md](INTEGRATION.md) (step-by-step wiring) and [SETTINGS.md](SETTINGS.md) (the settings panel and every control). Signatures here are condensed from `src/core` and `src/react`; the source is the authority.

## Entry points

### `maru-buddy`

The React components and hooks. It also re-exports everything from `maru-buddy/core`. React 18 or later is a peer dependency.

```ts
import { Maru, useAvatarEngine, createAvatarEngine, resolveConfig } from 'maru-buddy';
```

### `maru-buddy/core`

The headless engine. It has no React dependency and can be used from any framework. Its entry point is `src/core/index.ts`.

```ts
import { createAvatarEngine, describeSnapshot, guessToolKind } from 'maru-buddy/core';
```

## Contents

- [React components and hooks](#react-components-and-hooks): `Maru`, `MaruProps`, `MaruSprite`, `MaruSpriteProps`, `MaruSettings`, `MaruSettingsProps`, `useAvatarEngine`, `AVATAR_SIZES`, `AvatarSize`, `AvatarPerch`, `ElementLike`
- [The engine](#the-engine): `AvatarEngine`, `createAvatarEngine`, `EngineOptions`, `EngineDiagnosis`, `describeSnapshot`, `guessToolKind`
- [Events and state](#events-and-state): `AvatarEvent`, `AvatarSnapshot`, `AvatarView`, `BaseState`, `ReactionType`, `Tracked`, `ToolKind`, `NeedsReason`, `Emotion`, `EMOTIONS`, `EMOTION_MS`, `PASTIMES`, `PASTIME_MOODS`, `PastimeName`, `PastimeMood`
- [Configuration](#configuration): `AvatarConfig`, `AvatarLook`, `AvatarBehavior`, `AvatarEmotes`, `AvatarColors`, `COLOR_VARIABLES`, `PALETTES`, `PaletteName`, `PERSONALITIES`, `PersonalityName`, `DEFAULT_CONFIG`, `resolveConfig`, `DeepPartial`, `ConfigOverrides`
- [Settings](#settings): `AvatarSettings`, `AvatarFineTuning`, `FineLook`, `FineBehavior`, `FineEmotes`, `DEFAULT_SETTINGS`, `FineSectionName`, `FINE_SECTIONS`, `FineGroup`, `FineControl`, `FINE_CONTROLS`, `sanitizeSettings`, `SettingsProps`, `settingsToProps`, `settingsToEngineOptions`, `effectiveConfig`, `isFineSet`, `fineValue`, `setFine`, `fineChanges`, `resetFine`, `withPersonality`, `withPalette`
- [Tools and props](#tools-and-props): `defineTools`, `ToolLook`, `ToolTableOptions`, `ToolTable`, `defineProps`, `PropDef`, `PropShape`, `PropPoint`, `PropHold`, `PropMotion`, `PropEmit`, `PropPaint`, `PropRegistry`, `BUILT_IN_PROPS`, `BuiltInProp`, `isBuiltInProp`, `MAX_PROP_SHAPES`, `DEFAULT_PROP_SIZE`, `checkProp`, `fitProp`, `PropFit`
- [Pastimes](#pastimes-1): `PastimeDef`, `PastimeStage`, `PastimeVersion`, `PoseMoment`, `StageKit`, `bell`, `PASTIME_MS`, `PASTIME_VERSIONS`, `PASTIME_LEANINGS`, `pastimeFeelings`
- [Superpowers](#superpowers): `SuperpowerDef`, `SuperKit`, `SUPERPOWERS`, `SUPERPOWER_NAMES`, `superpowerTitle`, `stageZoom`
- [Physics](#physics): `Toss`, `Flight`, `tossAt`, `springAt`, `arcAt`, `jitter`
- [Life and day](#life-and-day): `AvatarLife`, `NEUTRAL_LIFE`, `LifeMood`, `lifeMood`, `DayPart`, `dayPart`, `sanitizeLife`
- [World and ledges](#world-and-ledges): `World`, `Ledge`, `WorldMode`, `WorldOptions`, `WorldFrame`
- [Rendering your own (low level)](#rendering-your-own-low-level): `Animator`, `AnimatorOptions`, `AnimatorInputs`, `Frame`, `ElectronFrame`, `EyeFrame`, `RippleFrame`, `EmoteKind`, `EmoteFrame`, `Tone`, `SpriteFrame`, `ParticleSpec`, `WorldInput`, `FlairFrame`, `BODY_RADIUS`, `TOOL_RING`, `SUBAGENT_RING`, `MAX_TOOL_ELECTRONS`, `MAX_SUBAGENT_ELECTRONS`, `TRAIL_GHOSTS`, `MAX_EMOTES`, `MAX_BACKDROP`, `MAX_ARCS`, `MAX_WORN`, `MAX_HELD`, `MAX_RIPPLES`, `MAX_SPRITE_SHAPES`, `SPRITES`, `SpriteKind`, `Shape`, `Paint`, `FxName`, `FX_NAMES`, `WEARABLES`, `WearableName`, `TOOL_PROPS`, `TOP_WEARABLES`, `FACE_WEARABLES`

## React components and hooks

Imported from `maru-buddy`. These need React 18 or later.

### `Maru`

```ts
function Maru(props: MaruProps)
```

The avatar. It mirrors `engine` and paints each frame straight into the DOM, so React re-renders only when the props or the engine's snapshot change. With `perch` it moves into a layer on `document.body` and stands on the host's UI. See [`MaruProps`](#maruprops) for every prop, and the README's [Standing on your UI](README.md#standing-on-your-ui) section for perching.

### `MaruProps`

```ts
interface MaruProps {
  engine: AvatarEngine;
  size?: AvatarSize;
  perch?: AvatarPerch;
  attentionTarget?: ElementLike;
  palette?: PaletteName;
  colors?: Partial<AvatarColors>;
  look?: Partial<AvatarLook>;
  personality?: PersonalityName;
  behavior?: DeepPartial<AvatarBehavior>;
  customProps?: PropRegistry;
  powered?: boolean;
  calm?: boolean;
  reducedMotion?: boolean | 'auto';
  trackCursor?: boolean;
  interactive?: boolean;
  getCaretPoint?: () => { x: number; y: number } | null;
  onSideChat?: () => void;
  onOpenMenu?: (position: { x: number; y: number }) => void;
  label?: string;
  styleNonce?: string;
  className?: string;
  style?: CSSProperties;
}
```

Only `engine` is required. The defaults below are the values the component uses when a prop is left out. The `look` and `behavior` fields are listed in [`AvatarLook`](#avatarlook) and [`AvatarBehavior`](#avatarbehavior).

| Prop | Type | Default | Description |
|---|---|---|---|
| `engine` | `AvatarEngine` | required | The engine to mirror. Create one with `useAvatarEngine()` or `createAvatarEngine()`. |
| `size` | `AvatarSize` | `'medium'` | Width and height of the body's box: a preset name or CSS pixels. Rings, props and symbols paint outside it. A non-numeric or non-positive number falls back to 44. |
| `perch` | `AvatarPerch` | none | Stand on the host's UI and follow it. Without it the avatar renders in place. |
| `attentionTarget` | `ElementLike` | none | The element that needs the user's answer. When blocked, the avatar looks between it and the user. |
| `palette` | `PaletteName` | none | A ready-made colour set. `colors` overrides individual entries. |
| `colors` | `Partial<AvatarColors>` | none | Any CSS colours. Unset ones fall back to the palette, then to the `--maru-*` custom properties. |
| `look` | `Partial<AvatarLook>` | none | How it is drawn: shading, eye proportions, wearable and which parts show. |
| `personality` | `PersonalityName` | `'balanced'` | A named temperament to start `behavior` from. |
| `behavior` | `DeepPartial<AvatarBehavior>` | none | How it moves and what it reacts to. Overrides the personality. |
| `customProps` | `PropRegistry` | none | Props you drew, by name, for your own tools. Build it once with `defineProps`, outside the component. |
| `powered` | `boolean` | none | The powered-up form. When given, the avatar sends `power_up` and `power_down` for you. Leave it out to send those events yourself. |
| `calm` | `boolean` | `false` | Status only: the `calm` personality, no cursor tracking, no play. |
| `reducedMotion` | `boolean \| 'auto'` | `'auto'` | Still poses instead of animation. `'auto'` follows the operating system setting. |
| `trackCursor` | `boolean` | `true` | Follow the pointer with the eyes, and treat pointer movement as user activity. |
| `interactive` | `boolean` | `true` | Poke, pet, drag and flick. |
| `getCaretPoint` | `() => { x: number; y: number } \| null` | none | Viewport coordinates of the text caret, so the avatar can watch typing. |
| `onSideChat` | `() => void` | none | Called on double-click, or on Enter when focused. |
| `onOpenMenu` | `(position: { x: number; y: number }) => void` | none | Your own menu. With the action menu on it is the menu's last item, "More…"; with `actionMenu={false}`, it is called on right-click or on the context-menu key when focused. |
| `actionMenu` | `boolean` | `true` | A right-click, the context-menu key or Shift+F10 opens a small text-only bubble just above its head: "Open side chat" (with `onSideChat`), "Play a superpower" (while those are on), your `actions`, and "More…" (with `onOpenMenu`). With only one item, a right-click does that one. Colours: `--maru-menu-bg`, `-fg`, `-muted`, `-border`, `-hover`, `-focus`. |
| `actions` | `readonly MaruAction[] \| ((builtIn: readonly MaruAction[]) => readonly MaruAction[])` | none | Choices of your own for the menu, each `{ id, label, onSelect, disabled? }`. A list goes after the built-in ones and before "More…"; a function gets the built-in ones and returns the whole menu (at most twelve). |
| `label` | `string` | `'Maru'` | The name used in the accessible label. |
| `styleNonce` | `string` | none | A nonce for the stylesheet the avatar injects. Needed only if the Content Security Policy does not allow inline styles. |
| `className` | `string` | none | Class name added to the root element. |
| `style` | `CSSProperties` | none | Inline style for the root element. |

### `MaruSprite`

```ts
function MaruSprite(props: MaruSpriteProps)
```

One drawing on its own, in the avatar's colours, as a small inline SVG. It is for a wardrobe picker, a settings preview or a legend of what the props mean. With `onBody` it draws the body beneath the drawing, so a wearable sits where it would on the avatar.

### `MaruSpriteProps`

```ts
interface MaruSpriteProps {
  kind?: SpriteKind;
  prop?: PropDef;
  size?: number;
  onBody?: boolean;
  palette?: PaletteName;
  colors?: Partial<AvatarColors>;
  styleNonce?: string;
  className?: string;
}
```

| Prop | Type | Default | Description |
|---|---|---|---|
| `kind` | `SpriteKind` | none | A built-in drawing. Nothing is drawn if neither `kind` nor `prop` is given. |
| `prop` | `PropDef` | none | A prop of your own, fitted the way the avatar holds it. Only the first `MAX_PROP_SHAPES` shapes are drawn. |
| `size` | `number` | `48` | Width and height in CSS pixels. |
| `onBody` | `boolean` | `false` | Draw the body underneath, for wearables. |
| `palette` | `PaletteName` | none | A colour set. |
| `colors` | `Partial<AvatarColors>` | none | Individual colours, applied over `palette`. |
| `styleNonce` | `string` | none | See `MaruProps.styleNonce`. |
| `className` | `string` | none | Class name added to the root element. |

### `useAvatarEngine`

```ts
function useAvatarEngine(options?: EngineOptions & { persistKey?: string }): AvatarEngine
```

Creates one engine for the lifetime of the component that calls it. `options` are passed to `createAvatarEngine`, except `persistKey`. With `persistKey`, the engine's inner life is read from `localStorage` under that key when it is created, and saved every 15 seconds, on `pagehide` and on unmount, so the avatar keeps the same character after a restart. Storage errors are ignored, and the avatar starts fresh.

### `AVATAR_SIZES`

```ts
const AVATAR_SIZES = { small: 32, medium: 44, large: 60 } as const;
```

The preset body sizes in CSS pixels, for the `size` prop.

### `AvatarSize`

```ts
type AvatarSize = keyof typeof AVATAR_SIZES | number;
```

A preset name from `AVATAR_SIZES`, or a number of CSS pixels.

### `AvatarPerch`

```ts
interface AvatarPerch {
  home: ElementLike;
  stack?: ElementLike;
  ledges?: ElementLike[];
  align?: number;
  onAlignChange?: (align: number) => void;
  zIndex?: number;
}
```

Lets the avatar stand on the host's UI and follow it as the UI changes. The avatar always rides the topmost ledge above the composer.

| Field | Type | Default | Description |
|---|---|---|---|
| `home` | `ElementLike` | required | The composer. The avatar lives here when nothing is stacked above it. |
| `stack` | `ElementLike` | none | An element whose direct children are the panels and notifications above the composer. |
| `ledges` | `ElementLike[]` | none | Any other elements the avatar may stand on. |
| `align` | `number` | `0.08` | 0 to 1: where along the composer's top edge the avatar lives. |
| `onAlignChange` | `(align: number) => void` | none | Called when the user drags or throws the avatar somewhere new. Store the value and pass it back as `align`. |
| `zIndex` | `number` | `40` | The z-index of the floating layer. |

### `ElementLike`

```ts
type ElementLike = Element | RefObject<Element | null> | null | undefined;
```

An element, a React ref to one, or nothing. Every element the avatar reads for layout accepts this type.

### `MaruSettings`

```ts
function MaruSettings(props: MaruSettingsProps)
```

The settings panel, with a live preview of the avatar. It is controlled: pass `value` and `onChange`, and store the value however you store settings. It carries its own styles, follows light and dark, and takes its accent colour from the avatar's colour. Every control is described in [SETTINGS.md](SETTINGS.md).

### `MaruSettingsProps`

```ts
interface MaruSettingsProps {
  value: AvatarSettings;
  onChange: (next: AvatarSettings) => void;
  engine?: AvatarEngine;
  name?: string;
  theme?: 'auto' | 'light' | 'dark';
  styleNonce?: string;
  className?: string;
  style?: CSSProperties;
}
```

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` | `AvatarSettings` | required | The whole settings object. |
| `onChange` | `(next: AvatarSettings) => void` | required | Called with the whole object every time a setting changes. |
| `engine` | `AvatarEngine` | own engine | The engine the preview mirrors. Without it the panel keeps an engine of its own, so trying things never touches the real avatar. |
| `name` | `string` | `'Maru'` | The name shown in the header and labels. |
| `theme` | `'auto' \| 'light' \| 'dark'` | `'auto'` | `'auto'` follows the system's light or dark setting. |
| `styleNonce` | `string` | none | A nonce for the injected stylesheet, if the Content Security Policy needs one. |
| `className` | `string` | none | Class name added to the root element. |
| `style` | `CSSProperties` | none | Inline style for the root element. |

## The engine

Imported from `maru-buddy/core`. The engine turns a stream of harness events into one state at a time. Facts (what is running, what is pending) update at once. The state that is shown follows them: a more urgent state takes over immediately, and a calmer one waits out a minimum hold so the avatar does not flicker. See the README section [An engine that is hard to break](README.md#an-engine-that-is-hard-to-break) and the INTEGRATION section [Reference](INTEGRATION.md#reference) for the precedence rules.

### `AvatarEngine`

```ts
class AvatarEngine {
  constructor(options?: EngineOptions);
  now(): number;
  send(event: AvatarEvent, at?: number): void;
  tick(at?: number): void;
  read(at?: number): AvatarView;
  explain(at?: number): EngineDiagnosis;
  getSnapshot: () => AvatarSnapshot;
  getLife(): AvatarLife;
  setOptions(options: Omit<EngineOptions, 'now' | 'wallClock' | 'life' | 'onInvalid'>): void;
  subscribe: (listener: () => void) => () => void;
}
```

The engine's public members are listed below, in source order. It keeps all its state private. `getSnapshot` and `subscribe` are arrow-function properties, so they can be passed to `useSyncExternalStore` without binding.

#### `constructor(options?)`

Creates an engine. Its clock is `options.now` if given, otherwise `performance.now()`, falling back to `Date.now()`. Its inner life starts from `options.life`. Timing options that are not finite numbers are ignored. See [`EngineOptions`](#engineoptions).

#### `now()`

Returns the engine's clock in milliseconds. Renderers should use this, so that their times line up with the engine's.

#### `send(event, at?)`

Tells the engine that something happened. `at` is the event's time on the engine's clock, in milliseconds; leave it out to use the current time. Time never runs backwards: an earlier `at` is taken as the last time seen. An event the engine cannot use is ignored and reported through `onInvalid`, and `send` never throws. An event sent from inside a listener is queued and handled, in order, once the current event is done.

The engine rejects these, and reports each through `onInvalid`:

- a value that is not an object, or has no `type`, or has a `type` it does not know;
- `tool_start`, `tool_end`, `subagent_start` or `subagent_end` without an `id` (a non-empty string or a number);
- `express` with an `emotion` that is not in `EMOTIONS`;
- `superpower` with a `name` that is not text;
- `pastime` or `pastime_end` with a `name` not in `PASTIMES`, a `mood` not in `PASTIME_MOODS`, or a `feeling` that is neither in `EMOTIONS` nor `'none'`; `pastime_end` also needs a `name`;
- `life` without a `set` object.

#### `stir(at?)`

Wakes it from a nap of its own accord. The animator calls this when a pastime is due while it sleeps from inactivity (see `behavior.pastimeWakeMs`); a host has no need to. It is not activity: `lastActivityAt` stays where it was, so it dozes off again on the usual timer. Ignored unless it is asleep from inactivity, and never overrides a `sleep` request.

#### `tick(at?)`

Advances everything that changes with time: reactions expire, held states release, finished tools leave, and it falls asleep. Call it regularly. The React component does so on every frame. It does nothing while an event is being handled.

#### `read(at?)`

Returns the full [`AvatarView`](#avatarview) for one frame. It does not change the engine, so call `tick` first.

#### `explain(at?)`

Returns an [`EngineDiagnosis`](#enginediagnosis): the shown state, the reason for it, how long the current turn has been open, and what is still running or waiting. Use it when the avatar looks stuck. A turn that never ends is the usual cause.

#### `getSnapshot`

```ts
getSnapshot: () => AvatarSnapshot
```

Returns the current [`AvatarSnapshot`](#avatarsnapshot). It is the same object until something in it changes, which makes it safe to pass to `useSyncExternalStore`.

#### `getLife()`

```ts
getLife(): AvatarLife
```

Returns a copy of the engine's inner life. Save it, and pass it back as the `life` option next time.

#### `setOptions(options)`

Changes the timing options: any [`EngineOptions`](#engineoptions) except `now`, `wallClock`, `life` and `onInvalid`. Values that are not finite numbers are ignored. Each value is raised to a minimum: `sleepAfterMs` to 1000, `energyHalfLifeMs` to 50, `maxTools` and `maxSubagents` to 1, and the rest to 0. It then re-evaluates the state. Its use with the settings panel is described in [SETTINGS.md](SETTINGS.md).

#### `subscribe`

```ts
subscribe: (listener: () => void) => () => void
```

Adds a listener, which is called when the snapshot changes. It returns a function that removes the listener. A listener that throws is reported with `console.error`, and the others still run.

### `createAvatarEngine`

```ts
function createAvatarEngine(options?: EngineOptions): AvatarEngine
```

Returns `new AvatarEngine(options)`.

### `EngineOptions`

```ts
interface EngineOptions {
  now?: () => number;
  wallClock?: () => Date;
  sleepAfterMs?: number;
  watchMs?: number;
  minHoldMs?: number;
  minToolMs?: number;
  failedToolMs?: number;
  energyHalfLifeMs?: number;
  maxTools?: number;
  maxSubagents?: number;
  life?: Partial<AvatarLife>;
  onInvalid?: (event: unknown, problem: string) => void;
}
```

| Option | Default | Description |
|---|---|---|
| `now` | `performance.now()`, else `Date.now()` | The clock, in milliseconds. Pass a fake clock in tests. |
| `wallClock` | `() => new Date()` | The time of day, for morning and night. |
| `sleepAfterMs` | `1800000` | Dozes off after this long with no user or agent activity (a finished pastime also keeps it up), looking drowsy for the last minute. When tired it sleeps sooner. Asleep, an agent event, typing, `wake` (the pointer over it) or a pastime coming due wakes it; a pointer moving elsewhere (`user_active`) does not. |
| `watchMs` | `1500` | Keeps looking at the composer this long after the last keystroke. |
| `minHoldMs` | `300` | A state must be shown at least this long before a calmer one replaces it. |
| `minToolMs` | `450` | A tool's electron stays at least this long, so short calls are still seen. |
| `failedToolMs` | `700` | A failed tool's electron lingers this long after it ends. |
| `energyHalfLifeMs` | `3000` | The half-life of the activity energy. |
| `maxTools` | `64` | The most tool calls tracked at once. Beyond that, the oldest is dropped. |
| `maxSubagents` | `32` | The most subagents tracked at once. Beyond that, the oldest is dropped. |
| `life` | neutral | The inner life to start from: what `getLife()` returned last time. |
| `onInvalid` | none | Called with each event the engine could not use, and the reason. |

### `EngineDiagnosis`

```ts
interface EngineDiagnosis {
  state: BaseState;
  why: string;
  turnOpenForMs: number | null;
  runningTools: string[];
  runningSubagents: string[];
  pendingRequests: string[];
  lastEvent: string | null;
  ignoredEvents: number;
}
```

Returned by [`explain`](#explainat). It describes what the engine believes is still open.

| Field | Description |
|---|---|
| `state` | The state being shown. |
| `why` | Plain-language reason for that state. |
| `turnOpenForMs` | How long the current turn has been open, or `null` if none is. |
| `runningTools` | Ids of tool calls that have not ended. |
| `runningSubagents` | Ids of subagents that have not ended. |
| `pendingRequests` | Ids of requests waiting on the user. An unnamed request is counted as `(unnamed)`. |
| `lastEvent` | The type of the last event accepted, or `null`. |
| `ignoredEvents` | How many events have been ignored because they could not be used. |

### `describeSnapshot`

```ts
function describeSnapshot(snapshot: AvatarSnapshot): string
```

Returns a short phrase for an accessible label. For example: `'the turn failed'`, `'finished'`, `'asleep'`, `'idle'`, `'watching you type'`, `'thinking'`, `'writing a response'`, `'running 2 tools'`, `'waiting on subagents'`, `'compacting context'`, `'offline'`, `'waiting for your answer'` and `'waiting for your approval'`. In the active states it starts with `powered up, ` when the avatar is powered up. It appends the number of running subagents when there are any.

### `guessToolKind`

```ts
function guessToolKind(name: string): ToolKind
```

Guesses the kind of a tool from its name, for trying things out. It tests the lower-cased name against word patterns in this order: `web`, `search`, `edit`, `shell`, `read`, and returns `other` when none match. Its source comment says that a real integration should state each tool's kind instead. [`defineTools`](#definetools) does that.

## Events and state

Imported from `maru-buddy/core`. Events go in through [`send`](#sendevent-at), and state comes out through [`read`](#readat) and [`getSnapshot`](#getsnapshot).

### `AvatarEvent`

```ts
type AvatarEvent =
  | { type: 'user_typing' } | { type: 'user_active' } | { type: 'message_sent' }
  | { type: 'thinking_start' } | { type: 'thinking_end' }
  | { type: 'stream_start' } | { type: 'stream_delta' } | { type: 'stream_end' }
  | { type: 'activity' } | { type: 'turn_done' } | { type: 'turn_failed' } | { type: 'turn_stopped' }
  | { type: 'tool_start'; id: string; kind?: ToolKind; prop?: string }
  | { type: 'tool_progress'; id: string }
  | { type: 'tool_end'; id: string; ok?: boolean }
  | { type: 'subagent_start'; id: string }
  | { type: 'subagent_end'; id: string; ok?: boolean }
  | { type: 'needs_input'; reason?: NeedsReason; id?: string }
  | { type: 'input_resolved'; id?: string }
  | { type: 'compact_start' } | { type: 'compact_end' }
  | { type: 'offline' } | { type: 'online' } | { type: 'celebrate' }
  | { type: 'express'; emotion: Emotion; ms?: number }
  | { type: 'pastime'; name?: PastimeName; version?: string; mood?: PastimeMood; feeling?: Emotion | 'none' }
  | { type: 'superpower'; name?: string }
  | { type: 'pastime_end'; name: PastimeName; good?: boolean; greeting?: boolean }
  | { type: 'life'; set: Partial<AvatarLife> }
  | { type: 'power_up' } | { type: 'power_down' } | { type: 'sleep' } | { type: 'reset' }
  | { type: 'poke'; dir?: number } | { type: 'pet' } | { type: 'flick' };
```

The union of every event the engine accepts: 36 variants, listed in the table below. Events that name a tool call or subagent need an `id`, and the same `id` must be used to end it.

| `type` | Payload | Meaning |
|---|---|---|
| `user_typing` | none | A keystroke in the composer. |
| `user_active` | none | Any other sign that the user is present, such as pointer movement or focus. Keeps it awake and counts as someone about, but does not wake it once asleep. |
| `wake` | none | Wakes it gently. The component sends it when the pointer comes over the avatar. |
| `message_sent` | none | The user submitted a message. Starts a turn. |
| `thinking_start` | none | Reasoning has begun. Starts a turn. |
| `thinking_end` | none | Reasoning has ended. |
| `stream_start` | none | Response text has begun. Starts a turn. |
| `stream_delta` | none | A chunk of response text arrived. Counts as activity. |
| `stream_end` | none | Response text has ended. |
| `activity` | none | Any other sign of life, such as reasoning tokens or tool output. Keeps motion honest. |
| `turn_done` | none | The turn finished and the work is done. The avatar is pleased. |
| `turn_failed` | none | The turn ended in an error. The avatar is crushed. |
| `turn_stopped` | none | The turn was cancelled or interrupted. The avatar goes back to idle, with no celebration and no despair. |
| `tool_start` | `id: string`, `kind?: ToolKind`, `prop?: string` | A tool call starts, with one electron, and it starts a turn. `prop` names a prop: one of yours, a built-in, or `none`. Without it the `kind` decides. A `kind` that is not a `ToolKind` is treated as `other`. |
| `tool_progress` | `id: string` | Output from a running tool call. Counts as activity. |
| `tool_end` | `id: string`, `ok?: boolean` | A tool call ends. `ok: false` marks it failed. |
| `subagent_start` | `id: string` | A subagent starts, with one outer satellite. |
| `subagent_end` | `id: string`, `ok?: boolean` | A subagent ends. `ok: false` marks it failed. |
| `needs_input` | `reason?: NeedsReason`, `id?: string` | Blocked on the user. The reason defaults to `approval`. With an `id`, each request stays pending until it is resolved. |
| `input_resolved` | `id?: string` | Resolves that request. Without an `id`, resolves everything. |
| `compact_start` | none | Context compaction has begun. |
| `compact_end` | none | Context compaction has ended. |
| `offline` | none | The network is down, or the agent is rate limited. |
| `online` | none | The network is back. |
| `celebrate` | none | A real success worth marking, such as tests passing or a pull request merging. |
| `express` | `emotion: Emotion`, `ms?: number` | Acts out a feeling now, whatever the agent is doing. `ms` is clamped to 200 to 10000. Without it, the feeling's own length from [`EMOTION_MS`](#emotion_ms) is used. |
| `pastime` | `name?`, `version?`, `mood?`, `feeling?` | Plays a pastime now, waking it if it is asleep. It acts only while the avatar is idle. Any part left out is picked at random. |
| `superpower` | `name?: string` | Performs a superpower now: the one named, or one at random. Does nothing unless `behavior.superpowers` is on. |
| `pastime_end` | `name: PastimeName`, `good?: boolean`, `greeting?: boolean` | A pastime ran to its end. The component sends this itself. `greeting: true` marks the day's hello as done. |
| `life` | `set: Partial<AvatarLife>` | Sets the inner life directly, to restore a saved one or to try things out. Fields left out are kept. |
| `power_up` | none | Enters the powered-up form. |
| `power_down` | none | Leaves the powered-up form. |
| `sleep` | none | Puts the avatar to sleep now. |
| `reset` | none | Forgets everything and returns to idle. |
| `poke` | `dir?: number` | A poke. `dir` is the horizontal direction, clamped to -1 to 1. Four pokes within 2.5 seconds make it dizzy. |
| `pet` | none | The avatar is petted. |
| `flick` | none | The avatar is flicked, which makes it dizzy. |

### `ToolKind`

```ts
type ToolKind = 'read' | 'search' | 'edit' | 'shell' | 'web' | 'other';
```

What a tool call is doing. It sets where the eyes look while the call runs, and which prop it holds when no prop is named.

### `NeedsReason`

```ts
type NeedsReason = 'approval' | 'question';
```

Why the avatar is blocked on the user. Both reasons show the same badge; the reason is kept in the snapshot for the label.

### `Emotion`

```ts
type Emotion = (typeof EMOTIONS)[number];
```

One of the thirty feelings in [`EMOTIONS`](#emotions).

### `EMOTIONS`

```ts
const EMOTIONS = [
  'joy', 'laugh', 'love', 'proud', 'determined', 'greet', 'yes', 'no', 'shock', 'confused',
  'nervous', 'embarrassed', 'sad', 'cry', 'angry', 'sleepy', 'relieved', 'smug', 'curious', 'bored',
  'awe', 'disgust', 'mischief', 'grateful', 'excited', 'scared', 'sulk', 'shy', 'exhausted', 'panic',
] as const;
```

The feelings the avatar can act out on request, through `express`, or as the ending of a pastime.

### `EMOTION_MS`

```ts
const EMOTION_MS: Record<Emotion, number>;
```

How long each feeling takes to act out, in milliseconds, unless the `express` event gives its own `ms`. The values are: joy 1700, laugh 2000, love 2300, proud 2000, determined 1800, greet 1700, yes 1000, no 1100, shock 1400, confused 2200, nervous 2200, embarrassed 2200, sad 2400, cry 2600, angry 2200, sleepy 2500, relieved 2400, smug 2200, curious 2400, bored 2800, awe 2600, disgust 2000, mischief 2400, grateful 2400, excited 2000, scared 2000, sulk 2600, shy 2400, exhausted 2800, panic 2000.

### `PASTIMES`

```ts
const PASTIMES = [
  'coffee', 'cookie', 'game', 'gum', 'comic', 'music', 'plane', 'stretch', 'juggle', 'doze',
  'sneeze', 'bubbles', 'selfie', 'balloon', 'umbrella', 'dance', 'hiccup', 'meditate', 'workout', 'butterfly',
  'plant', 'stargaze', 'squeeze', 'teeth', 'noodles', 'movie', 'fishing', 'kite', 'painting', 'cards',
  'magic', 'tea', 'origami', 'yoyo', 'cube', 'cat', 'icecream', 'karaoke', 'soccer',
] as const;
```

The thirty-nine pastime names: the little things the avatar does for itself. Each has its own entry in the pastime tables, and each can be switched off with `behavior.pastimeKinds` or the settings panel's `pastimesOff`.

### `PASTIME_MOODS`

```ts
const PASTIME_MOODS = ['easy', 'cheerful', 'sleepy', 'grumpy', 'dreamy', 'hyper'] as const;
```

The mood a pastime is played in. It changes the pace, the face and what drifts off it. The source paces the moods at easy 1, cheerful 0.92, sleepy 1.3, grumpy 1.05, dreamy 1.15 and hyper 0.74, relative to the easy length.

### `PastimeName`

```ts
type PastimeName = (typeof PASTIMES)[number];
```

One of the thirty-nine names in [`PASTIMES`](#pastimes).

### `PastimeMood`

```ts
type PastimeMood = (typeof PASTIME_MOODS)[number];
```

One of the six moods in [`PASTIME_MOODS`](#pastime_moods).

### `BaseState`

```ts
type BaseState =
  | 'sleeping' | 'idle' | 'watching' | 'thinking' | 'streaming'
  | 'working' | 'compacting' | 'offline' | 'needs_input';
```

The looping state the avatar is in. Exactly one is shown at a time. In order of urgency, from highest: `needs_input`, `offline`, `compacting`, `working`, `streaming`, `thinking`, `watching`, `idle`, `sleeping`. A more urgent state takes over at once; a calmer one waits for the minimum hold.

### `ReactionType`

```ts
type ReactionType =
  | 'ack' | 'done' | 'failed' | 'tool_failed' | 'celebrate'
  | 'poke' | 'pet' | 'dizzy' | 'wake' | 'express';
```

A short one-shot played over the base state. A reaction never interrupts a more important one. The default length and priority of each, from the engine:

| Reaction | Length (ms) | Priority |
|---|---|---|
| `ack` | 450 | 1 |
| `poke` | 550 | 1 |
| `pet` | 700 | 1 |
| `tool_failed` | 650 | 2 |
| `wake` | 700 | 2 |
| `dizzy` | 1800 | 3 |
| `express` | 1700, or the event's `ms` | 3 |
| `done` | 1500 | 4 |
| `celebrate` | 3000 | 4 |
| `failed` | 1900 | 5 |

### `Tracked`

```ts
interface Tracked {
  id: string;
  kind: ToolKind;
  prop: string | null;
  since: number;
  endedAt: number | null;
  failed: boolean;
}
```

A tool call or subagent as the renderer sees it. A finished call stays listed briefly, so fast calls are visible.

| Field | Description |
|---|---|
| `id` | The `id` from the event that started it. |
| `kind` | The tool kind. Subagents are always `other`. |
| `prop` | The prop named for this call, or `null`. |
| `since` | When it started, in engine milliseconds. |
| `endedAt` | When it ended, or `null` while it is running. |
| `failed` | Whether it ended with `ok: false`. |

### `AvatarSnapshot`

```ts
interface AvatarSnapshot {
  state: BaseState;
  reaction: ReactionType | null;
  toolCount: number;
  subagentCount: number;
  needsReason: NeedsReason | null;
  powered: boolean;
  mood: LifeMood;
}
```

The discrete state. It changes identity only when something in it changes, so it is what [`getSnapshot`](#getsnapshot) returns and what React subscribes to.

| Field | Description |
|---|---|
| `state` | The shown [`BaseState`](#basestate). |
| `reaction` | The current [`ReactionType`](#reactiontype), or `null`. |
| `toolCount` | How many tool calls are running. |
| `subagentCount` | How many subagents are running. |
| `needsReason` | Why it is blocked on the user, or `null`. |
| `powered` | Whether it is in the powered-up form. It sits on top of whatever state it is in. |
| `mood` | The [`LifeMood`](#lifemood): how it is, in one word. |

### `AvatarView`

```ts
interface AvatarView extends AvatarSnapshot {
  now: number;
  stateSince: number;
  reactionSince: number;
  reactionUntil: number;
  tools: readonly Tracked[];
  subagents: readonly Tracked[];
  toolKind: ToolKind | null;
  toolProp: string | null;
  needsSince: number | null;
  energy: number;
  turnSince: number | null;
  lastActivityAt: number;
  drowsiness: number;
  typing: number;
  poweredSince: number;
  emotion: Emotion | null;
  pastimeAsk: { name: PastimeName | null; version: string | null; mood: PastimeMood | null; feeling: Emotion | 'none' | null; at: number } | null;
  superAsk: { name: string | null; at: number } | null;
  pokeDir: number;
  life: AvatarLife;
  hour: number;
  day: string;
}
```

Everything the renderer needs for one frame, including the continuous values. It has the fields of [`AvatarSnapshot`](#avatarsnapshot) and adds the following. It is returned by [`read`](#readat).

| Field | Description |
|---|---|
| `now` | The engine's time for this frame, in milliseconds. |
| `stateSince`, `reactionSince`, `reactionUntil` | When the shown state began, and when the reaction began and ends. |
| `tools`, `subagents` | The tool calls and subagents tracked, including recently finished ones. |
| `toolKind`, `toolProp` | The kind and prop of the newest running tool call, or `null`. |
| `needsSince` | When the avatar began to need the user, or `null`. |
| `energy` | 0 to 1. Rises on real agent events and decays, so a stall looks like a stall. |
| `turnSince` | When the open turn began, or `null`. |
| `lastActivityAt` | When the user or the agent last did anything. |
| `drowsiness` | 0 to 1. Climbs over the last stretch before the avatar falls asleep. |
| `typing` | 0 to 1. How briskly the user is typing right now. |
| `poweredSince` | When the power-up or power-down began. |
| `emotion` | The feeling being acted out while the reaction is `express`, or `null`. |
| `pastimeAsk` | The last request to play a pastime (`name`, `version`, `mood`, `feeling`) and when it was made, or `null`. |
| `superAsk` | The last request for a superpower and when it was made, or `null`. |
| `pokeDir` | -1 to 1. The horizontal direction of the last poke. |
| `life` | The inner life as it stands now: see [`AvatarLife`](#avatarlife). |
| `hour` | The local time of day, 0 to 24. |
| `day` | The local date as `yyyy-mm-dd`. |

## Configuration

Imported from `maru-buddy/core`. The configuration holds everything about the avatar that can change without touching code: colours, how it is drawn, and how it behaves. Every field is optional when you override it. The defaults are the designed character. The README's [look](README.md#look) and [behavior](README.md#behavior) tables describe the dials in more depth.

### `AvatarConfig`

```ts
interface AvatarConfig {
  look: AvatarLook;
  behavior: AvatarBehavior;
  customProps: PropRegistry;
}
```

The complete configuration. [`resolveConfig`](#resolveconfig) builds one from a personality and overrides.

| Field | Default | Description |
|---|---|---|
| `look` | see [`AvatarLook`](#avatarlook) | How it is drawn. |
| `behavior` | see [`AvatarBehavior`](#avatarbehavior) | How it moves and what it reacts to. |
| `customProps` | `{}` | Props you drew yourself, by name. See [`defineProps`](#defineprops). |

### `AvatarLook`

```ts
interface AvatarLook {
  shading: 'cel' | 'flat' | 'soft';
  shadeDepth: number;
  highlight: boolean;
  shadow: boolean;
  blush: boolean;
  ripples: boolean;
  rings: boolean;
  electrons: boolean;
  trails: boolean;
  morph: number;
  eyeWidth: number;
  eyeHeight: number;
  eyeSpacing: number;
  eyeY: number;
  eyeLean: number;
  eyeReach: number;
  eyeStyle: 'anime' | 'glow';
  wearable: WearableName;
  propScale: number;
  activityProps: boolean;
  kindProps: Partial<Record<ToolKind, string>>;
  momentProps: boolean;
  hands: boolean;
  feet: boolean;
  mouth: boolean;
}
```

How the avatar is drawn. Each field is a dial, and the defaults are the designed look.

| Field | Type | Default | Description |
|---|---|---|---|
| `shading` | `'cel' \| 'flat' \| 'soft'` | `'cel'` | `cel` is flat two-tone shading whose shaded crescent moves with state. `flat` is one solid colour. `soft` is a smooth gradient. |
| `shadeDepth` | `number` | `1` | How far the shaded crescent reaches in `cel` shading. 0 hides it. |
| `highlight` | `boolean` | `true` | The small highlight chip. |
| `shadow` | `boolean` | `true` | The contact shadow under the body. |
| `blush` | `boolean` | `true` | Cheeks colour when it is pleased. |
| `ripples` | `boolean` | `true` | Rings that pulse outward on send, done and needs-you. |
| `rings` | `boolean` | `true` | The loop lines. |
| `electrons` | `boolean` | `true` | Dots for tool calls and subagents. |
| `trails` | `boolean` | `true` | Short trails behind fast electrons. |
| `morph` | `number` | `1` | 0 to 1. How much the silhouette changes shape with state. 0 keeps a circle. |
| `eyeWidth` | `number` | `8.4` | Eye thickness, in avatar units. The body's radius is 26. |
| `eyeHeight` | `number` | `19` | Eye height when open. |
| `eyeSpacing` | `number` | `10.4` | Distance from the centre line to each eye. |
| `eyeY` | `number` | `-2.5` | Vertical position of the eyes. Negative is higher. |
| `eyeLean` | `number` | `7` | Degrees both eyes lean at rest. |
| `eyeReach` | `number` | `1` | How far the eyes travel when looking around. 1 is the designed amount. |
| `eyeStyle` | `'anime' \| 'glow'` | `'anime'` | `anime` is dark glossy eyes with white glints. `glow` is solid light eyes, like a screen. |
| `wearable` | `WearableName` | `'none'` | One thing for it to wear. Its eyes always stay readable. |
| `propScale` | `number` | `1` | Size of held props. 1 is the designed size. |
| `activityProps` | `boolean` | `true` | Holds a prop for what the agent is doing: book, magnifier, pencil, wrench or globe. |
| `kindProps` | `Partial<Record<ToolKind, string>>` | `{}` | Which prop goes with each kind of tool, where you want something other than the usual. For example `{ other: 'gear' }`. |
| `momentProps` | `boolean` | `true` | Props for moments: a party hat on celebrate, a nightcap asleep, a bandage after a failure. |
| `hands` | `boolean` | `true` | Little hands that appear to hold, wave and clap. |
| `feet` | `boolean` | `true` | Little feet that appear when it walks or jumps. |
| `mouth` | `boolean` | `true` | A mouth that appears to yawn, gasp, shout and grin. |

### `AvatarBehavior`

```ts
interface AvatarBehavior {
  motion: number;
  bounce: number;
  snap: number;
  fidgets: number;
  boredom: boolean;
  blinkRate: number;
  hover: boolean;
  saccades: boolean;
  attention: number;
  roam: number;
  powerUp: boolean;
  boredAfterMs: number;
  pastimeWakeMs: number;
  needsFirstWaveMs: number;
  needsRepeatFromMs: number;
  needsRepeatEveryMs: number;
  emotes: AvatarEmotes;
  pastimes: boolean;
  pastimeEveryMs: number;
  pastimeJitterMs: number;
  pastimeKinds: Record<PastimeName, boolean>;
  pastimeFeelings: boolean;
  life: boolean;
  dayNight: boolean;
  superpowers: boolean;
  superpowerStage: number;
}
```

How the avatar moves and what it reacts to.

| Field | Type | Default | Description |
|---|---|---|---|
| `motion` | `number` | `1` | The size of every movement. 0 is nearly still, 1 is designed, up to about 1.5. |
| `bounce` | `number` | `1` | Springiness. 0 settles without overshoot, 1 is designed, 1.5 is rubbery. |
| `snap` | `number` | `0.35` | How quickly the face moves from one expression to the next. 0 eases over about half a second with no overshoot; 1 snaps. |
| `fidgets` | `number` | `1` | How often it fidgets when idle or bored. 0 never, 1 designed, 2 twice as often. |
| `boredom` | `boolean` | `true` | Gets visibly bored when the agent is busy but nothing arrives for a long while. |
| `blinkRate` | `number` | `1` | Blink frequency. 1 is designed. |
| `hover` | `boolean` | `true` | Perks up when the pointer is over it. |
| `saccades` | `boolean` | `true` | Idle gaze jumps between points like real eyes, rather than drifting. |
| `attention` | `number` | `1` | How loud "needs you" is. 0.4 is a modest badge, 1 is a large `!` in a shout bubble with a wave, 1.5 is theatrical. |
| `roam` | `number` | `1` | How much it strolls along its ledge when idle. 0 stays put. Needs a perch. |
| `powerUp` | `boolean` | `true` | Shows the power-up transformation on `power_up`. Off ignores those events. |
| `boredAfterMs` | `number` | `120000` | How long a quiet stretch must be before boredom starts to show. It is complete at three times this value. |
| `pastimeWakeMs` | `number` | `3600000` | When a pastime is due while it naps from inactivity, it wakes itself up for it (`AvatarEngine.stir`) and dozes off again, for this long after the last real activity. `0` never wakes for one. |
| `needsFirstWaveMs` | `number` | `20000` | When blocked on the user: the delay before the first wave. |
| `needsRepeatFromMs` | `number` | `60000` | When blocked on the user: the delay before waves start repeating. |
| `needsRepeatEveryMs` | `number` | `12000` | When blocked on the user: the gap between repeated waves. |
| `emotes` | [`AvatarEmotes`](#avataremotes) | all `true` | Which little symbols it may show. |
| `pastimes` | `boolean` | `true` | Does small things for itself now and then, while idle (waking from a nap for one, see `pastimeWakeMs`) or waiting on quiet work. |
| `pastimeEveryMs` | `number` | `900000` | The shortest wait between two pastimes: 15 minutes by default. |
| `pastimeJitterMs` | `number` | `300000` | Up to this much more, at random, on top of `pastimeEveryMs`: 5 minutes by default. |
| `pastimeKinds` | `Record<PastimeName, boolean>` | all `true` | Which pastimes may be picked. |
| `pastimeFeelings` | `boolean` | `true` | Mixes feelings into pastimes. Each pastime has several outcomes, and each ends on a feeling that follows from what happened. Off, each plays the version where things go well, plainly. |
| `life` | `boolean` | `true` | Lets its inner life show: how the session has been going colours how it idles, which pastime it reaches for and in what mood. |
| `dayNight` | `boolean` | `true` | Follows the time of day: coffee and stretches in the morning, stargazing and yawns at night, a moon over it while it sleeps, and a hello the first time it sees you each day. |
| `superpowers` | `boolean` | `false` | Allows superpowers, which are performed when asked for. Nothing plays by itself. |
| `superpowerStage` | `number` | `110` | The size, in pixels, of the avatar the superpowers were framed for. Lower keeps a small avatar's superpowers more compact; 0 leaves every shot exactly as framed. |

### `AvatarEmotes`

```ts
interface AvatarEmotes {
  sleep: boolean;
  attention: boolean;
  celebrate: boolean;
  love: boolean;
  dizzy: boolean;
  sweat: boolean;
  music: boolean;
  thinking: boolean;
  manga: boolean;
  confetti: boolean;
  idea: boolean;
  sfx: boolean;
}
```

Which little symbols the avatar may show. Every field defaults to `true`.

| Field | Description |
|---|---|
| `sleep` | `z z z` while asleep. |
| `attention` | `!` or `?` while blocked on the user. |
| `celebrate` | Sparkles on done and celebrate. |
| `love` | Hearts when petted. |
| `dizzy` | Stars circling when dizzy. |
| `sweat` | A drop when something fails, and a bead of sweat when it is wound up. |
| `music` | Notes when it hums out of contentment. |
| `thinking` | A thought bubble while thinking. |
| `manga` | Manga marks: anger veins, gloom lines, shock ticks, star and spiral eyes, nose bubble. |
| `confetti` | Confetti on celebrate. |
| `idea` | A lightbulb when a long think ends. |
| `sfx` | Manga sound effects, lettered in katakana. |

### `AvatarColors`

```ts
interface AvatarColors {
  body: string;
  eye: string;
  eyeOnAttention: string;
  attention: string;
  error: string;
  muted: string;
  ink: string;
  shade: string;
  highlight: string;
  blush: string;
  love: string;
  spark: string;
  drop: string;
  shadow: string;
  outline: string;
  paper: string;
  wear: string;
  wearAccent: string;
  power: string;
  powerCore: string;
  mouth: string;
}
```

Any CSS colour for each part. Each one maps to a `--maru-*` custom property through [`COLOR_VARIABLES`](#color_variables). Colours that are not set fall back to the palette, then to the stylesheet's own defaults.

| Field | Description |
|---|---|
| `body` | The signature colour: the body in every normal state. |
| `eye` | The eye colour. |
| `eyeOnAttention` | The eye colour while the body is the attention colour. |
| `attention` | The body colour when blocked on the user. |
| `error` | The body colour when a turn fails. Also colours failed electrons. |
| `muted` | The body colour when offline or rate limited. |
| `ink` | Electrons, rings and most emotes. Defaults to the text colour. |
| `shade` | The darker tone of the two-tone shading. Defaults to a mix of the body colour. |
| `highlight` | The small highlight. Defaults to a mix of the body colour. |
| `blush` | Cheek colour. No doc comment in source. |
| `love` | Hearts. |
| `spark` | Sparkles and dizzy stars. |
| `drop` | Sweat drops. |
| `shadow` | Shadow colour. No doc comment in source. |
| `outline` | Lines around symbols, props and wearables. |
| `paper` | White parts: the shout bubble behind `!` and `?`, and book pages. |
| `wear` | The main colour of whatever it is wearing. |
| `wearAccent` | The accent colour of whatever it is wearing. No doc comment in source. |
| `power` | The body and aura colour while powered up. |
| `powerCore` | The bright core of the aura, and lightning. |
| `mouth` | Mouth colour. No doc comment in source. |

### `COLOR_VARIABLES`

```ts
const COLOR_VARIABLES: Record<keyof AvatarColors, string>;
```

Maps each key of [`AvatarColors`](#avatarcolors) to the CSS custom property that carries it. The name is `--maru-` followed by the key in kebab case: `body` is `--maru-body`, `eyeOnAttention` is `--maru-eye-on-attention`, and `powerCore` is `--maru-power-core`. The component writes these properties on its root element, so a stylesheet can read them too.

### `PALETTES`

```ts
const PALETTES = {
  classic: { body: '#4f6ef7' },
  violet: { body: '#8257e6' },
  mint: { body: '#12a594', blush: '#ffd0a8' },
  rose: { body: '#e5487a', blush: '#ffd1dc', love: '#ffe0ea', error: '#8f1d1d' },
  graphite: { body: '#3b4150', blush: '#ff8fb1' },
  sun: {
    body: '#f7b500', eye: '#2b1b04', attention: '#ff6a3d', eyeOnAttention: '#2b1b04',
    blush: '#ff8a5c', spark: '#ffffff',
  },
} as const satisfies Record<string, Partial<AvatarColors>>;
```

The ready-made colour sets. Pass one by name as the `palette` prop or setting. Each is a partial set of colours, and a colour given by `colors` overrides the palette's entry.

### `PaletteName`

```ts
type PaletteName = keyof typeof PALETTES;
```

One of `'classic'`, `'violet'`, `'mint'`, `'rose'`, `'graphite'` or `'sun'`.

### `PERSONALITIES`

```ts
const PERSONALITIES = {
  calm: { behavior: { /* see below */ } },
  balanced: {},
  playful: { behavior: { /* see below */ } },
} as const satisfies Record<string, ConfigOverrides>;
```

The named temperaments: starting points for `behavior`. Each is applied over the defaults and under any overrides you give.

| Name | What it sets |
|---|---|
| `calm` | Honest status and little else: `motion` 0.6, `bounce` 0.3, `snap` 0.1, `fidgets` 0, `boredom` off, `hover` off, `attention` 0.4, `roam` 0, `pastimes`, `life`, `dayNight` and `superpowers` off, and the emotes `celebrate`, `love`, `dizzy`, `music`, `manga`, `confetti`, `idea`, `sfx` and `thinking` off. |
| `balanced` | Nothing. It is the designed character. |
| `playful` | Bigger, bouncier and busier: `motion` 1.25, `bounce` 1.4, `snap` 0.65, `fidgets` 1.9, `attention` 1.3, `roam` 1.6, `pastimeEveryMs` 480000, `pastimeJitterMs` 240000, and the `thinking` emote on. |

### `PersonalityName`

```ts
type PersonalityName = keyof typeof PERSONALITIES;
```

One of `'calm'`, `'balanced'` or `'playful'`.

### `DEFAULT_CONFIG`

```ts
const DEFAULT_CONFIG: AvatarConfig;
```

The designed character: every field of `look` and `behavior` at its default, and no custom props. The values are the defaults in the tables above. [`resolveConfig`](#resolveconfig) starts from it.

### `resolveConfig`

```ts
function resolveConfig(personality?: PersonalityName, overrides?: ConfigOverrides): AvatarConfig
```

Builds a full configuration: [`DEFAULT_CONFIG`](#default_config), then the named personality (default `'balanced'`), then `overrides`. Within `behavior`, the `emotes` and `pastimeKinds` maps are merged field by field. Overrides left as `undefined` are ignored.

### `DeepPartial`

```ts
type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };
```

Makes every field of `T` optional, recursively through nested objects. It is how the component's `behavior` prop accepts a partial behaviour.

### `ConfigOverrides`

```ts
type ConfigOverrides = DeepPartial<Omit<AvatarConfig, 'customProps'>> & { customProps?: PropRegistry };
```

What [`resolveConfig`](#resolveconfig) accepts on top of a personality: any part of `look` and `behavior`, at any depth, and `customProps`.

## Settings

Imported from `maru-buddy/core`. These are the choices a person makes about their avatar, held in one plain object, together with the table of controls that a settings screen is built from. Nothing here needs React. The settings panel itself is described in [SETTINGS.md](SETTINGS.md), and the object's shape is in its [section 2](SETTINGS.md#2-the-settings-object).

### `AvatarSettings`

```ts
interface AvatarSettings {
  enabled: boolean;
  size: number;
  calm: boolean;
  palette: PaletteName;
  personality: PersonalityName;
  eyeStyle: AvatarLook['eyeStyle'];
  shading: AvatarLook['shading'];
  wearable: WearableName;
  loudness: number;
  motion: number;
  wander: boolean;
  pastimes: boolean;
  pastimeEveryMin: number;
  stories: boolean;
  life: boolean;
  dayNight: boolean;
  pastimesOff: PastimeName[];
  lettering: boolean;
  marks: boolean;
  powerUp: boolean;
  superpowers: boolean;
  reducedMotion: 'auto' | 'on' | 'off';
  followPointer: boolean;
  touchable: boolean;
  sleepAfterMin: number;
  fine: AvatarFineTuning;
  align: number;
}
```

The whole settings object. [`sanitizeSettings`](#sanitizesettings) makes a stored value whole and in range. Numbers are clamped to their range. A missing or non-numeric value, and an unknown choice, falls back to the default.

| Field | Default | Range or choices | Description |
|---|---|---|---|
| `enabled` | `true` | | Shows the avatar at all. |
| `size` | `44` | 28 to 96, rounded | Body size in CSS pixels. |
| `calm` | `false` | | Status only: no play, no pastimes, quiet. |
| `palette` | `'classic'` | a [`PaletteName`](#palettename) | The colour set. |
| `personality` | `'balanced'` | a [`PersonalityName`](#personalityname) | The temperament. |
| `eyeStyle` | `'anime'` | `'anime'`, `'glow'` | The eye style. |
| `shading` | `'cel'` | `'cel'`, `'flat'`, `'soft'` | How the body is shaded. |
| `wearable` | `'none'` | a [`WearableName`](#wearablename) | What it wears. |
| `loudness` | `1` | 0.4 to 1.5 | How loud "needs you" is. 0.4 is quiet, 1 is loud, 1.5 is theatrical. |
| `motion` | `1` | 0.4 to 1.4 | How much it moves: subtle to lively. |
| `wander` | `true` | | Strolls along the composer when idle. |
| `pastimes` | `true` | | Does things for itself now and then. |
| `pastimeEveryMin` | `15` | 5 to 60, rounded | Minutes between pastimes. |
| `stories` | `true` | | Pastimes have outcomes, moods and feelings. Off, each plays the same way. |
| `life` | `true` | | Its mood follows how the session has been going. |
| `dayNight` | `true` | | It follows the time of day. |
| `pastimesOff` | `[]` | names from [`PASTIMES`](#pastimes) | Pastimes switched off one by one. Unknown names are dropped. |
| `lettering` | `true` | | Lettered sound effects. |
| `marks` | `true` | | Manga marks: sweat drops, anger veins, the big `!` and `?`. |
| `powerUp` | `true` | | The powered-up form for a max-effort mode. |
| `superpowers` | `false` | | Special moves on demand, with a right-click or Alt+click on the avatar. |
| `reducedMotion` | `'auto'` | `'auto'`, `'on'`, `'off'` | Still poses instead of animation: follow the system, always, or never. |
| `followPointer` | `true` | | Its eyes follow the pointer. |
| `touchable` | `true` | | It can be poked, petted, dragged and flicked. |
| `sleepAfterMin` | `1.5` | 0.5 to 30 | Minutes of nothing before it falls asleep. It is passed to the engine by [`settingsToEngineOptions`](#settingstoengineoptions). |
| `fine` | all empty | see [`AvatarFineTuning`](#avatarfinetuning) | Everything else, changed one dial at a time. |
| `align` | `0.08` | 0 to 1 | Position along the composer. Saved when the avatar is dragged somewhere new, and passed to the perch as `align`. |

### `AvatarFineTuning`

```ts
interface AvatarFineTuning {
  colors: Partial<AvatarColors>;
  look: Partial<FineLook>;
  behavior: Partial<FineBehavior>;
  emotes: Partial<FineEmotes>;
}
```

The fine-tuning values. Only what the person has changed is stored: a key that is absent means the palette and the temperament decide. `colors` holds single colours on top of the palette, as hex. The other three hold the dials of [`FineLook`](#finelook), [`FineBehavior`](#finebehavior) and [`FineEmotes`](#fineemotes).

### `FineLook`

```ts
type FineLook = Omit<AvatarLook, 'eyeStyle' | 'shading' | 'wearable' | 'kindProps'>;
```

The parts of [`AvatarLook`](#avatarlook) that fine tuning can change. The other four are set at the top level of the settings object.

### `FineBehavior`

```ts
type FineBehavior = Pick<AvatarBehavior,
  'bounce' | 'snap' | 'fidgets' | 'boredom' | 'blinkRate' | 'hover' | 'saccades' | 'roam'
  | 'boredAfterMs' | 'pastimeWakeMs' | 'superpowerStage' | 'needsFirstWaveMs' | 'needsRepeatFromMs' | 'needsRepeatEveryMs'>;
```

The parts of [`AvatarBehavior`](#avatarbehavior) that fine tuning can change. The rest are set by the top-level settings, such as `motion`, `attention` and the pastime switches.

### `FineEmotes`

```ts
type FineEmotes = Omit<AvatarEmotes, 'sfx' | 'manga'>;
```

The emotes that fine tuning can switch. Lettering and manga marks have switches of their own in the top-level settings (`lettering` and `marks`).

### `DEFAULT_SETTINGS`

```ts
const DEFAULT_SETTINGS: AvatarSettings;
```

The settings a new person starts with. The values are the defaults in the [`AvatarSettings`](#avatarsettings) table above, with `fine` holding four empty maps.

### `FineSectionName`

```ts
type FineSectionName = 'colors' | 'face' | 'body' | 'around' | 'motion' | 'timing' | 'emotes';
```

The name of a fine-tuning section. Each section groups related controls, and the settings panel shows them in the order of [`FINE_SECTIONS`](#fine_sections).

### `FINE_SECTIONS`

```ts
const FINE_SECTIONS: readonly { name: FineSectionName; title: string; hint: string }[];
```

The fine-tuning sections, in the order a panel shows them. The titles and hints are:

| Name | Title | Hint |
|---|---|---|
| `colors` | Colours | Every colour, one at a time |
| `face` | Face | Eye shape, gaze, blinking, blush and mouth |
| `body` | Body | Shade depth, shape, hands and feet |
| `around` | Around it | Props, rings, dots and ripples |
| `motion` | Motion | Bounce, snap, fidgets and how it answers the pointer |
| `timing` | Timing | When it sleeps, gets bored and waves at you |
| `emotes` | Emotes | Which little symbols it may show |

### `FineGroup`

```ts
type FineGroup = keyof AvatarFineTuning | 'settings';
```

Where a control's value is stored. `colors`, `look`, `behavior` and `emotes` are the maps under `settings.fine`. `settings` means the control is a key of the settings object itself.

### `FineControl`

```ts
type FineControl = ControlBase & (
  | { kind: 'toggle' }
  | { kind: 'range'; min: number; max: number; step: number; scale: number; unit: string }
  | { kind: 'choice'; options: readonly { value: string; label: string }[] }
  | { kind: 'color' }
);
```

One control in a settings panel. Every control has the base fields below, and a `kind` that says how it is edited.

| Field | Description |
|---|---|
| `id` | The path in the settings object, such as `fine.look.eyeWidth` or `reducedMotion`. |
| `section` | The [`FineSectionName`](#finesectionname) the control belongs to. |
| `group` | The [`FineGroup`](#finegroup) that holds its value. |
| `name` | The key inside the group. |
| `label` | The label shown to the person. |
| `hint` | Optional help text. |
| `kind` | `toggle`, `range`, `choice` or `color`. |
| `min`, `max`, `step` | For `range`: the limits and the step, in the unit shown to the person. |
| `scale` | For `range`: the stored value is the shown value times `scale`. For example, 60000 shows milliseconds as minutes. |
| `unit` | For `range`: written after the number, such as `min`, `s` or `°`. |
| `options` | For `choice`: the values and their labels. |

### `FINE_CONTROLS`

```ts
const FINE_CONTROLS: readonly FineControl[];
```

Every fine-tuning control, in the order a panel renders them, section by section. [`sanitizeSettings`](#sanitizesettings) validates against the same table, so the two cannot drift apart. The controls are listed in [SETTINGS.md section 4](SETTINGS.md#4-controls-in-order) and [section 5](SETTINGS.md#5-fine-tuning).

### `sanitizeSettings`

```ts
function sanitizeSettings(value: unknown): AvatarSettings
```

Makes stored settings whole. Anything missing, non-numeric or unknown falls back to its default. Numbers are clamped to their range. Unknown keys are dropped, and `pastimesOff` keeps only the known pastime names. Pass whatever was read from storage; it never throws on bad input.

### `SettingsProps`

```ts
interface SettingsProps {
  size: number;
  palette: PaletteName;
  colors: Partial<AvatarColors>;
  personality: PersonalityName;
  calm: boolean;
  look: Partial<AvatarLook>;
  behavior: DeepPartial<AvatarBehavior>;
  reducedMotion: boolean | 'auto';
  trackCursor: boolean;
  interactive: boolean;
}
```

The props of the avatar component, as [`settingsToProps`](#settingstoprops) returns them. They can be spread onto `<Maru>`. The fields map onto `MaruProps` as follows: `trackCursor` is `followPointer`, `interactive` is `touchable`, and `reducedMotion` is `'auto'`, `true` or `false` from the `reducedMotion` setting.

### `settingsToProps`

```ts
function settingsToProps(settings: AvatarSettings): SettingsProps
```

The avatar's props for these settings. Spread the result onto the component. When `calm` is on, `behavior` holds only `powerUp`, and the person's own dials are kept for when calm is switched off. Otherwise `behavior` takes the fine-tuned behaviour and the top-level switches. Each switch that is off overrides the temperament: for example `wander` off sets `roam` to 0.

### `settingsToEngineOptions`

```ts
function settingsToEngineOptions(settings: AvatarSettings): Pick<EngineOptions, 'sleepAfterMs'>
```

The engine's options for these settings. It converts `sleepAfterMin` to milliseconds. Use it as `avatar.setOptions(settingsToEngineOptions(settings))` whenever the settings change.

### `effectiveConfig`

```ts
function effectiveConfig(settings: AvatarSettings): AvatarConfig
```

The full configuration these settings come to once the temperament is applied: what is really in effect. It is [`resolveConfig`](#resolveconfig) called with `calm` or the `personality`, and the output of [`settingsToProps`](#settingstoprops).

### `isFineSet`

```ts
function isFineSet(settings: AvatarSettings, control: FineControl): boolean
```

Whether the person has changed this control. A top-level setting counts as changed when it differs from [`DEFAULT_SETTINGS`](#default_settings).

### `fineValue`

```ts
function fineValue(settings: AvatarSettings, control: FineControl, effective?: AvatarConfig): string | number | boolean | null
```

What a control shows. It is the person's own value if they set one, otherwise what the palette and temperament give. Ranges come back in the unit shown. A colour that follows another colour comes back as `null`. Pass `effective` (from [`effectiveConfig`](#effectiveconfig)) when reading many controls at once; it is computed when omitted.

### `setFine`

```ts
function setFine(settings: AvatarSettings, control: FineControl, value: string | number | boolean | undefined): AvatarSettings
```

Returns the settings with one control changed, sanitized. Ranges take the value in the unit shown. Passing `undefined` hands the control back to the palette and temperament.

### `fineChanges`

```ts
function fineChanges(settings: AvatarSettings, section?: FineSectionName): number
```

The number of fine-tuning controls the person has changed, in one section or, when `section` is left out, in all of them.

### `resetFine`

```ts
function resetFine(settings: AvatarSettings, section?: FineSectionName): AvatarSettings
```

Returns the settings with fine tuning handed back, in one section or, when `section` is left out, in all of them. Each control reverts to what the palette and temperament give.

### `withPersonality`

```ts
function withPersonality(settings: AvatarSettings, personality: PersonalityName): AvatarSettings
```

Returns the settings with another temperament chosen. The temperament is a preset: the behaviour controls (`loudness`, `motion`, `wander`, `pastimes`, `pastimeEveryMin`, `stories`, `life`, `dayNight`, `lettering` and `marks`) move to its values, and fine-tuned behaviour and emotes are handed back to it. The look, the colours and the pastimes switched off stay as they were.

### `withPalette`

```ts
function withPalette(settings: AvatarSettings, palette: PaletteName): AvatarSettings
```

Returns the settings with another palette chosen. Single colours that would hide the palette are handed back: the body colour, and any colour the new palette sets itself.

## Tools and props

Imported from `maru-buddy/core`. The host declares each of its tools once, with [`defineTools`](#definetools), and draws its own props with [`defineProps`](#defineprops). Nothing is guessed from a tool's name. The README sections [Props for your own tools](README.md#props-for-your-own-tools) and [Events](README.md#events) explain the flow.

### `defineTools`

```ts
function defineTools<const Props extends PropRegistry = PropRegistry>(
  tools: Readonly<Record<string, ToolLook<keyof Props & string>>>,
  options?: ToolTableOptions<Props>,
): ToolTable
```

Declares the tools and returns a [`ToolTable`](#tooltable) for looking them up. The table is checked once, here: an unknown `kind`, or a `prop` that is neither a built-in nor in your registry, is reported at start-up. If `options.strict` is set, it throws instead. Otherwise the problems are written with `console.warn`, once, as one message.

```ts
const tools = defineTools(
  {
    read_file: { kind: 'read' },
    run_tests: { kind: 'shell', prop: 'flask', failureIsNormal: true },
    flash_device: { kind: 'other', prop: 'device' },
  },
  { props: MY_PROPS, onUnknown: (name) => log.warn(`avatar: undeclared tool ${name}`) },
);
const { kind, prop } = tools.look(toolName);
avatar.send({ type: 'tool_start', id, kind, prop });
```

### `ToolLook`

```ts
interface ToolLook<Prop extends string = string> {
  kind: ToolKind;
  prop?: Prop | BuiltInProp | 'none';
  failureIsNormal?: boolean;
}
```

What one tool looks like while it runs.

| Field | Description |
|---|---|
| `kind` | The kind of work it does: [`ToolKind`](#toolkind). It sets where the eyes go, and the prop if none is named. |
| `prop` | The prop it holds: one of yours, a built-in, or `none`. Left out, the kind's own prop is used. |
| `failureIsNormal` | The tool reports ordinary outcomes as failures, such as a search with no matches, so a failure from it should not make the avatar wince. |

### `ToolTableOptions`

```ts
interface ToolTableOptions<Props extends PropRegistry = PropRegistry> {
  props?: Props;
  fallback?: ToolLook<keyof Props & string>;
  onUnknown?: (toolName: string) => void;
  strict?: boolean;
}
```

Options for [`defineTools`](#definetools).

| Field | Default | Description |
|---|---|---|
| `props` | none | Your prop registry. With it, every `prop` named in the table is checked to exist. |
| `fallback` | kind `other`, no prop | What a tool that was never declared looks like. |
| `onUnknown` | none | Called the first time each undeclared tool is seen. Wire it to your logging, since it is how a new tool gets noticed and declared. A reporter that throws is ignored. |
| `strict` | `false` | Throw if the table has mistakes, instead of reporting them on the console. |

### `ToolTable`

```ts
interface ToolTable {
  look(toolName: string): Required<Pick<ToolLook, 'kind' | 'failureIsNormal'>> & { prop: string | undefined; declared: boolean };
  has(toolName: string): boolean;
  readonly names: readonly string[];
  unknown(): string[];
  readonly problems: readonly string[];
}
```

The checked table of tools, as returned by [`defineTools`](#definetools).

| Member | Description |
|---|---|
| `look(toolName)` | What this tool looks like: its `kind`, its `prop`, whether `failureIsNormal` is set, and whether it was `declared`. An undeclared tool gets the fallback, and is reported once to `onUnknown`. The number of distinct undeclared names remembered is capped at 200. |
| `has(toolName)` | Whether the tool was declared. |
| `names` | Every declared tool name. |
| `unknown()` | The undeclared tool names seen so far. |
| `problems` | The mistakes found when the table was defined. Empty when it is sound. |

### `defineProps`

```ts
function defineProps<const T extends Record<string, PropDef>>(props: T): T
```

Declares your props. It returns them unchanged, typed. Any problem found by [`checkProp`](#checkprop) is written to the console once, as `[maru-buddy] prop "name": ...`, so a typo in path data shows at start-up rather than as a missing drawing later. Build the registry outside the component, so it is not rebuilt on each render.

### `PropDef`

```ts
interface PropDef {
  shapes: readonly PropShape[];
  frames?: readonly (readonly PropShape[])[];
  frameMs?: number;
  viewBox?: readonly [number, number, number, number];
  size?: number;
  scale?: number;
  hold?: PropHold;
  motion?: PropMotion;
  grip?: readonly PropPoint[];
  offset?: PropPoint;
  emits?: PropEmit | { kind: PropEmit; at?: PropPoint; everyMs?: number };
  watch?: boolean;
  careful?: boolean;
  wear?: Exclude<WearableName, 'none'>;
}
```

A prop: a drawing plus a few words about how it is held and how it moves. Drawings are SVG path data, painted back to front. They are drawn either in body units around the point (0, 0), where the body is a circle of radius 26, or in any coordinate system when `viewBox` gives the bounds.

| Field | Default | Description |
|---|---|---|
| `shapes` | required | The drawing, back to front. At most [`MAX_PROP_SHAPES`](#max_prop_shapes) are drawn. |
| `frames` | none | More drawings to flip through after `shapes`, for hand-drawn animation. Each one replaces the whole drawing. |
| `frameMs` | `240` | How long each drawing in `frames` shows. |
| `viewBox` | none | The bounds of the drawing, `[minX, minY, width, height]`, when it is not drawn in body units. It is fitted to `size` and centred. |
| `size` | `34` | With `viewBox`: the length of the longer side, in body units. |
| `scale` | `1` | Extra scale on top of everything else. |
| `hold` | none | Where it is held: [`PropHold`](#prophold). |
| `motion` | none | How it moves while the tool runs: [`PropMotion`](#propmotion). |
| `grip` | bottom edge, or the two sides | Where the hands grip it, in the drawing's own coordinates: one point or two. |
| `offset` | none | A nudge from where the hold puts it, in body units. |
| `emits` | none | Something it throws off on each beat: a [`PropEmit`](#propemit) name, or the full form that also gives where from (in the drawing's coordinates) and how often (`everyMs`). |
| `watch` | `true` | Its eyes follow the prop. |
| `careful` | none | Handle with care: eyes narrowed on the job, no swaying about. For tools that touch something real. |
| `wear` | none | Something it puts on its head while it holds this, such as `hardhat`. |

### `PropShape`

```ts
interface PropShape {
  d: string;
  fill?: PropPaint;
  stroke?: PropPaint;
  width?: number;
  opacity?: number;
}
```

One path in a prop's drawing.

| Field | Description |
|---|---|
| `d` | SVG path data. It must start with `M`. |
| `fill` | The fill: a [`PropPaint`](#proppaint). |
| `stroke` | The stroke: a [`PropPaint`](#proppaint). |
| `width` | Stroke width, in the drawing's own units. A stroke needs one. |
| `opacity` | Opacity from 0 to 1. |

### `PropPoint`

```ts
interface PropPoint { x: number; y: number }
```

A point in a prop's drawing, used for `grip`, `offset` and the `at` of `emits`.

### `PropHold`

```ts
type PropHold = 'side' | 'front' | 'high' | 'overhead';
```

Where a prop is held. `side` is out to one side, in one hand. `front` is low in front, in both hands, like a book. `high` is up beside the head, in one hand. `overhead` is above the head, in both hands.

### `PropMotion`

```ts
type PropMotion = 'bob' | 'shake' | 'swing' | 'ratchet' | 'spin' | 'pump' | 'still';
```

How a prop moves while its tool runs. `bob` floats gently. `shake` shudders, faster when output is arriving. `swing` sweeps side to side about its origin. `ratchet` winds back slowly, then heaves. `spin` turns steadily. `pump` thrusts up and down. `still` does not move.

### `PropEmit`

```ts
type PropEmit = 'spark' | 'puff' | 'dot' | 'note' | 'bolt' | 'glint' | 'heart' | 'drop' | 'ember' | 'dust';
```

A small thing a prop throws off on each beat of its motion. Each name is drawn as the matching small sprite.

### `PropPaint`

```ts
type PropPaint = Paint | (string & {});
```

A named colour of the avatar's, which follows its theme, or any CSS colour.

### `PropRegistry`

```ts
type PropRegistry = Readonly<Record<string, PropDef>>;
```

The props you have drawn, keyed by name. A tool names one with `prop`, and [`customProps`](#avatarconfig) takes one.

### `BUILT_IN_PROPS`

```ts
const BUILT_IN_PROPS: readonly ['book', 'magnifier', 'pencil', 'wrench', 'globe', 'broom', 'plug'];
```

The props that come with the avatar, each with its own choreography. A prop you register under one of these names replaces the built-in.

### `BuiltInProp`

```ts
type BuiltInProp = (typeof BUILT_IN_PROPS)[number];
```

One of the seven names in [`BUILT_IN_PROPS`](#built_in_props).

### `isBuiltInProp`

```ts
function isBuiltInProp(name: string): name is BuiltInProp
```

Whether a name is one of the built-in props.

### `MAX_PROP_SHAPES`

```ts
const MAX_PROP_SHAPES = 16;
```

The most shapes a prop drawing may have. Any beyond this are cut off, and [`checkProp`](#checkprop) reports it.

### `DEFAULT_PROP_SIZE`

```ts
const DEFAULT_PROP_SIZE = 34;
```

The length of the longer side of a `viewBox` drawing, in body units, unless the prop's `size` says otherwise.

### `checkProp`

```ts
function checkProp(def: PropDef): string[]
```

Returns what is wrong with a prop, in plain words. An empty list means nothing is wrong. It checks that each drawing has shapes and at most `MAX_PROP_SHAPES`, that each `d` is valid path data starting with `M`, that each shape has a fill or a stroke with a width, that a `viewBox` has a positive width and height, that `hold`, `motion` and `emits` are known names, and that `grip` has one or two points.

### `fitProp`

```ts
function fitProp(def: PropDef): PropFit
```

Works out how a prop's drawing maps onto the avatar: its scale and the point that becomes its origin. Without a `viewBox`, the drawing is in body units and the bounds are taken as plus or minus 15.

### `PropFit`

```ts
interface PropFit {
  k: number;
  ox: number;
  oy: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}
```

How a drawing maps onto the avatar, as [`fitProp`](#fitprop) returns it.

| Field | Description |
|---|---|
| `k` | Body units per drawing unit. |
| `ox`, `oy` | The drawing's origin, in its own coordinates. |
| `left`, `right`, `top`, `bottom` | The drawing's bounds, in its own coordinates. |

## Pastimes

Imported from `maru-buddy/core`. A pastime is a short story the avatar plays for itself, such as a coffee or a game, with more than one way of turning out. Each one is written against the kit in `src/core/pastime-kit.ts`. The README section [Pastimes](README.md#pastimes) explains how they are chosen. The names are listed under [`PASTIMES`](#pastimes) in the events section.

The types `BodyState` and `FlairContext` appear in the signatures below, but the package does not re-export them. Their fields are given here as they are written in `src/core/flair.ts`. The face targets that `pose` receives (`Targets`, from `src/core/expressions.ts`) are internal too.

### `PastimeDef`

```ts
interface PastimeDef {
  ms: number;
  versions: readonly PastimeVersion[];
  leans?: Partial<Record<DayPart | Exclude<LifeMood, 'content'>, number>>;
  greets?: readonly DayPart[];
  pose(p: Targets, at: PoseMoment): void;
  stage(kit: StageKit): PastimeStage | null;
}
```

A pastime: how long it takes, how it can turn out, and the two functions that draw it. Both functions are called every frame.

| Field | Description |
|---|---|
| `ms` | How long it takes, in an easy mood. |
| `versions` | The ways it can turn out. The first is the one where things go well. |
| `leans` | What it suits: 1 is neutral, more makes it likelier at that time of day or in that state, and 0 rules it out. Keys are a [`DayPart`](#daypart) or one of the moods `happy`, `glum`, `stressed` or `tired`. |
| `greets` | The times of day when it may be how the avatar says hello. |
| `pose(p, at)` | Shapes the face and body for this moment. `p` is the face targets. |
| `stage(kit)` | Places props and hands, fires one-shot effects, and says what the mouth does. Returns a [`PastimeStage`](#pastimestage) or `null`. |

### `PastimeStage`

```ts
interface PastimeStage {
  mouth: [number, number] | null;
  head: SpriteKind | null;
}
```

What a pastime's `stage` asks of the mouth and head this frame.

| Field | Description |
|---|---|
| `mouth` | `[open, wide]`, each 0 to 1: how open the mouth is and how wide the grin is. `null` leaves the mouth alone. |
| `head` | A drawing to wear on the head for the moment, or `null`. |

### `PastimeVersion`

```ts
interface PastimeVersion {
  name: string;
  feelings: readonly Emotion[];
  weight?: number;
}
```

One way a pastime can turn out.

| Field | Description |
|---|---|
| `name` | The version's name, which may be passed as the `version` of a `pastime` event. |
| `feelings` | The feelings it may end on. One is picked at random each time. |
| `weight` | How often this version is picked, relative to the others. Defaults to 1. |

### `PoseMoment`

```ts
interface PoseMoment {
  q: number;
  e: number;
  v: string;
  k: number;
  mood: PastimeMood;
  ctx: FlairContext;
}
```

Where a pastime is at this moment, passed to its `pose`.

| Field | Description |
|---|---|
| `q` | 0 to 1: progress through the pastime. |
| `e` | Milliseconds since it began. |
| `v` | The version playing. |
| `k` | 0 to 1: how present the pastime is. It eases in at the start and out at the end, so scale every effect by it. |
| `mood` | The [`PastimeMood`](#pastimemood) it is played in. |
| `ctx` | The `FlairContext` of the frame. Its fields are `view` (the [`AvatarView`](#avatarview)), `now`, `t` (seconds, or 0 when motion is reduced), `dt`, `still`, `config`, `pointer`, `target`, `world`, `hover`, `fidget` and `wave`. |

### `StageKit`

```ts
interface StageKit {
  q: number;
  e: number;
  v: string;
  out: number;
  mood: PastimeMood;
  now: number;
  live: boolean;
  size: number;
  body: BodyState;
  config: AvatarConfig;
  emotes: AvatarEmotes;
  put(kind: SpriteKind, x: number, y: number, rot: number, scale?: number, opacity?: number, sx?: number): void;
  hand(x: number, y: number, wx?: number, wy?: number): void;
  once(name: string, when: number): boolean;
  every(ms: number, id?: string): boolean;
  flip(): number;
  spawn(particle: Partial<ParticleSpec> & Pick<ParticleSpec, 'kind' | 'life'>): void;
  letter(text: string, x: number, y: number, rot: number): void;
  sweat(): void;
  tear(): void;
  random(): number;
}
```

Everything a pastime's `stage` function receives each frame. Positions are in body units, relative to the body's centre, where +x is right and +y is down.

| Member | Description |
|---|---|
| `q`, `e`, `v`, `mood` | As in [`PoseMoment`](#posemoment). |
| `out` | 0 to 1.15: presence, with a little overshoot as things come out. |
| `now` | The engine's time, in milliseconds. |
| `live` | `false` once the pastime has been told to stop and is putting things away. Then fire nothing new. |
| `size` | The size props are drawn at: the prop scale times presence. |
| `body` | The `BodyState` of the body: `x`, `y`, `rot`, `vx`, `eyeShiftX`, `eyeShiftY` and `eyes`, where each eye is centred. |
| `config` | The [`AvatarConfig`](#avatarconfig) in effect. |
| `emotes` | Which [`AvatarEmotes`](#avataremotes) are switched on. Check before spawning a symbol of that kind. |
| `put(kind, x, y, rot, scale?, opacity?, sx?)` | Draws a prop. It comes out from behind the body and goes back the same way. |
| `hand(x, y, wx?, wy?)` | Puts a hand somewhere, usually on what it is holding. `wx` and `wy` wiggle it. |
| `once(name, when)` | `true` exactly once: the first frame `q` has passed `when`. For one-shot effects. |
| `every(ms, id?)` | `true` at most once every `ms`. Each call keeps its own timer, so several can run at once. Name the timer with `id` when the interval changes over time or the call is made only on some frames; unnamed, a call is known by its interval and its order among calls with that interval. |
| `flip()` | Alternates between -1 and 1 each time `every` fires. |
| `spawn(particle)` | Lets a particle go. It drifts and fades by itself. `x` and `y` are relative to the body. |
| `letter(text, x, y, rot)` | A lettered sound effect. Does nothing when lettering is off. |
| `sweat()` | A sweat drop by the temple. |
| `tear()` | A tear from one eye. |
| `random()` | A number from 0 to 1, from the avatar's own source of chance. |

### `bell`

```ts
const bell: (q: number, a: number, b: number, c: number, d: number) => number;
```

The basic beat of a pastime. It is 0 outside `a` to `d`, 1 across `b` to `c`, and eased between, using the same smooth step as the rest of the engine.

### `PASTIME_MS`

```ts
const PASTIME_MS: Record<PastimeName, number>;
```

How long each pastime takes, in milliseconds, in an easy mood. The value comes from the pastime's own definition. A pastime with neither a definition nor a built-in length takes 6000.

### `PASTIME_VERSIONS`

```ts
const PASTIME_VERSIONS: Record<PastimeName, readonly PastimeVersion[]>;
```

The ways each pastime can turn out. The first version in each list is the one where things go well. A pastime with no written versions has one plain version, `plain`, that ends on `joy`.

### `PASTIME_LEANINGS`

```ts
const PASTIME_LEANINGS: Record<PastimeName, Partial<Record<DayPart | 'happy' | 'glum' | 'stressed' | 'tired', number>>>;
```

What each pastime suits: a time of day or a state of mind. The values are the `leans` of [`PastimeDef`](#pastimedef), and an empty map for a pastime that has none.

### `pastimeFeelings`

```ts
function pastimeFeelings(name: PastimeName, version?: string): readonly Emotion[]
```

The feelings one version of a pastime may end on. An unknown or missing version gives the first version's feelings.

## Superpowers

Imported from `maru-buddy/core`. A superpower is a short, spectacular move, about six to eight seconds long, that the avatar performs when asked. It is switched on by `behavior.superpowers` and started by a `superpower` event, or by a right-click or Alt+click on the avatar. Each one is written as a [`SuperpowerDef`](#superpowerdef) in a pack file under `src/core/superpowers/`. The packs are merged into [`SUPERPOWERS`](#superpowers-1) by name. The README section [Superpowers](README.md#superpowers) describes the moves and their staging.

### `SuperpowerDef`

```ts
interface SuperpowerDef {
  title: string;
  ms: number;
  scriptMs?: number;
  quick?: readonly (readonly [number, number])[];
  pose(p: Targets, at: PoseMoment): void;
  stage(kit: SuperKit): PastimeStage | null;
}
```

A superpower. It is written like a pastime: `pose` shapes the face and body each frame, and `stage` places drawings and fires one-shot effects. On top of that, a superpower may draw behind the body, tint it, flash it, grow or shrink it, and fade it out.

| Field | Description |
|---|---|
| `title` | What people see: a short plain-English name, two to four words, Title Case. Shown by [`superpowerTitle`](#superpowertitle). |
| `ms` | How long it takes, start to finish. Six to eight seconds suits most. |
| `scriptMs` | The length its beats were written for, when `ms` has since been made longer. The move then plays to `ms`, and `q` still runs 0 to 1 through the beats as written. Used only with `scriptMs`. |
| `quick` | Stretches of the beats, each `[from, to]` in `q`, that keep the speed they were written at however long `ms` is: an impact, a dash, a snap. They must be in order and must not overlap. Used only with `scriptMs`. |
| `pose(p, at)` | Shapes the face and body for this moment. `at.v` is empty and `at.mood` is `easy`. Called every frame. |
| `stage(kit)` | Places drawings, fires effects, and says what the mouth and head do. Returns a [`PastimeStage`](#pastimestage) or `null`. Called every frame. |

### `SuperKit`

```ts
interface SuperKit extends StageKit {
  back(kind: SpriteKind, x: number, y: number, rot?: number, scale?: number, opacity?: number, sx?: number): void;
  front(kind: SpriteKind, x: number, y: number, rot?: number, scale?: number, opacity?: number, sx?: number): void;
  tint(paint: Paint, amount: number): void;
  flash(amount: number): void;
  grow(factor: number): void;
  fade(opacity: number): void;
  eyes(paint: Paint): void;
  camera(zoom: number, x?: number, y?: number, tilt?: number): void;
  shake(amount: number): void;
  jolt(amount: number): void;
  shout(text: string, x: number, y: number, rot: number, tone?: Paint, scale?: number, life?: number): void;
}
```

What a superpower's `stage` receives: everything in [`StageKit`](#stagekit), plus the methods below. Methods that take a `kind` draw a built-in drawing from [`SPRITES`](#sprites). Methods that take a `Paint` use the names in [`Paint`](#paint). The methods marked as frame-scoped must be called every frame the effect should hold.

| Method | Description |
|---|---|
| `back(kind, x, y, rot?, scale?, opacity?, sx?)` | Draws something behind the body, such as an aura, a backdrop or a giant figure. It is placed exactly where given, at the size given, unlike `put`. |
| `front(kind, x, y, rot?, scale?, opacity?, sx?)` | Draws something in front of the body and whatever it holds, placed exactly. For beams, orbs and clones. |
| `tint(paint, amount)` | Washes the whole body in a colour, under the eyes. `amount` is 0 to 1. Frame-scoped. |
| `flash(amount)` | An impact frame: the body goes white. `amount` is 0 to 1. Use it for one or two frames. |
| `grow(factor)` | Grows or shrinks the whole body from where it stands. 1 is its own size. Frame-scoped. |
| `fade(opacity)` | Fades the body itself: 0 is gone, 1 is there. What it holds, and what is drawn round it, stay. Frame-scoped. |
| `eyes(paint)` | Colours the eyes for this frame, such as silver, red or pink. They keep their shape and follow every squash and blink. Only applies while the move is mostly in. Frame-scoped. |
| `camera(zoom, x?, y?, tilt?)` | Directs the camera for this frame. A `zoom` below 1 pulls back for a wide shot; above 1 pushes in. The ground never moves: the line the avatar stands on stays on the host's ledge, and the picture grows or shrinks upward from it. `x` is the point along the ground the camera centres on, measured from where the avatar stands at rest. `y` is ignored (older moves pass it). `tilt` leans the picture about the ground under the centre, in degrees. The camera glides to each new framing (critically damped, about a third of a second) rather than cutting, and glides home after the move. Frame-scoped. |
| `cut()` | A hard cut: this frame the camera jumps straight to the framing `camera` asked for instead of gliding there. Only for a change of scene hidden by a white-out, a flash or an impact frame. Call it once, from `once(...)`. Frame-scoped. |
| `shake(amount)` | Shakes the whole picture this frame by about `amount` units: a rumble while power builds. Frame-scoped. |
| `jolt(amount)` | A blow that shakes the whole picture and dies away by itself. Call it once, from `once(...)`. 3 is a hit and 8 is an explosion. |
| `shout(text, x, y, rot, tone?, scale?, life?)` | Big lettering in a colour of your choice. Does nothing when lettering is off. |

### `SUPERPOWERS`

```ts
const SUPERPOWERS: Record<string, SuperpowerDef>;
```

Every superpower, keyed by its name, merged from the pack files in `src/core/superpowers/`. A `superpower` event names one of these keys.

### `SUPERPOWER_NAMES`

```ts
const SUPERPOWER_NAMES: readonly string[];
```

The keys of [`SUPERPOWERS`](#superpowers-1), in the order the packs list them.

### `superpowerTitle`

```ts
function superpowerTitle(id: string): string
```

What people see for a superpower: its `title`, such as "Golden Transformation" for `goldenTransformation`. An id that is not a superpower gives itself back.

### `stageZoom`

```ts
function stageZoom(zoom: number, size: number, stage: number): number
```

The zoom to draw a superpower's camera at, for an avatar `size` pixels wide, when the moves were framed for one `stage` pixels wide (see `behavior.superpowerStage`). A close-up (a zoom of 1 or more) is returned as it is. On a smaller avatar, a pull-back keeps the picture as big on screen as it was framed, but never shrinks the avatar below its own size. A renderer applies it to `frame.camera.zoom`. If the avatar is not smaller than `stage`, or `size` or `stage` is not usable, `zoom` is returned unchanged.

## Physics

Imported from `maru-buddy/core`. Small, exact physics for things that fly: thrown rubble, a bouncing ball, a body that recoils and settles. Everything here is a plain function of time, so a movement looks the same on every run and at any frame rate.

### `Toss`

```ts
interface Toss {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity?: number;
  floor?: number;
  bounce?: number;
  grip?: number;
  drag?: number;
  spin?: number;
}
```

A thrown thing, described by where and how fast it starts. Up is negative `vy`. Speeds are in units per second.

| Field | Default | Description |
|---|---|---|
| `x`, `y` | required | Where it starts. |
| `vx`, `vy` | required | How fast it starts, in units per second. |
| `gravity` | `0` | Pull downward, in units per second squared. 0 floats; 300 to 600 feels like weight. |
| `floor` | none | The height of the ground. Without it the thing falls for ever. |
| `bounce` | `0.45` | How much of its speed a bounce keeps, 0 to 1. 0 lands dead; 0.5 is a rock; 0.8 is a ball. |
| `grip` | `0.7` | How much sideways speed each bounce keeps, 0 to 1. |
| `drag` | `0` | How quickly the air slows it, per second. 3 stops a burst within a second. |
| `spin` | `0` | Degrees per second while it flies. It stops turning when it comes to rest. |

### `Flight`

```ts
interface Flight {
  x: number;
  y: number;
  rot: number;
  resting: boolean;
  bounces: number;
}
```

Where a thrown thing is at one moment, as [`tossAt`](#tossat) returns it.

| Field | Description |
|---|---|
| `x`, `y` | The position. |
| `rot` | Degrees turned so far. |
| `resting` | `true` once it lies still on the ground. |
| `bounces` | How many times it has hit the ground. |

### `tossAt`

```ts
function tossAt(t: number, toss: Toss, out?: Flight): Flight
```

Where a thrown thing is `t` seconds after it was let go. With a `floor` and `gravity` it bounces, up to eight times, and comes to rest when a bounce is slower than 14 units per second. It then slides to a stop over a quarter of a second. Without a floor it flies freely, and `drag` bleeds off the speed it was thrown with. The result is written into `out` and returned, so a caller can reuse one object.

### `springAt`

```ts
function springAt(t: number, hz?: number, damping?: number): number
```

A spring let go: it starts at 1, swings through 0 and dies away. Multiply a recoil, a wobble or an overshoot by it. `hz` is the number of swings per second, default 3. `damping` is how quickly it dies, default 6: 4 is lively and 10 is firm. Returns 1 for any `t` of 0 or less.

### `arcAt`

```ts
function arcAt(q: number, x0: number, y0: number, x1: number, y1: number, height: number, out?: { x: number; y: number }): { x: number; y: number }
```

A point on a thrown arc from `(x0, y0)` to `(x1, y1)`. `q` runs from 0 to 1 and is clamped to that range. `height` is how far above the straight line the top of the arc rises. The point is written into `out` and returned.

### `jitter`

```ts
function jitter(now: number, seed?: number): number
```

A steady, repeatable jitter between -1 and 1 for the time `now`, in milliseconds. It is for shakes and tremors. `seed` gives another strand, so two jitters with different seeds do not move in step. The default seed is 0.

## Life and day

Imported from `maru-buddy/core`. The avatar's inner life is three slow numbers that follow what has really happened in the session: spirits, stress and fatigue. Nothing in it is random. Every change has a cause in an event the host sent. The README section [Its inner life](README.md#its-inner-life) describes how it shows. The helpers that change the numbers (`feel`, `passTime`, `afterPastime`, `copyLife`) are internal and are not exported.

### `AvatarLife`

```ts
interface AvatarLife {
  spirits: number;
  stress: number;
  fatigue: number;
  turns: number;
  greeted: string | null;
}
```

The inner life, as [`getLife`](#getlife) returns it and [`life`](#avatarview) reports it.

| Field | Range | Description |
|---|---|---|
| `spirits` | -1 to 1 | How the session has been going. Finished turns lift it, failures drop it, and it drifts back to mildly cheerful. |
| `stress` | 0 to 1 | Failures, errors and long waits on the user wind it up. Rest, a good turn or a bit of attention winds it down. |
| `fatigue` | 0 to 1 | Builds while it works and fades while it rests, fastest asleep. |
| `turns` | whole number, at least 0 | How many turns it has seen through to the end. |
| `greeted` | `yyyy-mm-dd` or `null` | The day it last said hello, so that it greets once a day. |

### `NEUTRAL_LIFE`

```ts
const NEUTRAL_LIFE: AvatarLife;
```

The starting inner life: `spirits` 0.1, `stress` 0, `fatigue` 0, `turns` 0, `greeted` `null`.

### `LifeMood`

```ts
type LifeMood = 'happy' | 'content' | 'glum' | 'stressed' | 'tired';
```

The one word for how the avatar is, for a label or a `data-` attribute. It is the result of [`lifeMood`](#lifemood-1).

### `lifeMood`

```ts
function lifeMood(life: AvatarLife): LifeMood
```

Reduces an inner life to one word. The checks are made in this order: `stress` of 0.55 or more gives `stressed`; `fatigue` of 0.6 or more gives `tired`; `spirits` of -0.35 or less gives `glum`; `spirits` of 0.45 or more gives `happy`; otherwise `content`.

### `DayPart`

```ts
type DayPart = 'morning' | 'day' | 'evening' | 'night';
```

A part of the day, from [`dayPart`](#daypart-1).

### `dayPart`

```ts
function dayPart(hour: number): DayPart
```

The part of the day for a local `hour` from 0 to 24. Morning is from 5 up to 11, day from 11 up to 17, evening from 17 up to 22, and night is everything else.

### `sanitizeLife`

```ts
function sanitizeLife(value: unknown, base?: AvatarLife): AvatarLife
```

Makes a stored inner life whole and in range. Each field that is missing or not a usable value falls back to the same field of `base`, which defaults to [`NEUTRAL_LIFE`](#neutral_life). Numbers are clamped: `spirits` to -1 to 1, `stress` and `fatigue` to 0 to 1, and `turns` is rounded down to a whole number, at least 0. `greeted` keeps a string or `null`. The engine uses it on the `life` option and on `life` events.

## World and ledges

Imported from `maru-buddy/core`. Where the avatar stands. The host's UI is reduced to ledges: the top edges of the composer and of whatever panels are stacked above it. The avatar rides the topmost ledge at its position. When a ledge appears under it, it hops up; when one goes away, it falls to the next; when thrown, it lands on whichever ledge it meets. The class is framework-free. Positions are viewport pixels and time is seconds, and `x` and `y` is the point between the avatar's feet.

### `Ledge`

```ts
interface Ledge {
  id: string;
  left: number;
  right: number;
  top: number;
}
```

A surface the avatar can stand on: a horizontal span at a height, in viewport pixels. A ledge with a side that is not a number cannot be stood on, and is ignored.

| Field | Description |
|---|---|
| `id` | A name for the ledge, used to tell one from another. |
| `left`, `right` | The horizontal extent. |
| `top` | The height of the surface. |

### `WorldMode`

```ts
type WorldMode = 'perched' | 'walking' | 'windup' | 'airborne' | 'held';
```

What the avatar's body is doing in the world. `perched` is standing on a ledge; `walking` is strolling along it; `windup` is the crouch before a jump; `airborne` is flying through the air; `held` is being dragged by the user.

### `WorldOptions`

```ts
interface WorldOptions {
  radius: number;
  home?: number;
  gravity?: number;
  walkSpeed?: number;
}
```

Options for the [`World`](#world) constructor.

| Field | Default | Description |
|---|---|---|
| `radius` | required | Half the avatar's width, in pixels. Used to keep it off the window's edges. |
| `home` | `0.08` | 0 to 1: where along the home ledge it lives. |
| `gravity` | `2600` | Pull downward, in pixels per second squared. A value that is not a positive finite number is ignored. |
| `walkSpeed` | `90` | Walking speed, in pixels per second. A value that is not a positive finite number is ignored. |

### `WorldFrame`

```ts
interface WorldFrame {
  x: number;
  y: number;
  mode: WorldMode;
  vx: number;
  vy: number;
  facing: -1 | 1;
  landed: number;
  appeared: { dx: number; dy: number } | null;
  homeChanged: number | null;
}
```

The result of one [`step`](#world). It is what the renderer reads each frame.

| Field | Description |
|---|---|
| `x`, `y` | The position between the feet, in pixels. |
| `mode` | The current [`WorldMode`](#worldmode). |
| `vx`, `vy` | The velocity, in pixels per second. |
| `facing` | `-1` for left, `1` for right. |
| `landed` | The downward speed at the moment of landing, in this step only. 0 otherwise. |
| `appeared` | A ledge that was not there before, in this step only: the direction to it. `null` otherwise. |
| `homeChanged` | Set once, after the user throws or drops it somewhere new: the new home, 0 to 1. `null` otherwise. |

### `World`

```ts
class World {
  x: number;
  y: number;
  vx: number;
  vy: number;
  mode: WorldMode;
  facing: -1 | 1;
  home: number;
  radius: number;

  constructor(options: WorldOptions);
  setLedges(given: Ledge[], homeId: string, bounds: { width: number; height: number }): void;
  step(dt: number): WorldFrame;
  grab(): void;
  dragTo(x: number, y: number): void;
  release(vx: number, vy: number): void;
  walkBy(dx: number): void;
  settleNow(): void;
  goHome(): void;
}
```

The avatar's position and movement on the ledges. The public fields are the state a renderer may read. The methods are called by the host.

| Member | Description |
|---|---|
| `x`, `y`, `vx`, `vy`, `mode`, `facing` | The current state, as in [`WorldFrame`](#worldframe). |
| `home` | Where along the home ledge it lives, 0 to 1. |
| `radius` | Half the avatar's width, in pixels. |
| `constructor(options)` | Creates the world. See [`WorldOptions`](#worldoptions). |
| `setLedges(given, homeId, bounds)` | Call every frame with the current ledges. `homeId` names the composer's ledge, and `bounds` is the window's size in pixels. A ledge that appears is noted, so the step can report it. |
| `step(dt)` | Advances the world by `dt` seconds and returns a [`WorldFrame`](#worldframe). A `dt` that is not positive moves nothing. A long stall is taken a tenth of a second at a time. |
| `grab()` | The user has picked the avatar up. It enters the `held` mode. |
| `dragTo(x, y)` | Moves the held avatar to a point. It does nothing unless the avatar is held. |
| `release(vx, vy)` | Lets go with a velocity in pixels per second, clamped to plus or minus 2400. It enters the `airborne` mode. Where it lands becomes the new home. |
| `walkBy(dx)` | Strolls along the current ledge by `dx` pixels. Only while perched. |
| `settleNow()` | Stands on the right ledge immediately, with no travel. For reduced motion. |
| `goHome()` | Walks back to the home spot, if the avatar is perched or walking and more than 4 pixels away from it. |

## Rendering your own (low level)

Imported from `maru-buddy/core`. Use these if you draw the avatar with something other than [`Maru`](#maru). The [`Animator`](#animator) turns the engine's view into a [`Frame`](#frame) every frame. The frame holds plain numbers and SVG path strings, so any renderer can paint it. All lengths are in avatar units, where the body is roughly a circle of radius [`BODY_RADIUS`](#body_radius) centred on the origin. The React component's own painter is not exported.

### `Animator`

```ts
class Animator {
  still: boolean;
  inputs: AnimatorInputs;
  constructor(options?: AnimatorOptions);
  get atRest(): boolean;
  land(impact: number): void;
  noticeAt(dx: number, dy: number): void;
  setConfig(config: AvatarConfig): void;
  step(engine: AvatarEngine, at?: number): Frame;
}
```

Turns the engine's state into a drawing, every frame. It owns the body and eyes, and an internal flair layer adds the extra drawings on top. It is framework-free: it returns numbers and paths.

| Member | Description |
|---|---|
| `still` | Reduced motion. The poses change with state, but nothing loops. |
| `inputs` | The pointer, caret, drag, hover, world and target inputs, as [`AnimatorInputs`](#animatorinputs). Read on each `step`. |
| `constructor(options?)` | Creates the animator. See [`AnimatorOptions`](#animatoroptions). |
| `atRest` | `true` once nothing has visibly moved for a few frames, and nothing is due to. A renderer may draw less often while this holds. It turns `false` on the first frame anything starts. |
| `land(impact)` | The body has just landed on a ledge. `impact` is 0 for a step to 1 for a hard fall. |
| `noticeAt(dx, dy)` | Something appeared in the UI in that direction, in CSS pixels. The avatar glances at it. |
| `setConfig(config)` | Replaces the configuration. A numeric field that is not a usable number falls back to its default. |
| `step(engine, at?)` | Advances to `at` (the engine clock, in milliseconds; defaults to `engine.now()`) and returns the [`Frame`](#frame) to draw. Called again from inside its own step, it returns the last frame. |

### `AnimatorOptions`

```ts
interface AnimatorOptions {
  config?: AvatarConfig;
  still?: boolean;
  random?: () => number;
}
```

Options for the [`Animator`](#animator) constructor.

| Field | Default | Description |
|---|---|---|
| `config` | [`DEFAULT_CONFIG`](#default_config) | The configuration. |
| `still` | `false` | Reduced motion. |
| `random` | `Math.random` | The random source. Pass a seeded one in tests. |

### `AnimatorInputs`

```ts
interface AnimatorInputs {
  pointer: { dx: number; dy: number } | null;
  caret: { dx: number; dy: number } | null;
  drag: { x: number; y: number } | null;
  hover: boolean;
  world: WorldInput | null;
  target: { dx: number; dy: number } | null;
}
```

What the animator looks at and reacts to, set on [`Animator.inputs`](#animator).

| Field | Description |
|---|---|
| `pointer` | The vector from the avatar's centre to the pointer, in CSS pixels. `null` when there is none. |
| `caret` | The vector from the avatar's centre to the text caret, in CSS pixels. |
| `drag` | Where the user is dragging the body to, in avatar units. |
| `hover` | Whether the pointer is over the avatar. |
| `world` | What the perch physics is doing, if the avatar is free to move. See [`WorldInput`](#worldinput). |
| `target` | The vector to the thing that needs the user's answer, in CSS pixels. |

### `Frame`

```ts
interface Frame {
  bodyX: number;
  bodyY: number;
  bodySx: number;
  bodySy: number;
  bodyRot: number;
  bodyPath: string;
  shadeX: number;
  shadeY: number;
  lit: number;
  highlight: number;
  blush: number;
  blushX: number;
  blushY: number;
  blushSpread: number;
  eyes: [EyeFrame, EyeFrame];
  lidY: number;
  shadowScale: number;
  shadowOpacity: number;
  tone: Tone;
  toolRingOpacity: number;
  subagentRingOpacity: number;
  tools: ElectronFrame[];
  toolTrails: ElectronFrame[];
  subagents: ElectronFrame[];
  emotes: EmoteFrame[];
  ripples: RippleFrame[];
  worn: SpriteFrame[];
  held: SpriteFrame[];
  eyeCenters: [{ x: number; y: number }, { x: number; y: number }];
  eyeGlyph: { kind: SpriteKind; amount: number; rot: number; scale: number } | null;
  mouth: { d: string; opacity: number };
  aura: { outer: string; mid: string; inner: string; opacity: number };
  arcs: string[];
  flash: number;
  tint: { paint: Paint; amount: number } | null;
  eyePaint: Paint | null;
  bodyOpacity: number;
  camera: { x: number; y: number; zoom: number; rot: number; cut?: boolean } | null;
  superpower: string | null;
  backdrop: SpriteFrame[];
  eyeShine: { x: number; y: number; r: number }[];
  stroll: number | null;
  goHome: boolean;
  pastime: string | null;
  pastimeVersion: string | null;
  pastimeMood: string | null;
  pastimeFeeling: string | null;
}
```

One frame of drawing, as [`Animator.step`](#animator) returns it. Each field is one part of the drawing, in avatar units.

| Field | Description |
|---|---|
| `bodyX`, `bodyY` | Where the body's centre is. |
| `bodySx`, `bodySy` | The body's horizontal and vertical scale, for squash and stretch. |
| `bodyRot` | Degrees the face is turned. The silhouette itself does not rotate. |
| `bodyPath` | The silhouette, centred on the origin, as SVG path data. |
| `shadeX`, `shadeY` | The offset of the lit region. The shaded crescent shows on the opposite side. |
| `lit` | 0 to 1: the size of the lit region. 0 leaves the whole body in the shade tone. |
| `highlight` | 0 to 1: the opacity of the highlight chip. |
| `blush`, `blushX`, `blushY`, `blushSpread` | 0 to 1 opacity of the cheeks, where they sit, and how far they spread. |
| `eyes` | The left eye, then the right: each an [`EyeFrame`](#eyeframe). |
| `lidY` | Everything of the eyes above this line is hidden, for a flat upper lid. |
| `shadowScale`, `shadowOpacity` | The contact shadow under the body. |
| `tone` | The [`Tone`](#tone) of the body. |
| `toolRingOpacity`, `subagentRingOpacity` | The opacity of the tool ring and the subagent ring. |
| `tools`, `toolTrails`, `subagents` | Electron positions for tool calls, their trails, and subagents: [`ElectronFrame`](#electronframe) lists. |
| `emotes` | Symbols that float around the avatar: [`EmoteFrame`](#emoteframe) list. Capped at `MAX_EMOTES`. |
| `ripples` | Rings that pulse outward: [`RippleFrame`](#rippleframe) list. |
| `worn` | Wearables and moment props, drawn on the body inside its squash, over the eyes. Capped at `MAX_WORN`. |
| `held` | Props, hands and feet beside the body. They follow the body's position but do not squash. Capped at `MAX_HELD`. |
| `eyeCenters` | Where each eye is centred, for a symbol that replaces them. |
| `eyeGlyph` | A symbol to draw in place of both eyes, or `null`. Fade the eyes out by `amount`. |
| `mouth` | The mouth's path (`d`) and its opacity. |
| `aura` | The power-up flames, centred on the body: three paths (`outer`, `mid`, `inner`) and an opacity. Empty paths when not powered. |
| `arcs` | Lightning crawling over the aura, as paths around the body's centre. Capped at `MAX_ARCS`. |
| `flash` | 0 to 1: an impact frame. Draw the body white at this opacity. |
| `tint` | A colour to wash over the body, under the eyes, or `null`. |
| `eyePaint` | A colour to draw the eyes in instead of their own, or `null`. |
| `bodyOpacity` | 0 to 1: how much of the body is there. Below 1 only while a superpower fades it. |
| `camera` | Where the picture looks from while a superpower directs it, pinned at the ground: the line the avatar stands on (`BODY_RADIUS` below its centre) stays where it is, the point `x` along it is centred, everything is `zoom` times its size about that point and turned `rot` degrees. `y` is a vertical shake only. `cut` is true on the one frame a move cuts hard instead of gliding. Draw it as `translate(0 R) scale(zoom) rotate(rot) translate(-x, -R - y)` with R = `BODY_RADIUS`. `null` for the plain view. |
| `superpower` | The superpower playing now, or `null`. |
| `backdrop` | Focus lines and sunbursts, drawn behind the body. Capped at `MAX_BACKDROP`. |
| `eyeShine` | Glints in the eyes, two per eye. A radius of 0 means hidden. |
| `stroll` | One-shot: stroll this many pixels along the ledge, or `null`. |
| `goHome` | One-shot: walk back to the home spot. |
| `pastime`, `pastimeVersion`, `pastimeMood`, `pastimeFeeling` | The pastime playing now, the version and mood it is played in, and the feeling it is ending on. Each is `null` when none applies. |

### `EyeFrame`

```ts
interface EyeFrame {
  d: string;
  width: number;
}
```

One eye: a thick, round-capped stroke. `d` is the path and `width` its thickness, in avatar units.

### `ElectronFrame`

```ts
interface ElectronFrame {
  x: number;
  y: number;
  r: number;
  opacity: number;
  front: boolean;
  failed: boolean;
}
```

One electron: a dot that circles the avatar for a tool call or a subagent.

| Field | Description |
|---|---|
| `x`, `y` | The centre of the dot. |
| `r` | The radius of the dot. |
| `opacity` | 0 to 1. |
| `front` | `true` when it is in front of the body, `false` when it passes behind it. |
| `failed` | `true` when its call failed. |

### `RippleFrame`

```ts
interface RippleFrame {
  r: number;
  opacity: number;
}
```

One ring that pulses outward from the avatar. `r` is its radius and `opacity` its opacity. At most `MAX_RIPPLES` are drawn at once.

### `EmoteKind`

```ts
type EmoteKind = SpriteKind;
```

The name of a symbol that floats around the avatar. It is the same as a [`SpriteKind`](#spritekind).

### `EmoteFrame`

```ts
type EmoteFrame = SpriteFrame;
```

One symbol to draw, as a [`SpriteFrame`](#spriteframe).

### `Tone`

```ts
type Tone = 'normal' | 'attention' | 'error' | 'muted' | 'power';
```

The colour family of the body. `normal` is the signature colour. The others are reserved for exceptions, and their names are `attention`, `error`, `muted` and `power`.

### `SpriteFrame`

```ts
interface SpriteFrame {
  kind: SpriteKind;
  x: number;
  y: number;
  scale: number;
  sx?: number;
  rot: number;
  opacity: number;
  text?: string;
  tone?: Paint;
  shapes?: readonly PropShape[];
  ox?: number;
  oy?: number;
}
```

One sprite to draw. Coordinates are avatar units around the body's centre.

| Field | Description |
|---|---|
| `kind` | The [`SpriteKind`](#spritekind) to draw. |
| `x`, `y` | Where its origin sits. |
| `scale` | Its size. |
| `sx` | An extra horizontal scale, for flat things that spin. |
| `rot` | Its rotation, in degrees. |
| `opacity` | 0 to 1. |
| `text` | For `sfx`: the lettering. |
| `tone` | For `sfx`: the colour of the lettering. |
| `shapes` | For `custom`: the drawing itself, a list of [`PropShape`](#propshape). |
| `ox`, `oy` | For `custom`: the point in the drawing that sits at `x` and `y`. |

### `ParticleSpec`

```ts
interface ParticleSpec {
  kind: SpriteKind;
  born: number;
  life: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  wobble: number;
  wobbleRate: number;
  scale0: number;
  scale1: number;
  rot0: number;
  spin: number;
  floor?: number;
  bounce?: number;
  drag?: number;
  text?: string;
  tone?: Paint;
}
```

A free-flying sprite that the animator moves for you. It drifts and fades by itself.

| Field | Description |
|---|---|
| `kind` | The sprite to draw. |
| `born`, `life` | When it was made, and how long it lives, in milliseconds. |
| `x`, `y`, `vx`, `vy` | Its starting position and velocity, in avatar units. |
| `gravity` | Pull downward. |
| `wobble`, `wobbleRate` | How far it sways sideways, and how fast. |
| `scale0`, `scale1` | Its size at birth and at the end of its life. |
| `rot0`, `spin` | Its starting rotation and how fast it turns. |
| `floor` | The height of the ground. With it, the particle bounces and comes to rest. Needs `gravity`. |
| `bounce` | How much of its speed a bounce keeps, 0 to 1. |
| `drag` | How quickly the air slows it, per second. |
| `text`, `tone` | For a lettered sound effect: the text and its colour. |

### `WorldInput`

```ts
interface WorldInput {
  mode: WorldMode;
  vx: number;
  vy: number;
  facing: -1 | 1;
}
```

What the perch physics is doing, in pixels per second, as [`AnimatorInputs.world`](#animatorinputs) takes it. It is the same as the matching fields of [`WorldFrame`](#worldframe).

### `FlairFrame`

```ts
interface FlairFrame {
  emotes: SpriteFrame[];
  backdrop: SpriteFrame[];
  worn: SpriteFrame[];
  held: SpriteFrame[];
  eyeGlyph: { kind: SpriteKind; amount: number; rot: number; scale: number } | null;
  mouth: { d: string; opacity: number };
  aura: { outer: string; mid: string; inner: string; opacity: number };
  arcs: string[];
  flash: number;
  tint: { paint: Paint; amount: number } | null;
  eyePaint: Paint | null;
  bodyScale: number;
  bodyOpacity: number;
  camera: { x: number; y: number; zoom: number; rot: number; cut?: boolean } | null;
  powered: boolean;
  stroll: number | null;
  goHome: boolean;
}
```

The extra drawings for one frame, made by the flair layer and merged into the [`Frame`](#frame) by the animator. Most fields share their names and meaning with the matching fields of `Frame`. `bodyScale` is the whole body's size from where it stands (1 is its own size). `powered` says whether the avatar is powered up.

### `BODY_RADIUS`

```ts
const BODY_RADIUS = 26;
```

The radius of the body's circle, in avatar units. Props are drawn around it, and a prop about 40 units across reads well beside it.

### `TOOL_RING`

```ts
const TOOL_RING = { rx: 39, ry: 12.5, tiltDeg: -18 } as const;
```

The ring on which tool electrons travel: crossed ellipses, with a horizontal radius of 39, a vertical radius of 12.5, and a tilt of -18 degrees.

### `SUBAGENT_RING`

```ts
const SUBAGENT_RING = { rx: 46, ry: 16, tiltDeg: 24 } as const;
```

The larger outer ring on which subagent satellites travel: a horizontal radius of 46, a vertical radius of 16, and a tilt of 24 degrees.

### `MAX_TOOL_ELECTRONS`

```ts
const MAX_TOOL_ELECTRONS = 6;
```

The most tool electrons drawn at once. The animator caps the list at this count.

### `MAX_SUBAGENT_ELECTRONS`

```ts
const MAX_SUBAGENT_ELECTRONS = 4;
```

The most subagent satellites drawn at once.

### `TRAIL_GHOSTS`

```ts
const TRAIL_GHOSTS = 2;
```

How many fading copies are drawn behind each fast tool electron.

### `MAX_EMOTES`

```ts
const MAX_EMOTES = 96;
```

The most emote frames the animator returns in one frame. It also keeps its particle list below this count. The source has no doc comment for this constant.

### `MAX_BACKDROP`

```ts
const MAX_BACKDROP = 12;
```

The most backdrop drawings (focus lines and sunbursts) in one frame. The React component pre-renders this many nodes.

### `MAX_ARCS`

```ts
const MAX_ARCS = 4;
```

The most bolts of lightning alive at once.

### `MAX_WORN`

```ts
const MAX_WORN = 6;
```

The most wearables and moment props drawn on the body in one frame.

### `MAX_HELD`

```ts
const MAX_HELD = 8;
```

The most props, hands and feet drawn beside the body in one frame.

### `MAX_RIPPLES`

```ts
const MAX_RIPPLES = 3;
```

The most ripples alive at once. The React component pre-renders this many ring nodes.

### `MAX_SPRITE_SHAPES`

```ts
const MAX_SPRITE_SHAPES = 16;
```

The most shapes any one built-in sprite may have.

### `SPRITES`

```ts
const SPRITES: Record<SpriteKind, readonly Shape[]>;
```

Every drawing the avatar uses besides its body and eyes, keyed by name: manga symbols and backdrops, lettering, props, wearables, hands and feet, and the drawings for the pastimes and superpowers. Each sprite is a short list of [`Shape`](#shape) values around its own origin, painted back to front. The core set is defined in `src/core/shapes.ts`, and the packs under `src/core/sprites/` add to it. Drawings are drawn in body units. Props are oversized on purpose, and wearables sit on the body with no offset.

### `SpriteKind`

```ts
type SpriteKind = keyof typeof SPRITES;
```

The name of any drawing in [`SPRITES`](#sprites). Symbols include `spark`, `heart`, `drop`, `note` and `bang`. Held props include `book`, `pencil` and `wrench`. The wearable names from [`WEARABLES`](#wearables) are also sprite kinds.

### `Shape`

```ts
interface Shape {
  d: string;
  fill?: Paint;
  stroke?: Paint;
  width?: number;
  opacity?: number;
}
```

One path in a built-in sprite.

| Field | Description |
|---|---|
| `d` | SVG path data. |
| `fill` | The fill, as a [`Paint`](#paint). |
| `stroke` | The stroke, as a [`Paint`](#paint). |
| `width` | The stroke width, in the sprite's own units. |
| `opacity` | Opacity from 0 to 1. |

### `Paint`

```ts
type Paint =
  | 'ink' | 'outline' | 'paper' | 'body' | 'shade' | 'eye'
  | 'attention' | 'error' | 'spark' | 'love' | 'drop'
  | 'wear' | 'wearShade' | 'wearAccent' | 'power' | 'powerCore'
  | 'wood' | 'woodLight' | 'metal' | 'metalShade' | 'leaf' | 'glass' | 'visor' | 'mouth'
  | `fx${FxName}` | `glow${FxName}` | `soft${FxName}` | `beam${FxName}`;
```

A named colour. Most names follow the avatar's own colours, so they change with the palette. The `fx` names (`fxRed`, `fxGold` and so on) are fixed, bright colours for superpowers, the same whatever colour the avatar is. The `glow`, `soft` and `beam` families are the same colours as light. `glow` is a white-hot heart fading out through the colour to nothing, for an orb or a blast. `soft` is the colour alone, fading to nothing at the edge, for haze or an aura. `beam` is a bar of light, white down the middle and coloured either side.

### `FxName`

```ts
type FxName = 'Red' | 'Orange' | 'Gold' | 'Green' | 'Cyan' | 'Blue' | 'Purple' | 'Pink' | 'White' | 'Black' | 'Grey' | 'Brown';
```

The colour names used after the `fx`, `glow`, `soft` and `beam` prefixes of a [`Paint`](#paint).

### `FX_NAMES`

```ts
const FX_NAMES: readonly FxName[];
```

The twelve values of [`FxName`](#fxname), in the order above.

### `WEARABLES`

```ts
const WEARABLES = [
  'none', 'glasses', 'halfGlasses', 'bow', 'antenna', 'cap', 'beanie', 'headphones', 'visor', 'hardhat',
  'propeller', 'dish', 'headband', 'catEars', 'sprout', 'scope', 'shades', 'monocle', 'goggles', 'crown',
  'topHat', 'wizardHat', 'strawHat', 'chefHat', 'halo', 'flowerCrown', 'bunnyEars', 'earmuffs', 'headlamp',
] as const;
```

Things people can choose to put on the avatar. `none` puts nothing on. Its eyes always stay readable. The choice is made with `look.wearable` or the settings panel.

### `WearableName`

```ts
type WearableName = (typeof WEARABLES)[number];
```

One of the names in [`WEARABLES`](#wearables).

### `TOOL_PROPS`

```ts
const TOOL_PROPS: { read: 'book'; search: 'magnifier'; edit: 'pencil'; shell: 'wrench'; web: 'globe'; other: null };
```

The built-in prop for each kind of tool. A tool of kind `other` has no prop.

### `TOP_WEARABLES`

```ts
const TOP_WEARABLES: ReadonlySet<WearableName>;
```

The wearables that sit on top of the head: `cap`, `beanie`, `bow`, `antenna`, `hardhat`, `propeller`, `dish`, `catEars`, `sprout`, `goggles`, `crown`, `topHat`, `wizardHat`, `strawHat`, `chefHat`, `halo`, `flowerCrown` and `bunnyEars`. They make way for a party hat or a nightcap.

### `FACE_WEARABLES`

```ts
const FACE_WEARABLES: ReadonlySet<WearableName>;
```

The wearables that sit on the face and move with the eyes: `glasses`, `halfGlasses`, `scope`, `shades` and `monocle`.
