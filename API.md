# Maru API reference

Maru is an animated SVG mascot that mirrors the state of an AI coding tool. It is published as the npm package `maru-kit`, with a headless TypeScript engine and React components. This page documents every public export of all four entry points. They are ES modules only: there is no `require` build.

For narrative guides, see [README.md](README.md) (overview and guides), [INTEGRATION.md](INTEGRATION.md) (step-by-step wiring) and [SETTINGS.md](SETTINGS.md) (the settings panel and every control). Signatures here are condensed from `src/core` and `src/react`; the source is the authority.

## Entry points

### `maru-kit`

The React components and hooks. It also re-exports everything from `maru-kit/core`. React and React DOM 18 or later are optional peer dependencies: this entry point needs them, and `maru-kit/core` needs neither.

```ts
import { Maru, useAvatarEngine, createAvatarEngine, resolveConfig } from 'maru-kit';
```

### `maru-kit/core`

The headless engine. It has no React dependency and can be used from any framework. Its entry point is `src/core/index.ts`.

```ts
import { createAvatarEngine, describeSnapshot, guessToolKind } from 'maru-kit/core';
```

### `maru-kit/dom`

Draws the avatar on a page that is not written in React. Its entry point is `src/dom.ts`. The drawing is done by the React component, so `react` and `react-dom` 18 or later must be installed; the application writes no React of its own. The README's [Without React in your app](README.md#without-react-in-your-app) shows the same thing in context.

```ts
import { mount, type MaruHandle, type MountOptions, type MountProps } from 'maru-kit/dom';

const maru: MaruHandle = mount(document.getElementById('avatar')!, { size: 'medium' });
maru.say('Build passed');
maru.unmount();
```

`mount(container: Element, options?: MountOptions): MaruHandle` draws the avatar inside `container`. It throws a `TypeError` if `container` is not an element. Call `unmount()` before the element is removed.

```ts
function mount(container: Element, options?: MountOptions): MaruHandle;

type MountProps = Omit<MaruProps, 'engine'>;

interface MountOptions extends MountProps {
  engine?: AvatarEngine;          // an engine of your own; left out, one is made from engineOptions
  engineOptions?: EngineOptions;  // for the engine mount makes; ignored when engine is given
}

interface MaruHandle {
  readonly engine: AvatarEngine;
  send(event: AvatarEvent): void;
  say(text: string, options?: number | { ms?: number; emotion?: Emotion }): void;
  hush(): void;
  update(props: Partial<MountProps>): void;
  unmount(): void;
}
```

| Member | Description |
|---|---|
| `engine` | The `AvatarEngine` behind the avatar. |
| `send(event)` | The same as `engine.send(event)`. |
| `say(text, options?)` | The same as sending a `say` event. `options` is a length in milliseconds, or `{ ms?, emotion? }`: with an `emotion` (one of `EMOTIONS`) it acts the feeling out as it speaks. See [`AvatarEvent`](#avatarevent). |
| `hush()` | The same as sending a `hush` event. |
| `update(props)` | Changes some props. Those not named keep their value; `undefined` goes back to the default. Ignored after `unmount()`. |
| `unmount()` | Takes the avatar off the page and stops its work. The engine is left as it is. |

`mount` stores nothing. The `persistKey` option of `useAvatarEngine` is not available here. To keep the avatar's inner life across sessions, save `handle.engine.getLife()` yourself and pass it back on the next start as `engineOptions: { life }`. [`ageStoredLife`](#agestoredlife) ages a saved record by the time that has passed, which is what `useAvatarEngine` does with a `persistKey`.

### `maru-kit/superpowers`

The special moves as one module, for an application that wants them in its own bundle from the start rather than fetched when first wanted. It exports `SUPERPOWER_LIBRARY`. See [Superpowers](#superpowers).

```ts
import { registerSuperpowers } from 'maru-kit';
import { SUPERPOWER_LIBRARY } from 'maru-kit/superpowers';

registerSuperpowers(SUPERPOWER_LIBRARY);
```

## Contents

- [Entry points](#entry-points): `maru-kit`, `maru-kit/core`, `maru-kit/dom` (`mount`, `MountOptions`, `MountProps`, `MaruHandle`), `maru-kit/superpowers`
- [React components and hooks](#react-components-and-hooks): `Maru`, `MaruProps`, `MaruSprite`, `MaruSpriteProps`, `MaruSettings`, `MaruSettingsProps`, `useAvatarEngine`, `AVATAR_SIZES`, `AvatarSize`, `AvatarPerch`, `ElementLike`, `MaruAction`
- [The engine](#the-engine): `AvatarEngine`, `createAvatarEngine`, `EngineOptions`, `EngineDiagnosis`, `describeSnapshot`, `guessToolKind`
- [Events and state](#events-and-state): `AvatarEvent`, `AvatarSnapshot`, `AvatarView`, `BaseState`, `ReactionType`, `Tracked`, `ToolKind`, `NeedsReason`, `Emotion`, `EmotionId`, `EMOTIONS`, `EMOTION_MS`, `EMOTION_LIFTS`, `MAX_SPEECH_CHARS`, `MAX_ANSWER_CHARS`, `TalkPhase`, `PASTIMES`, `PASTIME_MOODS`, `PastimeName`, `PastimeId`, `PastimeMood`
- [Talking with it](#talking-with-it): `createConversation`, `Conversation`, `ConversationOptions`, `ConversationPhase`, `ListenIO`, `AnswerIO`, `AnswerResult`, `TalkTurn`
- [Configuration](#configuration): `AvatarConfig`, `AvatarLook`, `AvatarBehavior`, `AvatarEmotes`, `AvatarColors`, `COLOR_VARIABLES`, `PALETTES`, `PaletteName`, `PaletteId`, `paletteNamed`, `paletteNames`, `PERSONALITIES`, `PersonalityName`, `PersonalityId`, `personalityNamed`, `personalityNames`, `TRAILING`, `TrailingName`, `SUPERPOWER_WEAR`, `SuperpowerWear`, `DEFAULT_CONFIG`, `resolveConfig`, `DeepPartial`, `ConfigOverrides`, `LookOverrides`
- [Settings](#settings): `AvatarSettings`, `AvatarFineTuning`, `FineLook`, `FineBehavior`, `FineEmotes`, `DEFAULT_SETTINGS`, `SETTINGS_VERSION`, `FineSectionName`, `FINE_SECTIONS`, `FineGroup`, `FineControl`, `FINE_CONTROLS`, `sanitizeSettings`, `SettingsProps`, `settingsToProps`, `settingsToEngineOptions`, `effectiveConfig`, `isFineSet`, `fineValue`, `setFine`, `fineChanges`, `resetFine`, `withPersonality`, `withPalette`
- [Tools and props](#tools-and-props): `defineTools`, `ToolLook`, `ToolTableOptions`, `ToolTable`, `defineProps`, `PropDef`, `PropShape`, `PropPoint`, `PropHold`, `PropMotion`, `PropEmit`, `PropPaint`, `PropRegistry`, `BUILT_IN_PROPS`, `BuiltInProp`, `isBuiltInProp`, `MAX_PROP_SHAPES`, `DEFAULT_PROP_SIZE`, `checkProp`, `fitProp`, `PropFit`
- [Pastimes](#pastimes-1): `PastimeDef`, `PastimeStage`, `PastimeVersion`, `PoseMoment`, `StageKit`, `bell`, `PASTIME_MS`, `PASTIME_VERSIONS`, `PASTIME_LEANINGS`, `PASTIME_RESTS`, `PastimeRest`, `pastimeFeelings`
- [Superpowers](#superpowers): `SuperpowerDef`, `Costume`, `SuperKit`, `SUPERPOWERS`, `SUPERPOWER_NAMES`, `superpowerTitle`, `stageZoom`, `loadSuperpowers`, `registerSuperpowers`, `superpowersLoaded`, `SuperpowerLibrary`, `SUPERPOWER_LIBRARY`
- [Wardrobe](#wardrobe): `WEAR_SLOTS`, `WearSlot`, `WARDROBE`, `WearName`, `WearId`, `Wearing`, `NOTHING_WORN`, `WearInfo`, `wearInfo`, `slotOf`, `wearChoices`, `wornIn`, `Outfit`, `OUTFITS`, `OutfitName`, `OUTFIT_NAMES`, `OutfitId`, `outfitNames`, `outfitNamed`, `outfitOf`, `wearing`, `WEARABLE_PLACES`, `withOutfit`, `withWear`, `Settle`, `SETTLES`, `settleOf`, `settleFor`, `SIGNATURE_SLEEPS`, `SignatureSleep`, `SIGNATURE_SETTLES`, `signatureSleep`, `SLEEP_STYLES`, `SleepStyle`
- [Packs](#packs): `MaruPack`, `registerPack`, `registerWearables`, `registerPastimes`, `registerFeelings`, `registerOutfits`, `registerPalettes`, `registerPersonalities`, `registeredPacks`, `wearableNames`, `pastimeNames`, `feelingNames`, `WEARABLE_CHOICES`, `WearableDef`, `WearablePlace`, `OutfitDef`, `PaletteDef`, `PersonalityDef`, `FeelingDef`, `FeelingTraits`, `FeelingKit`, `LetterOptions`, `FeelingMoment`, `FeelingMarks`, `PackPastimeDef`, `PackPastimeVersion`, `PackStageKit`, `WearableId`, `PACK_NAME_PATTERN`, `MAX_PACK_NAME`, `isPackName`
- [Physics](#physics): `Toss`, `Flight`, `tossAt`, `springAt`, `arcAt`, `jitter`
- [Life and day](#life-and-day): `AvatarLife`, `NEUTRAL_LIFE`, `LifeMood`, `lifeMood`, `DayPart`, `dayPart`, `sanitizeLife`, `ageStoredLife`
- [World and ledges](#world-and-ledges): `World`, `Ledge`, `WorldMode`, `WorldOptions`, `WorldFrame`
- [Rendering your own (low level)](#rendering-your-own-low-level): `Animator`, `AnimatorOptions`, `AnimatorInputs`, `Frame`, `ElectronFrame`, `EyeFrame`, `RippleFrame`, `EmoteKind`, `EmoteFrame`, `Tone`, `SpriteFrame`, `ParticleSpec`, `WorldInput`, `FlairFrame`, `BODY_RADIUS`, `TOOL_RING`, `SUBAGENT_RING`, `MAX_TOOL_ELECTRONS`, `MAX_SUBAGENT_ELECTRONS`, `TRAIL_GHOSTS`, `MAX_EMOTES`, `MAX_BACKDROP`, `MAX_ARCS`, `MAX_WORN`, `MAX_CLOTHES`, `MAX_BEHIND`, `MAX_HELD`, `MAX_RIPPLES`, `MAX_SPRITE_SHAPES`, `SPRITES`, `registerSprites`, `SpriteKind`, `Shape`, `Paint`, `FxName`, `FX_NAMES`, `WEARABLES`, `WearableName`, `TOOL_PROPS`, `TOP_WEARABLES`, `FACE_WEARABLES`, `TrailFrame`, `MAX_TRAILS`

## React components and hooks

Imported from `maru-kit`. These need React and React DOM 18 or later.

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
  look?: LookOverrides;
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
  actionMenu?: boolean;
  actions?: readonly MaruAction[] | ((builtIn: readonly MaruAction[]) => readonly MaruAction[]);
  conversation?: Conversation;
  label?: string;
  announce?: boolean;
  speech?: boolean;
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
| `perch` | `AvatarPerch` | none | Stand on the host's UI and follow it. Without it the avatar renders in place. On the server, and on the first client render, it is drawn in place and moves to its own layer once mounted, so it is safe to server-render. |
| `attentionTarget` | `ElementLike` | none | The element that needs the user's answer. When blocked, the avatar looks between it and the user. |
| `palette` | `PaletteName` | none | A ready-made colour set. `colors` overrides individual entries. |
| `colors` | `Partial<AvatarColors>` | none | Any CSS colours. Unset ones fall back to the palette, then to the `--maru-*` custom properties. |
| `look` | `LookOverrides` | none | How it is drawn: shading, eye proportions, what it wears and which parts show. Any [`AvatarLook`](#avatarlook) setting, and any slot of `wear` (see [Wardrobe](#wardrobe)). |
| `personality` | `PersonalityName` | `'balanced'` | A named temperament to start `behavior` from. |
| `behavior` | `DeepPartial<AvatarBehavior>` | none | How it moves and what it reacts to. Overrides the personality. |
| `customProps` | `PropRegistry` | none | Props you drew, by name, for your own tools. Build it once with `defineProps`, outside the component. |
| `powered` | `boolean` | none | The powered-up form. When given, the avatar sends `power_up` and `power_down` for you. Leave it out to send those events yourself. |
| `calm` | `boolean` | `false` | Status only: the `calm` personality, no cursor tracking, no play. |
| `reducedMotion` | `boolean \| 'auto'` | `'auto'` | Still poses instead of animation. `'auto'` follows the operating system setting. |
| `trackCursor` | `boolean` | `true` | Follow the pointer with the eyes, and treat pointer movement as user activity. |
| `interactive` | `boolean` | `true` | Poke, pet, drag and flick. Off, with no `onSideChat`, `onOpenMenu` or `actions` to open, the root is an image (`role="img"`) and is not focusable. |
| `getCaretPoint` | `() => { x: number; y: number } \| null` | none | Viewport coordinates of the text caret, so the avatar can watch typing. |
| `onSideChat` | `() => void` | none | Called on double-click, or on Enter when focused. |
| `onOpenMenu` | `(position: { x: number; y: number }) => void` | none | Your own menu. With the action menu on it is the menu's last item, "More…"; with `actionMenu={false}`, it is called on right-click or on the context-menu key when focused. |
| `conversation` | `Conversation` | none | A conversation made with [`createConversation`](#createconversation). Given, the action menu offers "Talk" first (reading "Stop listening" or "Stop answer" while one is going on), and what is heard and answered shows in a bubble over the avatar. The exchange shows whether or not `speech` is on, and also when the host drives the talk events itself. A click on the bubble or Escape calls it off. |
| `actionMenu` | `boolean` | `true` | A right-click, the context-menu key or Shift+F10 opens a small text-only bubble just above its head: "Talk" (with `conversation`), "Open side chat" (with `onSideChat`), "Play a superpower" (while `interactive` is on, the avatar is not in calm mode and `behavior.superpowers` is on), your `actions`, and "More…" (with `onOpenMenu`). With only one item, a right-click does that one. It follows the avatar as the page scrolls or resizes, and closes once the avatar leaves the window. Colours: `--maru-menu-bg`, `-fg`, `-muted`, `-border`, `-hover`, `-focus`. |
| `actions` | `readonly MaruAction[] \| ((builtIn: readonly MaruAction[]) => readonly MaruAction[])` | none | Choices of your own for the menu, each `{ id, label, onSelect, disabled? }`. A list goes after the built-in ones and before "More…"; a function is given the built-in ones, with "More…" last when `onOpenMenu` is given, and returns the whole menu (at most twelve). |
| `label` | `string` | `'Maru'` | The name used in the accessible label. |
| `announce` | `boolean` | `true` | Announces important changes to screen readers, politely, through a visually hidden live region: the avatar needs an answer or approval, a turn fails or finishes, or it goes offline. Nothing else is announced, and the state on mount is not. |
| `speech` | `boolean` | `true` | Shows what the host tells the avatar to say (the `say` event) in a small text bubble just above its head, and, with `announce` on, reads it out to screen readers as it changes. Off, nothing is shown or read. The bubble hides while the action menu is open and while the avatar is out of view. Colours: `--maru-say-bg`, `--maru-say-fg`, `--maru-say-muted` (the quieter text of what is heard, and of placeholders), `--maru-say-border`, each falling back to the matching `--maru-menu-*` variable. |
| `styleNonce` | `string` | none | A nonce for the stylesheet the avatar injects. Needed only if the Content Security Policy does not allow inline styles. |
| `className` | `string` | none | Class name added to the root element. |
| `style` | `CSSProperties` | none | Inline style for the root element. |

### `MaruSprite`

```ts
function MaruSprite(props: MaruSpriteProps)
```

One drawing on its own, in the avatar's colours, as a small inline SVG. It is for a wardrobe picker, a settings preview or a legend of what the props mean. With `onBody` it draws the body beneath the drawing, so a wearable sits where it would on the avatar. With `slot` it draws the item as it is worn in that slot, on the body where the slot puts it.

### `MaruSpriteProps`

```ts
interface MaruSpriteProps {
  kind?: SpriteKind;
  prop?: PropDef;
  size?: number;
  onBody?: boolean;
  slot?: WearSlot;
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
| `slot` | `WearSlot` | none | Draw the item as it is worn in that slot: a body item cut to the body, a back item behind it, a head or face item where it sits. For a wardrobe picker. |
| `palette` | `PaletteName` | none | A colour set. |
| `colors` | `Partial<AvatarColors>` | none | Individual colours, applied over `palette`. |
| `styleNonce` | `string` | none | See `MaruProps.styleNonce`. |
| `className` | `string` | none | Class name added to the root element. |

### `useAvatarEngine`

```ts
function useAvatarEngine(options?: EngineOptions & { persistKey?: string }): AvatarEngine
```

Creates one engine for the lifetime of the component that calls it. `options` are passed to `createAvatarEngine`, except `persistKey`. With `persistKey`, the engine's inner life is read from `localStorage` under that key once the component has mounted, before the first paint (not while rendering, so a page rendered on a server hydrates cleanly), and saved every 15 seconds, on `pagehide` and on unmount, so the avatar keeps the same character after a restart. If the key changes after mount (a user who loads late), the life stored under the new key is taken up and carried on with; it is not overwritten. A `life` option of your own takes the place of the stored one. Storage errors are ignored, and the avatar starts fresh. The stored record carries a version field, `v`: a record with no `v` is read as before, and one with a different version is ignored, so the avatar starts fresh.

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
| `engine` | `AvatarEngine` | own engine | The engine the preview mirrors. Without it the panel keeps an engine of its own, so trying things never touches the real avatar. With a host's engine, the try-it buttons are disabled while a real turn, tool call, subagent or request is open; the panel never sends `reset` to that engine, and it closes anything it started when it unmounts. |
| `name` | `string` | `'Maru'` | The name shown in the header and labels. |
| `theme` | `'auto' \| 'light' \| 'dark'` | `'auto'` | `'auto'` follows the system's light or dark setting. |
| `styleNonce` | `string` | none | A nonce for the injected stylesheet, if the Content Security Policy needs one. |
| `className` | `string` | none | Class name added to the root element. |
| `style` | `CSSProperties` | none | Inline style for the root element. |

### `MaruAction`

```ts
interface MaruAction {
  id: string;
  label: string;
  onSelect: () => void;
  disabled?: boolean;
}
```

One item of the [`Maru`](#maru) action menu, as given in `actions`. `id` is unique within the menu; the built-in items are `talk` (with a `conversation`), `chat` (side chat), `superpower` and `more` ("More…"). `label` is shown and read aloud, so keep it short. `onSelect` is called after the menu closes. A `disabled` item is shown greyed and skipped by the keyboard.

## The engine

Imported from `maru-kit/core`. The engine turns a stream of harness events into one state at a time. Facts (what is running, what is pending) update at once. The state that is shown follows them: a more urgent state takes over immediately, and a calmer one waits out a minimum hold so the avatar does not flicker. See the README section [An engine that is hard to break](README.md#an-engine-that-is-hard-to-break) and the INTEGRATION section [Reference](INTEGRATION.md#reference) for the precedence rules.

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
  stir(at?: number): void;
  setOptions(options: Omit<EngineOptions, 'now' | 'wallClock' | 'life' | 'onInvalid' | 'onStuck'>): void;
  subscribe: (listener: () => void) => () => void;
}
```

The engine's public members are listed below, in source order. It keeps all its state private. `getSnapshot` and `subscribe` are arrow-function properties, so they can be passed to `useSyncExternalStore` without binding.

#### `constructor(options?)`

Creates an engine. Its clock is `options.now` if given, otherwise `performance.now()`, falling back to `Date.now()`. Its inner life starts from `options.life`. Timing options that are not finite numbers are ignored. See [`EngineOptions`](#engineoptions).

#### `now()`

Returns the engine's clock in milliseconds. Renderers should use this, so that their times line up with the engine's.

#### `send(event, at?)`

Tells the engine that something happened. `at` is the event's time on the engine's clock, in milliseconds; leave it out to use the current time. Time never runs backwards: an earlier `at` is taken as the last time seen. An event the engine cannot use is ignored and reported through `onInvalid`, and `send` never throws. An event sent from inside a listener is queued and handled, in order, once the current event is done. The times in this section, `at` for `send`, `tick`, `read`, `stir` and [`Animator.step`](#animator), are on the engine's own time line: the one [`now()`](#now) and `view.now` return. A time read from the engine and handed back means the same moment. A time more than a second ahead of the clock has not happened yet, and is taken as the clock's time. Listeners may send at most 1 000 events in all while one event from outside is handled; past that, they are dropped and counted in `explain().ignoredEvents`.

The engine rejects these, and reports each through `onInvalid`:

- a value that is not an object, or has no `type`, or has a `type` it does not know;
- `tool_start`, `tool_end`, `subagent_start` or `subagent_end` without an `id` (a non-empty string or a number);
- `express` with an `emotion` that is neither in `EMOTIONS` nor a feeling a pack registered (see [Packs](#packs));
- `superpower` with a `name` that is not text;
- `pastime` or `pastime_end` with a `name` that is neither in `PASTIMES` nor a pastime a pack registered, a `mood` not in `PASTIME_MOODS`, or a `feeling` that is neither a feeling (built in or from a pack) nor `'none'`; `pastime_end` also needs a `name`;
- `say` with no text once trimmed, or with an `emotion` that is not a feeling; `answer_end` with an `emotion` that is not a feeling;
- `heard` or `answer` without a `text`;
- a talk event (`listen_start` to `talk_end`) with an `id` that is not a non-empty string;
- `life` without a `set` object.

#### `stir(at?)`

Wakes it from a nap of its own accord. The animator calls this when a pastime is due while it sleeps from inactivity (see `behavior.pastimeWakeMs`); a host has no need to. Its `at` is on the engine's time line (see [`send`](#sendevent-at)). It is not activity: `lastActivityAt` stays where it was. It stays up until it has played the pastime it woke for (three minutes at most, if none is played), however short `sleepAfterMs` is, and from the end of that pastime it dozes off again on the usual timer. Ignored unless it is asleep from inactivity, and never overrides a `sleep` request.

#### `tick(at?)`

Advances everything that changes with time: reactions expire, held states release, finished tools leave, and it falls asleep. Call it regularly. The React component does so on every frame. It does nothing while an event is being handled. `at` is on the engine's time line (see [`send`](#sendevent-at)).

#### `read(at?)`

Returns the full [`AvatarView`](#avatarview) for one frame. It does not change the engine, so call `tick` first. `at` is on the engine's time line (see [`send`](#sendevent-at)).

#### `explain(at?)`

Returns an [`EngineDiagnosis`](#enginediagnosis): the shown state, the reason for it, how long the current turn has been open, and what is still running or waiting. Use it when the avatar looks stuck. A turn that never ends is the usual cause; [`stuckAfterMs`](#engineoptions) can close one on its own. A turn that never ends is the usual cause.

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

Changes the timing options: any [`EngineOptions`](#engineoptions) except `now`, `wallClock`, `life`, `onInvalid` and `onStuck`. Values that are not finite numbers are ignored. Each value is brought into its range: raised to its minimum (`sleepAfterMs` 1000, `energyHalfLifeMs` 50, `typingHalfLifeMs` 50, `drowsyMs` 1, `pokeWindowMs` 100, `maxTools` and `maxSubagents` 1, `pokesForDizzy` 2, and the rest, `listenTimeoutMs` and `answerTimeoutMs` among them, 0) and cut to its maximum (`maxTools` and `maxSubagents` 512, `energyPerEvent` 1, `verdictDedupeMs` 5000, `pokesForDizzy` 50). `pokesForDizzy` is rounded to a whole number, and `reactionMs` lengths are kept between 100 and 10 000 ms. It then re-evaluates the state. Its use with the settings panel is described in [SETTINGS.md](SETTINGS.md).

#### `subscribe`

```ts
subscribe: (listener: () => void) => () => void
```

Adds a listener, which is called when the snapshot changes, and when something outside it arrives that a renderer must see: a request to play a pastime or a superpower, or the same words said again. It returns a function that removes the listener. A listener that throws is reported with `console.error`, and the others still run.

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
  typingHalfLifeMs?: number;
  energyPerEvent?: number;
  verdictDedupeMs?: number;
  drowsyMs?: number;
  pokesForDizzy?: number;
  pokeWindowMs?: number;
  stuckAfterMs?: number;
  reactionMs?: Partial<Record<Exclude<ReactionType, 'express'>, number>>;
  listenTimeoutMs?: number;
  answerTimeoutMs?: number;
  life?: Partial<AvatarLife>;
  onInvalid?: (event: unknown, problem: string) => void;
  onStuck?: (diagnosis: EngineDiagnosis) => void;
}
```

| Option | Default | Description |
|---|---|---|
| `now` | `performance.now()`, else `Date.now()` | The clock, in milliseconds. Pass a fake clock in tests. |
| `wallClock` | `() => new Date()` | The time of day, for morning and night. |
| `sleepAfterMs` | `1800000` | Dozes off after this long with no user or agent activity, looking drowsy for the last minute. A pastime it woke itself for also keeps it up, from when it ends; one played while it was up anyway does not, or it would never sleep. When tired it sleeps sooner. Asleep, an agent event, typing, `wake` (the pointer over it) or a pastime coming due wakes it; a pointer moving elsewhere (`user_active`) does not. |
| `watchMs` | `1500` | Keeps looking at the composer this long after the last keystroke. |
| `minHoldMs` | `300` | A state must be shown at least this long before a calmer one replaces it. |
| `minToolMs` | `450` | A tool's electron stays at least this long, so short calls are still seen. |
| `failedToolMs` | `700` | A failed tool's electron lingers this long after it ends. |
| `energyHalfLifeMs` | `3000` | The half-life of the activity energy. |
| `maxTools` | `64` | The most tool calls tracked at once, 1 to 512. Beyond that, the oldest is dropped. |
| `maxSubagents` | `32` | The most subagents tracked at once, 1 to 512. Beyond that, the oldest is dropped. |
| `typingHalfLifeMs` | `500` | The half-life of how hard the user is typing. At least 50. |
| `energyPerEvent` | `0.6` | How much each sign of life from the agent adds to the activity energy, 0 to 1. |
| `verdictDedupeMs` | `800` | A `turn_done`, `turn_failed` or `turn_stopped` sent again this soon after a turn ended, with no turn open, is the same verdict sent twice and counts once. 0 counts every one. 0 to 5000. |
| `drowsyMs` | `60000` | How long it looks drowsy before it drops off: the last stretch of `sleepAfterMs`, and never more than 30% of it. |
| `pokesForDizzy` | `4` | This many pokes within `pokeWindowMs` make it dizzy. 2 to 50, rounded to a whole number. |
| `pokeWindowMs` | `2500` | The window `pokesForDizzy` is counted in. At least 100. |
| `stuckAfterMs` | `0` | How long the harness may stay silent with a turn still open before the engine gives up on it. 0 never gives up. Above 0, at least 1000. See below. |
| `reactionMs` | the built-in lengths | How long each reaction plays, in ms, 100 to 10 000, for every reaction except `express`, which takes its length from the event. The built-in lengths are `ack` 450, `poke` 550, `pet` 700, `tool_failed` 650, `wake` 700, `dizzy` 1800, `done` 1500, `celebrate` 3000 and `failed` 1900 (see [`ReactionType`](#reactiontype)). |
| `listenTimeoutMs` | `15000` | Stops listening by itself when the microphone has been open this long with nothing heard and no loudness reported (the conversation's heartbeat counts as a report, and comes every 2 seconds: with `createConversation`, keep this well above that). 0 never stops. A recogniser that died must not leave it listening for ever. See [Talking with it](#talking-with-it). |
| `answerTimeoutMs` | `30000` | Gives up on an answer that has not moved for this long, whether it is still being worked out or part-way through. A finished answer is not given up on: it goes once it has been read. 0 never gives up. With `createConversation`, keep it well above the 2 seconds of its heartbeat. The avatar then shows that something went wrong. |
| `onStuck` | none | Called with the [`EngineDiagnosis`](#enginediagnosis) of what it believed was still open when it gave up. See `stuckAfterMs`. |
| `life` | neutral | The inner life to start from: what `getLife()` returned last time. |
| `onInvalid` | none | Called with each event the engine could not use, and the reason. |

**Giving up on a stuck turn.** `stuckAfterMs` is the watchdog for a harness that never ends a turn. "Heard from the agent" means any event from the agent: `thinking_start` or `thinking_end`, `stream_start`, `stream_delta` or `stream_end`, `activity`, `tool_start`, `tool_progress` or `tool_end`, `subagent_start` or `subagent_end`, `needs_input`, `input_resolved`, `compact_start` or `compact_end`, and `online`. `message_sent`, which opens a turn, counts as well. When more than `stuckAfterMs` passes with nothing heard, and a turn, a tool call, a compaction or a subagent is still open, the engine gives up: it closes the turn, the tool calls and the subagents quietly, as `turn_stopped` would (no reaction plays), and calls `onStuck` with what it believed was open at that moment. It never gives up while it is waiting on the user or offline. Each time it gives up, `explain().gaveUp` goes up by one. To choose a value, use longer than the longest silence the harness can have while it is really working: a tool that runs for ten minutes without a `tool_progress` needs more than ten minutes.

### `EngineDiagnosis`

```ts
interface EngineDiagnosis {
  state: BaseState;
  why: string;
  turnOpenForMs: number | null;
  runningTools: string[];
  runningSubagents: string[];
  pendingRequests: string[];
  talk: { phase: TalkPhase; id: string; forMs: number } | null;
  lastEvent: string | null;
  ignoredEvents: number;
  gaveUp: number;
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
| `talk` | The exchange with the user that is going on, with its `phase` (`listening`, `thinking` or `speaking`), its `id` and how long that phase has lasted (`forMs`); `null` when there is none. A conversation that seems stuck shows here. |
| `lastEvent` | The type of the last event accepted, or `null`. |
| `ignoredEvents` | How many events have been ignored because they could not be used. |
| `gaveUp` | How many times it gave up on a turn that had gone quiet for `stuckAfterMs`. |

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

Imported from `maru-kit/core`. Events go in through [`send`](#sendevent-at), and state comes out through [`read`](#readat) and [`getSnapshot`](#getsnapshot).

### `AvatarEvent`

```ts
type AvatarEvent =
  | { type: 'user_typing' } | { type: 'user_active' } | { type: 'wake' } | { type: 'message_sent' }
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
  | { type: 'express'; emotion: EmotionId; ms?: number }
  | { type: 'pastime'; name?: PastimeId; version?: string; mood?: PastimeMood; feeling?: EmotionId | 'none' }
  | { type: 'superpower'; name?: string }
  | { type: 'pastime_end'; name: PastimeId; good?: boolean; greeting?: boolean }
  | { type: 'life'; set: Partial<AvatarLife> }
  | { type: 'say'; text: string; ms?: number; emotion?: EmotionId } | { type: 'hush' }
  | { type: 'listen_start'; id?: string } | { type: 'listen_level'; level: number; id?: string }
  | { type: 'heard'; text: string; id?: string } | { type: 'listen_end'; text?: string; id?: string }
  | { type: 'answer_start'; id?: string } | { type: 'answer'; text: string; id?: string }
  | { type: 'answer_end'; text?: string; emotion?: EmotionId; id?: string } | { type: 'talk_end'; id?: string; problem?: boolean }
  | { type: 'power_up' } | { type: 'power_down' } | { type: 'sleep' } | { type: 'reset' }
  | { type: 'poke'; dir?: number } | { type: 'pet' } | { type: 'flick' };
```

The union of every event the engine accepts, listed in the table below. Events that name a tool call or subagent need an `id`, and the same `id` must be used to end it. The talk events take an optional `id` that names their exchange; see [Talking with it](#talking-with-it).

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
| `input_resolved` | `id?: string` | Resolves that request. Without an `id`, resolves everything. An `id` it was never told about resolves a request that was made without one. |
| `compact_start` | none | Context compaction has begun. |
| `compact_end` | none | Context compaction has ended. |
| `offline` | none | The network is down, or the agent is rate limited. |
| `online` | none | The network is back. |
| `celebrate` | none | A real success worth marking, such as tests passing or a pull request merging. |
| `express` | `emotion: EmotionId`, `ms?: number` | Acts out a feeling now, whatever the agent is doing. The feeling is one of `EMOTIONS` or one a pack registered (see [`EmotionId`](#emotionid)). `ms` is clamped to 200 to 10000. Without it, the feeling's own length from [`EMOTION_MS`](#emotion_ms) is used, or the length the pack gave it. |
| `pastime` | `name?`, `version?`, `mood?`, `feeling?` | Plays a pastime now, waking it if it is asleep. It acts only while the avatar is idle. Any part left out is picked at random. |
| `superpower` | `name?: string` | Performs a superpower now: the one named, or one at random. Does nothing unless `behavior.superpowers` is on. |
| `pastime_end` | `name: PastimeId`, `good?: boolean`, `greeting?: boolean` | A pastime ran to its end. The component sends this itself. `greeting: true` marks the day's hello as done. |
| `life` | `set: Partial<AvatarLife>` | Sets the inner life directly, to restore a saved one or to try things out. Fields left out are kept. |
| `say` | `text: string`, `ms?: number`, `emotion?: EmotionId` | Says a few words over the avatar's head: plain text, made one line and cut past [`MAX_SPEECH_CHARS`](#max_speech_chars). It stays for `ms`, clamped to 800 to 60 000, or, left out, for as long as the text takes to read (2.5 to 10 seconds). With an `emotion` it acts that feeling out as it speaks; without one it perks up. The latest one replaces the one before. It is not a state, and it wakes a sleeping avatar. Text that is empty once trimmed, or an `emotion` that is not a feeling, makes the event invalid: it is ignored and reported through `onInvalid`. |
| `hush` | none | Takes away what it is saying, or a finished answer. An answer still arriving is left to its exchange. Clicking the bubble does the same. |
| `listen_start` | `id?: string` | The microphone is open: it turns to the user and listens. Begins a new exchange, ending any before it. See [Talking with it](#talking-with-it). |
| `listen_level` | `level: number`, `id?: string` | How loud the voice is right now, 0 to 1 (clamped). Sent as often as wanted while it listens; the level falls away quickly once they stop. It never begins an exchange: one that arrives with none going on is ignored. |
| `heard` | `text: string`, `id?: string` | What has been heard so far: the whole of it each time. Shown in a muted colour while listening; past [`MAX_SPEECH_CHARS`](#max_speech_chars) it is the newest words that are kept. Needs its text. |
| `listen_end` | `text?: string`, `id?: string` | The microphone is closed. `text` is what was heard in the end; an empty text ends the exchange, since nothing was said. Without a `text`, the exchange carries on to the answer. |
| `answer_start` | `id?: string` | An answer is being worked out: it thinks. It also begins an exchange that was never listened to, such as a typed question. An answer that is whole and still up to be read gives way to it: under a new `id`, or with no `id` at all, it is the next exchange beginning. |
| `answer` | `text: string`, `id?: string` | The answer so far: the whole of it each time, not only what is new. It starts the answer showing; one with nothing but blank space in it is still thinking. Needs its text. |
| `answer_end` | `text?: string`, `emotion?: EmotionId`, `id?: string` | The answer is complete; `text` is the whole of it, if it was not all sent already. An empty answer ends the exchange. The answer stays for as long as it takes to read (4 to 30 seconds). An `emotion` is acted out as it finishes; a name that is not a feeling is invalid. |
| `talk_end` | `id?: string`, `problem?: boolean` | The exchange is over without an answer: it was cancelled, or (`problem: true`) something went wrong, and the avatar shows that. With an `id`, only that exchange ends; one that is over already stays over. |
| `power_up` | none | Enters the powered-up form. |
| `power_down` | none | Leaves the powered-up form. |
| `sleep` | none | Puts the avatar to sleep now. Anything from a person wakes it. The agent working by itself does not: its states show over the sleep while they last, and then it goes back to sleep. |
| `reset` | none | Forgets the session and returns to idle. `offline` stays: it is about the network, and `online` clears it. |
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

### `EmotionId`

```ts
type EmotionId = Emotion | (string & {});
```

A feeling as a host names it: one of `EMOTIONS`, or one a pack registered with `registerFeelings` (see [Packs](#packs)). It is the type the engine's events and snapshots use, so a switch over the feelings it reports needs a default case.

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

### `EMOTION_LIFTS`

```ts
const EMOTION_LIFTS: Readonly<Partial<Record<Emotion, 'cheer' | 'sadden'>>>;
```

What acting each built-in feeling does to its inner life. `'cheer'` lifts its spirits: joy, laugh, love, proud and yes. `'sadden'` lowers them: sad, cry, angry and no. Every other feeling leaves them as they are. A pack's feeling says for itself, with `FeelingDef.lifts`.

### `MAX_SPEECH_CHARS`

```ts
const MAX_SPEECH_CHARS = 140;
```

The longest text a `say` event keeps, in characters. The text has its whitespace collapsed to single spaces and is trimmed first. Text that is cut ends with an ellipsis, and the result, ellipsis included, is no longer than this.

### `MAX_ANSWER_CHARS`

```ts
const MAX_ANSWER_CHARS = 600;
```

The longest answer the avatar keeps for its bubble, in characters, cut the same way as `MAX_SPEECH_CHARS`. An answer from a model may be longer; the host has the whole of it, from what its `answer` function resolved with and from `onTurn`.

### `TalkPhase`

```ts
type TalkPhase = 'listening' | 'thinking' | 'speaking';
```

Where an exchange with the user has got to, as the engine shows it: `snapshot.talk` and `explain().talk` report it. The conversation's own phases, which add `idle`, are [`ConversationPhase`](#talking-with-it).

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

### `PastimeId`

```ts
type PastimeId = PastimeName | (string & {});
```

A pastime as a host names it: one of `PASTIMES`, or one a pack registered with `registerPastimes` (see [Packs](#packs)). The engine's events, the settings object's `pastimesOff` and the configuration's pastime switches use this type.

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
  emotion: EmotionId | null;
  toolCount: number;
  subagentCount: number;
  needsReason: NeedsReason | null;
  powered: boolean;
  mood: LifeMood;
  speech: string | null;
  talk: TalkPhase | null;
  talkText: string | null;
  talkStreaming: boolean;
}
```

The discrete state. It changes identity only when something in it changes, so it is what [`getSnapshot`](#getsnapshot) returns and what React subscribes to.

| Field | Description |
|---|---|
| `state` | The shown [`BaseState`](#basestate). |
| `reaction` | The current [`ReactionType`](#reactiontype), or `null`. |
| `emotion` | The feeling being acted out while the reaction is `express`, or `null`. |
| `toolCount` | How many tool calls are running. |
| `subagentCount` | How many subagents are running. |
| `needsReason` | Why it is blocked on the user, or `null`. |
| `powered` | Whether it is in the powered-up form. It sits on top of whatever state it is in. |
| `mood` | The [`LifeMood`](#lifemood): how it is, in one word. |
| `speech` | What it is saying over its head (see the [`say`](#avatarevent) event), or `null`. |
| `talk` | Where an exchange with the user has got to ([`TalkPhase`](#talkphase)), or `null` when there is none. |
| `talkText` | The words of that exchange to show: what has been heard while it listens, the answer while it speaks. `null` when there is nothing yet. |
| `talkStreaming` | `true` while an answer is still arriving; `false` once it is whole, and when there is no answer. |

### `AvatarView`

```ts
interface AvatarView extends AvatarSnapshot {
  now: number;
  speechSince: number;
  speechUntil: number;
  talkSince: number;
  talkLevel: number;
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
| `speechSince`, `speechUntil` | When what it is saying began and when it goes; `0` when it is saying nothing. |
| `talkSince` | When the present part of the exchange began (the start of the current phase); `0` when there is none. |
| `talkLevel` | 0 to 1: how loud the voice is, falling away quickly once the levels stop coming. |
| `stateSince`, `reactionSince`, `reactionUntil` | When the shown state began, and when the reaction began and ends. |
| `tools`, `subagents` | The tool calls and subagents tracked, including recently finished ones. Frozen copies: a new list is handed out whenever anything in it changes, a call ending included, so it can be compared by identity. |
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

## Talking with it

Imported from `maru-kit/core`. The avatar neither hears nor thinks: the host supplies a `listen` function (speech to words) and an `answer` function (words to an answer), and `createConversation` drives the engine through the exchange in between. The README section [Talking with it](README.md#talking-with-it) explains the whole, with an example. The implementation is `src/core/talk.ts`; the browser's speech recognition and an endpoint that streams answers are written in `examples/talk.ts`.

### `createConversation`

```ts
function createConversation(engine: AvatarEngine, options: ConversationOptions): Conversation
```

Makes a conversation with the avatar, driven through `engine`. It never throws: a hook that throws or rejects ends the exchange and is reported through `onError`, and a callback that throws is logged and ignored. Nothing happens until `start`, `toggle` or `ask` is called.

Each exchange sends the engine these events, all with the same `id`: `listen_start`, then `listen_level` and `heard` while `listen` runs, `listen_end`, then `answer_start`, `answer` (the whole text so far, each time) and `answer_end`, with `express` sent after `answer_end` when the answer has an `emotion`. An exchange that ends without an answer sends `talk_end`, with `problem: true` when something went wrong. A new exchange ends the one before it.

### `ConversationOptions`

```ts
interface ConversationOptions {
  listen?: (io: ListenIO) => Promise<string>;
  answer: (question: string, io: AnswerIO) => Promise<AnswerResult>;
  remember?: number;
  maxListenMs?: number;
  maxAnswerMs?: number;
  onTurn?: (turn: TalkTurn) => void;
  onError?: (error: unknown, during: 'listening' | 'answering') => void;
  timers?: { set(run: () => void, ms: number): unknown; clear(handle: unknown): void };
}
```

| Option | Default | Description |
|---|---|---|
| `listen` | none | Speech to words. It opens the microphone, reports `heard` and `level` as it goes if it can, and resolves with what was said (an empty text when nothing was). Left out, there is no microphone and only `ask` works; `start` then reports an error through `onError`. |
| `answer` | required | Words to an answer. It sends the answer through `io.add` or `io.set` as it comes, resolves with the whole of it, or both. It may resolve with an [`AnswerResult`](#answerresult). |
| `remember` | `8` | How many past exchanges are kept and handed to `answer` as `io.history`. `0` keeps none. A whole number from 0 up. |
| `maxListenMs` | `30000` | The longest it listens to one utterance before it takes what it has. `0` has no limit. When the limit passes, `listen`'s `finish` signal is aborted. |
| `maxAnswerMs` | `60000` | The longest it waits for an answer to arrive, or to carry on after the last of it. `0` has no limit. |
| `onTurn` | none | Called with each finished exchange, as a [`TalkTurn`](#talkturn). |
| `onError` | none | Called with what was thrown or rejected, and whether it was `'listening'` or `'answering'`. The conversation is back to `idle` by then. Also called with the reason when a timeout ends an exchange. |
| `timers` | `setTimeout` and `clearTimeout` | The timers to use, in place of the global ones. For tests. |

The recogniser has a fixed 8 seconds, once the user has finished speaking, to hand over its words; after that the exchange fails. Its heartbeat, which keeps the engine from giving up on a recogniser that is only quiet, is sent every 2 seconds.

### `Conversation`

```ts
interface Conversation {
  readonly phase: ConversationPhase;
  readonly history: readonly TalkTurn[];
  start(): void;
  stop(): void;
  cancel(): void;
  toggle(): void;
  ask(question: string): Promise<void>;
  forget(): void;
  subscribe(listener: () => void): () => void;
  dispose(): void;
}
```

| Member | Description |
|---|---|
| `phase` | Where the conversation is: [`ConversationPhase`](#conversationphase). |
| `history` | The exchanges so far, oldest first, as many as `remember` keeps. |
| `start()` | Starts listening. Anything going on (an answer still arriving, an earlier utterance) is called off first. |
| `stop()` | The user has finished speaking: aborts `listen`'s `finish` signal, so the words heard are answered. Does nothing unless it is listening. |
| `cancel()` | Calls the exchange off: `listen`'s or `answer`'s `signal` is aborted, and nothing more of it is shown. |
| `toggle()` | One button for all of it: starts when idle, stops when listening, and calls off an answer that is on its way. |
| `ask(question)` | Answers a question that was typed rather than spoken, with no microphone. Resolves when the answer is complete or called off. Blank text resolves at once. |
| `forget()` | Forgets the exchanges so far. |
| `subscribe(listener)` | Calls `listener` when `phase` or `history` changes. Returns the function that stops it. |
| `dispose()` | Calls off anything going on, and stops for good: later calls do nothing. |

### `ListenIO`

```ts
interface ListenIO {
  signal: AbortSignal;
  finish: AbortSignal;
  heard(text: string): void;
  level(level: number): void;
}
```

What `listen` is given.

| Member | Description |
|---|---|
| `signal` | Aborted when the exchange is called off (`cancel()`, a new `start()`, `dispose()`). Stop at once and let go of the microphone. Whatever `listen` resolves with afterwards is ignored. |
| `finish` | Aborted when the user has finished speaking (`stop()`, or `maxListenMs` has passed). Stop recording and resolve with what was heard. |
| `heard(text)` | The words recognised so far, the whole of them each time. Optional: it shows them as they come. |
| `level(level)` | How loud the voice is, 0 to 1 (clamped; other values count as 0). Optional. |

### `AnswerIO`

```ts
interface AnswerIO {
  signal: AbortSignal;
  add(delta: string): void;
  set(text: string): void;
  history: readonly TalkTurn[];
}
```

What `answer` is given.

| Member | Description |
|---|---|
| `signal` | Aborted when the exchange is called off: stop generating. Whatever arrives afterwards is ignored. |
| `add(delta)` | More of the answer, as it is generated, added to what there is. |
| `set(text)` | The whole answer so far, in place of what there is. For a model that sends its text whole each time. |
| `history` | The exchanges before this one, oldest first, as many as `remember` keeps. |

### `AnswerResult`

```ts
type AnswerResult = string | void | { text?: string; emotion?: EmotionId };
```

What `answer` may resolve with: the whole answer; nothing, when all of it was sent through `add` or `set`; or the answer with a feeling to act out as it finishes. An empty answer ends the exchange quietly. The feeling goes out as a separate `express` event, so a feeling the engine does not know costs the feeling and keeps the answer.

### `TalkTurn`

```ts
interface TalkTurn {
  question: string;
  answer: string;
}
```

One finished exchange, as `onTurn` is given it and as `history` keeps it. `question` is what was heard or typed, after its whitespace is made single spaces; `answer` is the whole answer, trimmed.

### `ConversationPhase`

```ts
type ConversationPhase = 'idle' | 'listening' | 'thinking' | 'speaking';
```

Where the conversation is: waiting, hearing the user out, working on the answer, or giving it. The engine's view of the same exchange is [`TalkPhase`](#talkphase), which has no `idle`.

## Configuration

Imported from `maru-kit/core`. The configuration holds everything about the avatar that can change without touching code: colours, how it is drawn, and how it behaves. Every field is optional when you override it. The defaults are the designed character. The README's [look](README.md#look) and [behavior](README.md#behavior) tables describe the dials in more depth.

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
  wear: Wearing;
  outfit: OutfitName | 'none';
  wearable: WearableId;
  trailing: TrailingName;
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
| `wear` | `Wearing` | every slot `'none'` | What it wears, slot by slot: `head`, `face`, `body` and `back`, one thing or `'none'` in each. Each takes a name from `WARDROBE` for its slot, or one a pack registered there; a name that does not belong in its slot is worn as nothing. Set only the slots you mean to change, for example `{ body: 'robe', back: 'staff' }`. See [Wardrobe](#wardrobe). |
| `outfit` | `OutfitName \| 'none'` | `'none'` | A ready-made outfit from [`OUTFITS`](#outfits): `wizard`, `chef`, `astronaut`, `ninja`, `detective`, `pirate`, `samurai`, `scientist`, `pyjamas`, `knight`, `viking`, `royal`, `angel`, `superhero`, `cowboy`, `builder`, `farmer`, `sailor`, `artist`, `bee`, `cat`, `dj`, `winter`, `graduate`, `magician` or `fairy`. It dresses every slot and sets `trailing` in one go, and `wear` and `trailing` given beside it change single pieces of it. An unknown name is worn as `'none'`. |
| `wearable` | `WearableId` | `'none'` | The older single choice: one of `WEARABLES`, or one a pack registered. It fills its own slot when `wear` leaves that slot empty. Its eyes always stay readable. A pack's wearable that is not loaded is worn as nothing. |
| `trailing` | `TrailingName` | `'none'` | Something that trails behind it and swings as it moves: `'none'`, `'scarf'`, `'cape'` or `'ribbon'` (see [`TRAILING`](#trailing)). It hangs from the body on a short chain, so each hop, lean and landing shows in it a moment later. Its drawing is in `Frame.trails`. |
| `propScale` | `number` | `1` | Size of held props. 1 is the designed size. |
| `activityProps` | `boolean` | `true` | Holds a prop for what the agent is doing: book, magnifier, pencil, wrench or globe. |
| `kindProps` | `Partial<Record<ToolKind, string>>` | `{}` | Which prop goes with each kind of tool, where you want something other than the usual. For example `{ other: 'gear' }`. |
| `momentProps` | `boolean` | `true` | Props for moments: a party hat on celebrate, a nightcap asleep, a bandage after a failure. |
| `hands` | `boolean` | `true` | Little hands that appear to hold, wave and clap. |
| `feet` | `boolean` | `true` | Little feet that appear when it walks or jumps. |
| `mouth` | `boolean` | `true` | A mouth that appears to yawn, gasp, shout and grin. |

### `LookOverrides`

```ts
type LookOverrides = Partial<Omit<AvatarLook, 'wear'>> & { wear?: Partial<Wearing> };
```

Changes to the look: any of its settings, and any of the slots of `wear`, so `look={{ wear: { body: 'robe' } }}` changes only the body. It is the type of the `look` prop of [`Maru`](#maru). `outfit` and `trailing` given here apply as they do in `resolveConfig`: an outfit is where the slots start from, and a slot or `trailing` given beside it wins.

### `AvatarBehavior`

```ts
interface AvatarBehavior {
  motion: number;
  bounce: number;
  jelly: number;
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
  superpowerWear: SuperpowerWear;
  sleepStyle: SleepStyle;
}
```

How the avatar moves and what it reacts to.

| Field | Type | Default | Description |
|---|---|---|---|
| `motion` | `number` | `1` | The size of every movement. 0 is nearly still, 1 is designed, up to about 1.5. |
| `bounce` | `number` | `1` | Springiness. 0 settles without overshoot, 1 is designed, 1.5 is rubbery. |
| `jelly` | `number` | `1` | How soft the body is (the settings panel's "Softness"). 0 is a rigid ball, 1 is designed, 1.5 is a water balloon; the engine accepts 0 to 4. It squashes when it lands, ripples from a poke on the side it was poked, stretches when dragged or thrown, and a sharp stop squashes it along its way. Reduced motion holds it still. The personalities set it: `calm` 0.35, `playful` 1.3, `balanced` 1. |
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
| `superpowerWear` | `'costume' \| 'bare' \| 'own'` | `'costume'` | What it wears while a superpower plays. `costume`: everything it wears (every slot and the trailing cloth) fades out in a puff as the move starts, the move's `costume` fades in if it has one, and its own clothes come back when the move ends. `bare`: its clothes come off and no costume goes on. `own`: it keeps its own clothes on. The values are `SUPERPOWER_WEAR`; one that is none of these falls back to the default. |
| `sleepStyle` | [`SleepStyle`](#sleepstyle) | `'signature'` | How it sleeps in what it wears. `plain`: a nightcap takes the place of a hat on top and nothing else changes. `settled`: every piece settles in its own way and the nightcap is for a bare head. `signature`: as `settled`, and the outfits in `SIGNATURE_SLEEPS` sleep in a way of their own. A value that is none of these falls back to the default. |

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
  rose: { body: '#e5487a', blush: '#ffd1dc', love: '#ffe0ea', error: '#8f1d1d', wear: '#3443a8' },
  graphite: { body: '#3b4150', blush: '#ff8fb1' },
  sun: {
    body: '#f7b500', eye: '#2b1b04', attention: '#ff6a3d', eyeOnAttention: '#2b1b04',
    blush: '#ff8a5c', spark: '#ffffff',
  },
} as const satisfies Record<string, Partial<AvatarColors>>;
```

The ready-made colour sets. Pass one by name as the `palette` prop or setting. Each is a partial set of colours, and a colour given by `colors` overrides the palette's entry. `rose` sets its clothing colour (`wear`) to indigo, so the clothes do not run into its rose body.

### `PaletteName`

```ts
type PaletteName = keyof typeof PALETTES;
```

One of `'classic'`, `'violet'`, `'mint'`, `'rose'`, `'graphite'` or `'sun'`.

### `PaletteId`

```ts
type PaletteId = PaletteName | (string & {});
```

A palette as a host names it: one of `PALETTES`, or one a pack registered with [`registerPalettes`](#registerpalettes). The `palette` prop, the settings and `withPalette` take one.

### `paletteNamed`

```ts
function paletteNamed(name: unknown): Partial<AvatarColors> | null
```

The colours of the palette by that name, built in or from a pack, or `null` for any other name.

### `paletteNames`

```ts
function paletteNames(): readonly PaletteId[]
```

Every palette: the built-in ones in `PALETTES` order, then those packs added, in the order they were registered. The same array until one is added, so a UI can compare it cheaply.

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

### `TRAILING`

```ts
const TRAILING = ['none', 'scarf', 'cape', 'ribbon'] as const;
```

The things `look.trailing` may be. `none` is the default and draws nothing.

### `SUPERPOWER_WEAR`

```ts
const SUPERPOWER_WEAR = ['costume', 'bare', 'own'] as const;
type SuperpowerWear = (typeof SUPERPOWER_WEAR)[number];
```

The values of `behavior.superpowerWear`: the move's costume, nothing, or its own clothes.

### `TrailingName`

```ts
type TrailingName = (typeof TRAILING)[number];
```

One of the names in [`TRAILING`](#trailing).

### `DEFAULT_CONFIG`

```ts
const DEFAULT_CONFIG: AvatarConfig;
```

The designed character: every field of `look` and `behavior` at its default, and no custom props. The values are the defaults in the tables above. [`resolveConfig`](#resolveconfig) starts from it.

### `PersonalityId`

```ts
type PersonalityId = PersonalityName | (string & {});
```

A temperament as a host names it: one of `PERSONALITIES`, or one a pack registered with [`registerPersonalities`](#registerpersonalities). An unknown name falls back to `balanced`.

### `personalityNamed`

```ts
function personalityNamed(name: unknown): ConfigOverrides | null
```

The temperament by that name, built in or from a pack, or `null` for any other name.

### `personalityNames`

```ts
function personalityNames(): readonly PersonalityId[]
```

Every temperament: the built-in ones in `PERSONALITIES` order, then those packs added. The same array until one is added.

### `resolveConfig`

```ts
function resolveConfig(personality?: PersonalityName, overrides?: ConfigOverrides): AvatarConfig
```

Builds a full configuration: [`DEFAULT_CONFIG`](#default_config), then the named personality (default `'balanced'`), then `overrides`. Within `behavior`, the `emotes` and `pastimeKinds` maps are merged field by field. Overrides left as `undefined` are ignored. An unknown `personality` falls back to `'balanced'`, and an `overrides` value of `null` counts as none.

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

Imported from `maru-kit/core`. These are the choices a person makes about their avatar, held in one plain object, together with the table of controls that a settings screen is built from. Nothing here needs React. The settings panel itself is described in [SETTINGS.md](SETTINGS.md), and the object's shape is in its [section 2](SETTINGS.md#2-the-settings-object).

### `AvatarSettings`

```ts
interface AvatarSettings {
  version: number;
  enabled: boolean;
  size: number;
  calm: boolean;
  palette: PaletteName;
  personality: PersonalityName;
  eyeStyle: AvatarLook['eyeStyle'];
  shading: AvatarLook['shading'];
  wear: Wearing;
  trailing: TrailingName;
  loudness: number;
  motion: number;
  wander: boolean;
  pastimes: boolean;
  pastimeEveryMin: number;
  stories: boolean;
  life: boolean;
  dayNight: boolean;
  pastimesOff: PastimeId[];
  lettering: boolean;
  marks: boolean;
  powerUp: boolean;
  superpowers: boolean;
  reducedMotion: 'auto' | 'on' | 'off';
  followPointer: boolean;
  touchable: boolean;
  announce: boolean;
  speech: boolean;
  sleepAfterMin: number;
  fine: AvatarFineTuning;
  align: number;
}
```

The whole settings object. [`sanitizeSettings`](#sanitizesettings) makes a stored value whole and in range. Numbers are clamped to their range. A missing or non-numeric value, and an unknown choice, falls back to the default.

| Field | Default | Range or choices | Description |
|---|---|---|---|
| `version` | `2` | the current shape | The shape the object is stored in. `sanitizeSettings` writes it, so hosts need not set it. See [`SETTINGS_VERSION`](#settings_version). |
| `enabled` | `true` | | Shows the avatar at all. |
| `size` | `44` | 28 to 96, rounded | Body size in CSS pixels. |
| `calm` | `false` | | Status only: no play, no pastimes, quiet. |
| `palette` | `'classic'` | a [`PaletteName`](#palettename) | The colour set. |
| `personality` | `'balanced'` | a [`PersonalityName`](#personalityname) | The temperament. |
| `eyeStyle` | `'anime'` | `'anime'`, `'glow'` | The eye style. |
| `shading` | `'cel'` | `'cel'`, `'flat'`, `'soft'` | How the body is shaded. |
| `wear` | every slot `'none'` | a [`Wearing`](#wearing): in each slot a name from `WARDROBE` for that slot, or a pack's | What it wears, slot by slot. A pack's name is kept while that pack is not loaded, and is worn as nothing until it is. A built-in name that is not in its slot's list is read as `'none'`. Replaces the version 1 `wearable` setting (see [`sanitizeSettings`](#sanitizesettings)). |
| `trailing` | `'none'` | `'none'`, `'scarf'`, `'cape'`, `'ribbon'` | What trails behind it (`look.trailing`). Shown as "Trailing" in the settings panel's Character group. Applies in calm mode too. |
| `loudness` | `1` | 0.4 to 1.5 | How loud "needs you" is. 0.4 is quiet, 1 is loud, 1.5 is theatrical. |
| `motion` | `1` | 0.4 to 1.4 | How much it moves: subtle to lively. |
| `wander` | `true` | | Strolls along the composer when idle. |
| `pastimes` | `true` | | Does things for itself now and then. |
| `pastimeEveryMin` | `15` | 5 to 60, rounded | Minutes between pastimes. |
| `stories` | `true` | | Pastimes have outcomes, moods and feelings. Off, each plays the same way. |
| `life` | `true` | | Its mood follows how the session has been going. |
| `dayNight` | `true` | | It follows the time of day. |
| `pastimesOff` | `[]` | names from [`PASTIMES`](#pastimes), or a pack's pastime | Pastimes switched off one by one. Built-in names that are unknown are dropped; a pack's name is kept while its pack is not loaded. |
| `lettering` | `true` | | Lettered sound effects. |
| `marks` | `true` | | Manga marks: sweat drops, anger veins, the big `!` and `?`. |
| `powerUp` | `true` | | The powered-up form for a max-effort mode. |
| `superpowers` | `false` | | Special moves on demand, with a right-click or Alt+click on the avatar. |
| `reducedMotion` | `'auto'` | `'auto'`, `'on'`, `'off'` | Still poses instead of animation: follow the system, always, or never. |
| `followPointer` | `true` | | Its eyes follow the pointer. |
| `touchable` | `true` | | It can be poked, petted, dragged and flicked. |
| `announce` | `true` | | Important changes are read out politely to screen readers: it needs an answer or approval, a turn fails or finishes, or it goes offline. Also in calm mode, since it is accessibility rather than play. |
| `speech` | `true` | | Shows what the host tells the avatar to say (the `say` event) in a bubble over its head. Also in calm mode, since a message from the host is information rather than play. |
| `sleepAfterMin` | `30` | 1 to 120, rounded | Minutes of nothing before it falls asleep. It is passed to the engine by [`settingsToEngineOptions`](#settingstoengineoptions). |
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
type FineLook = Omit<AvatarLook, 'eyeStyle' | 'shading' | 'wear' | 'outfit' | 'wearable' | 'trailing' | 'kindProps'>;
```

The parts of [`AvatarLook`](#avatarlook) that fine tuning can change. `eyeStyle`, `shading`, `wear` and `trailing` are set at the top level of the settings object. `outfit` is not a settings field: an outfit is applied to them with [`withOutfit`](#withoutfit).

### `FineBehavior`

```ts
type FineBehavior = Pick<AvatarBehavior,
  'bounce' | 'jelly' | 'snap' | 'fidgets' | 'boredom' | 'blinkRate' | 'hover' | 'saccades' | 'roam'
  | 'boredAfterMs' | 'pastimeWakeMs' | 'superpowerStage' | 'superpowerWear' | 'sleepStyle' | 'needsFirstWaveMs' | 'needsRepeatFromMs' | 'needsRepeatEveryMs'>;
```

The parts of [`AvatarBehavior`](#avatarbehavior) that fine tuning can change. The rest are set by the top-level settings, such as `motion`, `attention` and the pastime switches. `jelly` is the "Softness" control, 0 to 1.5 in steps of 0.05, with 1 as the default. `trailing` is not a fine control: it is the top-level `trailing` setting.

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

### `SETTINGS_VERSION`

```ts
const SETTINGS_VERSION: 2;
```

The shape the settings are written in: `sanitizeSettings` sets `version` to it on every object it returns. It goes up when a stored object would otherwise be read wrongly; an object saved by an older build is brought up to it first (see [`sanitizeSettings`](#sanitizesettings)). Version 2 replaced the single `wearable` with `wear`, one thing in each slot.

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

Makes stored settings whole. Anything missing, non-numeric or unknown falls back to its default. Numbers are clamped to their range. Unknown keys are dropped, and `pastimesOff` keeps only the known pastime names. `sleepAfterMin` is rounded to a whole number of minutes. Pass whatever was read from storage; it never throws on bad input.

It also migrates. A stored object with no `version`, or with a `version` that is not a finite number, is read as version 0, the shape from before versions existed, and is brought up to the current one first. A `version` newer than this build is kept as far as its known keys go, and the rest fall back to defaults. The result always carries `version: SETTINGS_VERSION`, so store it as it comes back.

A version 1 object had one `wearable`, on the head or the face. When it has no `wear`, that `wearable` moves into `wear` in the slot it belongs to: a built-in name goes to its own slot, and a pack's name goes to the slot its wearable asks for, or to `head` while that pack is not loaded. Anything else in `wearable` is dropped. Each slot of `wear` then keeps only a name from its own list, or a pack's name.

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
  announce: boolean;
  speech: boolean;
}
```

The props of the avatar component, as [`settingsToProps`](#settingstoprops) returns them. They can be spread onto `<Maru>`. The fields map onto `MaruProps` as follows: `trackCursor` is `followPointer`, `interactive` is `touchable`, `announce` and `speech` keep their names, and `reducedMotion` is `'auto'`, `true` or `false` from the `reducedMotion` setting.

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

Imported from `maru-kit/core`. The host declares each of its tools once, with [`defineTools`](#definetools), and draws its own props with [`defineProps`](#defineprops). Nothing is guessed from a tool's name. The README sections [Props for your own tools](README.md#props-for-your-own-tools) and [Events](README.md#events) explain the flow.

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
| `onUnknown` | none | Called the first time each undeclared tool is seen, for the first 200 such names. Wire it to your logging, since it is how a new tool gets noticed and declared. A reporter that throws is ignored. |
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

Declares your props. It returns them unchanged, typed. Any problem found by [`checkProp`](#checkprop) is written to the console once, as `[maru] prop "name": ...`, so a typo in path data shows at start-up rather than as a missing drawing later. Build the registry outside the component, so it is not rebuilt on each render.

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

Returns what is wrong with a prop, in plain words. An empty list means nothing is wrong. It checks that:

- each drawing has shapes, and no more than `MAX_PROP_SHAPES` (any beyond that are not drawn);
- each shape's `d` is valid path data starting with `M`, and each shape has a `fill` or a `stroke` (a stroke needs a positive `width`), so it is not invisible;
- each shape's `width` is finite and its `opacity` is between 0 and 1;
- `frameMs`, `size` and `scale` are positive, and a `viewBox` has a positive width and height and a finite origin;
- `hold`, `motion` and `emits` are known names, and an `emits` position and `everyMs` are finite;
- `grip` has one or two points, with finite coordinates, and `offset` has finite coordinates.

### `fitProp`

```ts
function fitProp(def: PropDef): PropFit
```

Works out how a prop's drawing maps onto the avatar: its scale and the point that becomes its origin. Without a `viewBox`, the drawing is in body units and the bounds are taken as plus or minus 15. A `size` or `scale` that is not positive falls back to its default, so the result is always finite.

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

Imported from `maru-kit/core`. A pastime is a short story the avatar plays for itself, such as a coffee or a game, with more than one way of turning out. Each one is written against the kit in `src/core/pastime-kit.ts`. The README section [Pastimes](README.md#pastimes) explains how they are chosen. The names are listed under [`PASTIMES`](#pastimes) in the events section.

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
  rests?: { fatigue?: number; stress?: number };
  restsBadly?: { fatigue?: number; stress?: number };
  dozes?: boolean;
  title?: string;
}
```

A pastime: how long it takes, how it can turn out, and the two functions that draw it. Both functions are called every frame. The built-in pastimes and a pack's take this one shape; every built-in pastime, registered again with [`registerPastimes`](#registerpastimes), plays exactly as it does built in.

| Field | Description |
|---|---|
| `ms` | How long it takes, in an easy mood. A pack's must be from 500 to 60 000 milliseconds. |
| `versions` | The ways it can turn out, as [`PastimeVersion`](#pastimeversion) entries. The first is the one where things go well. At least one. Their feelings must be feelings the engine knows, built in or from a pack. |
| `leans` | What it suits: 1 is neutral, more makes it likelier at that time of day or in that state, and 0 rules it out. Keys are a [`DayPart`](#daypart) or one of the moods `happy`, `glum`, `stressed` or `tired`. |
| `greets` | The times of day when it may be how the avatar says hello. |
| `costume` | What it wears for this move in place of its own clothes: a pick from the wardrobe for any of `head`, `face`, `body` and `back`, and a `trailing` cloth. Left out, the move is played bare. Name only a slot the move does not draw on itself. Worn when `behavior.superpowerWear` is `costume`. A name that is not worn in its slot is left off. |
| `pose(p, at)` | Shapes the face and body for this moment. `p` is the face targets. |
| `stage(kit)` | Places props and hands, fires one-shot effects, and says what the mouth does. Receives a [`StageKit`](#stagekit) and returns a [`PastimeStage`](#pastimestage) or `null`. |
| `rests` | What finishing it well does for its inner life: how far it eases fatigue and stress toward nothing, 0 to 1 each. A negative amount pushes that one up instead, as a workout tires it. (The built-in pastimes keep theirs in [`PASTIME_RESTS`](#pastime_rests), where the engine reads them.) |
| `restsBadly` | What it does for its inner life when it does not go well (any version but the first), in the same terms as `rests`: a meditation that keeps being interrupted still calms it a little, and a workout tires it either way. Left out, nothing. |
| `dozes` | It dozes off: while it plays, a hat and glasses slip whenever its eyes are shut, as in the built-in `doze` (with `behavior.sleepStyle` not `plain`). |
| `title` | What a settings panel calls it. Left out, a name is made from the id. |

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
  feelings: readonly EmotionId[];
  weight?: number;
}
```

One way a pastime can turn out. `feelings` are built-in feelings or a pack's.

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

Where a pastime is at this moment, passed to its `pose`. It is the same object every frame, filled in again: read from it during the call, and do not keep it.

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
  put(kind: SpriteKind | (string & {}), x: number, y: number, rot: number, scale?: number, opacity?: number, sx?: number): void;
  draw(sprite: SpriteFrame): void;
  hand(x: number, y: number, wx?: number, wy?: number): void;
  once(name: string, when: number): boolean;
  every(ms: number, id?: string): boolean;
  flip(): number;
  spawn(particle: Partial<ParticleSpec> & Pick<ParticleSpec, 'kind' | 'life'>): void;
  letter(text: string, x: number, y: number, rot: number): void;
  sweat(): void;
  tear(): void;
  ripple(at: number, from: number, to: number, strength: number, life: number): void;
  emit(particle: ParticleSpec): void;
  random(): number;
}
```

Everything a pastime's `stage` function receives each frame. Positions are in body units, relative to the body's centre, where +x is right and +y is down. It is the same object every frame, filled in again: read from it during the call, and do not keep it or its functions for later.

| Member | Description |
|---|---|
| `q`, `e`, `v`, `mood` | As in [`PoseMoment`](#posemoment). |
| `out` | 0 to 1.15: presence, with a little overshoot as things come out. |
| `now` | The engine's time, in milliseconds. |
| `live` | `false` once the pastime has been told to stop and is putting things away. Then fire nothing new. |
| `size` | The size props are drawn at: the prop scale times presence. |
| `body` | The `BodyState` of the body: `x`, `y`, `rot`, `spin` (the part of `rot` that is a full turn in the air, as in a celebration), `vx`, `eyeShiftX`, `eyeShiftY` and `eyes`, where each eye is centred. |
| `config` | The [`AvatarConfig`](#avatarconfig) in effect. |
| `emotes` | Which [`AvatarEmotes`](#avataremotes) are switched on. Check before spawning a symbol of that kind. |
| `put(kind, x, y, rot, scale?, opacity?, sx?)` | Draws a prop: a built-in drawing, or one a pack registered. It comes out from behind the body and goes back the same way. |
| `draw(sprite)` | Draws a prop exactly as given, a [`SpriteFrame`](#spriteframe): where it is in the avatar's own coordinates (add `body.x` and `body.y` to place it on the body), at its own size and opacity, not brought out and put away as `put` does. For what stays out in the world: a puddle, a kite on its string, a beam of light. |
| `hand(x, y, wx?, wy?)` | Puts a hand somewhere, usually on what it is holding. `wx` and `wy` wiggle it. |
| `once(name, when)` | `true` exactly once: the first frame `q` has passed `when`. For one-shot effects. |
| `every(ms, id?)` | `true` at most once every `ms`. Each call keeps its own timer, so several can run at once. Name the timer with `id` when the interval changes over time or the call is made only on some frames; unnamed, a call is known by its interval and its order among calls with that interval. |
| `flip()` | Alternates between -1 and 1 each time `every` fires. |
| `spawn(particle)` | Lets a particle go. It drifts and fades by itself. `x` and `y` are relative to the body. |
| `letter(text, x, y, rot)` | A lettered sound effect. Does nothing when lettering is off. |
| `sweat()` | A sweat drop by the temple. |
| `tear()` | A tear from one eye. |
| `ripple(at, from, to, strength, life)` | A ripple through the soft body, from one side (`from`, -1 to 1) to the other (`to`), `strength` 0 to 1, over `life` milliseconds, starting at `at`. |
| `emit(particle)` | Lets a particle go exactly as given, a whole [`ParticleSpec`](#particlespec): in the avatar's own coordinates, born when it says. `spawn` places one on the body instead. |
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

### `PASTIME_RESTS`

```ts
const PASTIME_RESTS: Readonly<Partial<Record<PastimeName, { rests?: PastimeRest; restsBadly?: PastimeRest }>>>;
```

What the built-in pastimes do for its inner life, besides lifting its spirits a little when one goes well and fraying it a little when one does not. `rests` applies when it went well (the first version), `restsBadly` when it did not, in the same terms as a pastime's [`PastimeDef`](#pastimedef). Coffee and food ease fatigue when they go well; meditation and the squeeze toy ease stress, less when interrupted; a stretch, brushing its teeth, a doze, music, a dance and stargazing help either way; a workout eases stress and tires it. A pastime not listed does nothing more.

### `PastimeRest`

```ts
interface PastimeRest {
  fatigue?: number;
  stress?: number;
}
```

How far a pastime eases fatigue and stress toward nothing, 0 to 1 each. A negative amount pushes that one up instead.

### `pastimeFeelings`

```ts
function pastimeFeelings(name: PastimeName, version?: string): readonly Emotion[]
```

The feelings one version of a pastime may end on. An unknown or missing version gives the first version's feelings.

## Superpowers

Imported from `maru-kit/core`. A superpower is a short, spectacular move, about six to eight seconds long, that the avatar performs when asked. It is switched on by `behavior.superpowers` and started by a `superpower` event, or by a right-click or Alt+click on the avatar. Each one is written as a [`SuperpowerDef`](#superpowerdef) in a pack file under `src/core/superpowers/`. The packs are merged into [`SUPERPOWERS`](#superpowers-1) by name. The moves are not part of the base library: they are fetched the first time an avatar with `behavior.superpowers` on is drawn (see [`loadSuperpowers`](#loadsuperpowers)). Until they are loaded, `SUPERPOWERS` and `SUPERPOWER_NAMES` are empty, and a request waits for them, for up to 15 seconds, before it is forgotten. The README section [Superpowers](README.md#superpowers) describes the moves and their staging. A request made while one is playing is held: the one playing ends and fades out, then the requested one starts, and only the latest request is kept.

### `SuperpowerDef`

```ts
interface SuperpowerDef {
  title: string;
  ms: number;
  scriptMs?: number;
  quick?: readonly (readonly [number, number])[];
  costume?: Costume;
  pose(p: Targets, at: PoseMoment): void;
  stage(kit: SuperKit): PastimeStage | null;
}

type Costume = Partial<Outfit>;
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

Every superpower that has been loaded, keyed by its name. It is empty until [`loadSuperpowers`](#loadsuperpowers) has finished or [`registerSuperpowers`](#registersuperpowers) has been called, then it fills in place, so read it when you need it rather than copying it at start-up. The built-in moves are merged from the pack files in `src/core/superpowers/`. A `superpower` event names one of these keys.

### `SUPERPOWER_NAMES`

```ts
const SUPERPOWER_NAMES: readonly string[];
```

The keys of [`SUPERPOWERS`](#superpowers-1), in the order the packs list them. Empty until the superpowers are loaded, then filled in place.

### `superpowerTitle`

```ts
function superpowerTitle(id: string): string
```

What people see for a superpower: its `title`, such as "Golden Transformation" for `goldenTransformation`. An id that is not a superpower gives itself back, and so does every id until the superpowers are loaded.

### `stageZoom`

```ts
function stageZoom(zoom: number, size: number, stage: number): number
```

The zoom to draw a superpower's camera at, for an avatar `size` pixels wide, when the moves were framed for one `stage` pixels wide (see `behavior.superpowerStage`). A close-up (a zoom of 1 or more) is returned as it is. On a smaller avatar, a pull-back keeps the picture as big on screen as it was framed, but never shrinks the avatar below its own size. A renderer applies it to `frame.camera.zoom`. If the avatar is not smaller than `stage`, or `size` or `stage` is not usable, `zoom` is returned unchanged.

### `loadSuperpowers`

```ts
function loadSuperpowers(): Promise<void>
```

Fetches the built-in superpowers, once, and makes them available with [`registerSuperpowers`](#registersuperpowers). It happens by itself the first time an avatar with `behavior.superpowers` on is drawn. Call it earlier, when the setting is switched on, to have them ready before the first one is asked for. It resolves at once if they are already here. A fetch that fails rejects the promise, and the next call tries again; the automatic fetch reports the failure to the console.

### `registerSuperpowers`

```ts
function registerSuperpowers(library: SuperpowerLibrary): void
```

Makes a library of superpowers available: its moves, and the drawings they use (through [`registerSprites`](#registersprites)). A name already there keeps the move it has. [`loadSuperpowers`](#loadsuperpowers) calls this with the built-in library. Call it yourself with [`SUPERPOWER_LIBRARY`](#superpower_library) to carry the moves in your own bundle from the start.

### `superpowersLoaded`

```ts
function superpowersLoaded(): boolean
```

Whether any superpower is loaded and ready to be played.

### `SuperpowerLibrary`

```ts
interface SuperpowerLibrary {
  moves: Readonly<Record<string, SuperpowerDef>>;
  sprites: Readonly<Record<string, readonly Shape[]>>;
}
```

What [`registerSuperpowers`](#registersuperpowers) takes: the moves by name, and the drawings they use by name.

### `SUPERPOWER_LIBRARY`

Imported from `maru-kit/superpowers`, not from `maru-kit/core`.

```ts
const SUPERPOWER_LIBRARY: SuperpowerLibrary;
```

The built-in library: all 208 moves and their drawings. Import it to carry the superpowers in your own bundle, as shown in [`maru-kit/superpowers`](#maru-kitsuperpowers) above. A bundler that cannot split code, an offline app that must not fetch a chunk late, and server-side lists of the moves all want this.

## Wardrobe

The avatar can wear one thing in each of four slots, and a fifth piece of cloth, the trailing cloth (`look.trailing`). `look.wear` says what is in each slot and `look.outfit` dresses all of them at once. What it wears is dress and nothing more: it never changes what the avatar does, and its hands stay free. See the paragraph "Wardrobe and outfits" in the README for how each slot is drawn and behaves. The built-in things are in `WARDROBE`, and a pack adds more to a slot with its `place` (see [Packs](#packs)).

### `WEAR_SLOTS`

```ts
const WEAR_SLOTS: readonly ['head', 'face', 'body', 'back'];
```

The places it can wear something, one thing in each. `head` is on top of the head; `face` is on the eyes; `body` is over the body; `back` is on the back.

### `WearSlot`

```ts
type WearSlot = (typeof WEAR_SLOTS)[number];
```

One of the names in [`WEAR_SLOTS`](#wear_slots).

### `WARDROBE`

```ts
const WARDROBE = {
  head: ['none', 'bow', 'antenna', 'cap', 'beanie', 'headphones', 'visor', 'hardhat', 'propeller', 'dish', 'headband', 'catEars', 'sprout', 'goggles', 'crown', 'topHat', 'wizardHat', 'strawHat', 'chefHat', 'halo', 'flowerCrown', 'bunnyEars', 'earmuffs', 'headlamp', 'spaceHelmet', 'deerstalker', 'tricorn', 'kabuto', 'nightcap', 'knightHelm', 'vikingHelm', 'cowboyHat', 'sailorCap', 'beret', 'mortarboard', 'mohawk', 'unicornHorn', 'aviatorCap', 'spikyHair', 'plateHeadband', 'conicalHat', 'foxMask', 'oniHorns', 'twinBuns', 'peakedCap', 'bandana', 'topknot', 'racingHelmet', 'leafCrown'],
  face: ['none', 'glasses', 'halfGlasses', 'scope', 'shades', 'monocle', 'moustache', 'ninjaMask', 'eyepatch', 'heroMask', 'heartGlasses', 'cyberVisor', 'whiskerMarks', 'cheekScar', 'sleepMask'],
  body: ['none', 'robe', 'apron', 'spacesuit', 'gi', 'trenchCoat', 'pirateCoat', 'armour', 'labCoat', 'pyjamas', 'hoodie', 'plateArmour', 'furTunic', 'royalRobe', 'toga', 'heroSuit', 'vest', 'hiVisVest', 'overalls', 'sailorTop', 'smock', 'beeSuit', 'jumper', 'gown', 'tuxedo', 'petalDress', 'leatherJacket', 'hawaiianShirt', 'kimono', 'martialGi', 'cloudCloak', 'checkHaori', 'battleArmour', 'pilotSuit', 'schoolJacket', 'fieldJacket', 'jersey', 'blazer', 'raincoat', 'cardigan', 'pufferCoat', 'tankTop', 'cheerTop', 'poloShirt', 'longCoat'],
  back: ['none', 'staff', 'jetpack', 'katana', 'backpack', 'wings', 'guitar', 'batWings', 'turtleShell', 'greatSword', 'greatScroll', 'quiver'],
} as const;
```

Everything built in, by the slot it is worn in. `none` leads each list. `head` and `face` begin with the original wearables (`WEARABLES`), in their original order. There are 117 things in all, not counting `none` (48 for `head`, 14 for `face`, 44 for `body` and 11 for `back`), 89 of them new since `WEARABLES` was the whole list of 28.

### `WearName`

```ts
type WearName = (typeof WARDROBE)[WearSlot][number];
```

A built-in thing to wear, in any slot.

### `WearId`

```ts
type WearId = WearName | (string & {});
```

A thing to wear as a host names it: built in, or one a pack registered. The slots of `look.wear` and of the settings use this type.

### `Wearing`

```ts
type Wearing = Record<WearSlot, WearId>;
```

What it is wearing: one thing, or `'none'`, in each slot.

### `NOTHING_WORN`

```ts
const NOTHING_WORN: Wearing;
```

Wearing nothing: `'none'` in every slot. The default for `look.wear`.

### `WearInfo`

```ts
interface WearInfo {
  top?: boolean;
  wraps?: boolean;
  flutter?: number;
  glints?: readonly (readonly [number, number])[];
}
```

How a thing behaves once worn. Everything is optional: a plain thing just sits there.

| Field | Description |
|---|---|
| `top` | `head`: it sits on top, and makes way for a party hat or a nightcap. |
| `wraps` | `face`: it wraps the face, so it is clipped to the body's outline. |
| `flutter` | `back`: degrees it flutters at rest, such as wings. |
| `glints` | Points on it that glint now and then, in the drawing's own units. |

### `wearInfo`

```ts
function wearInfo(name: unknown): WearInfo
```

How a built-in thing behaves once worn. A pack's wearable, or an unknown name, is plain: it returns an empty `WearInfo`.

### `slotOf`

```ts
function slotOf(name: unknown): WearSlot | null
```

The slot a thing is worn in: a built-in thing's own, or the one a pack's wearable asks for through its `place`. `null` for `'none'` and for a name nobody knows.

### `wearChoices`

```ts
function wearChoices(slot: WearSlot): readonly WearId[]
```

Everything that can be worn in a slot now: the built-in things of that slot, then the pack wearables registered for it, in the order they were registered. The same array until a pack adds a wearable, so a UI can compare it cheaply. The settings panel's wardrobe is built from it.

### `wornIn`

```ts
function wornIn(slot: WearSlot, name: unknown): name is WearId
```

Whether `name` can be worn in `slot`: `'none'`, a built-in thing of that slot, or a pack's wearable placed there.

### `Outfit`

```ts
interface Outfit extends Wearing {
  trailing: TrailingName;
}
```

One pick for every slot, and for the cloth that trails behind.

### `OUTFITS`

```ts
const OUTFITS: Record<OutfitName, Outfit>;
```

The ready-made outfits: each dresses every slot in one go. A slot an outfit does not name is `'none'`.

| Outfit | `head` | `face` | `body` | `back` | `trailing` |
|---|---|---|---|---|---|
| `wizard` | `wizardHat` | `halfGlasses` | `robe` | `staff` | `cape` |
| `chef` | `chefHat` | `moustache` | `apron` | | |
| `astronaut` | `spaceHelmet` | | `spacesuit` | `jetpack` | |
| `ninja` | `headband` | `ninjaMask` | `gi` | `katana` | `scarf` |
| `detective` | `deerstalker` | `monocle` | `trenchCoat` | | |
| `pirate` | `tricorn` | `eyepatch` | `pirateCoat` | | |
| `samurai` | `kabuto` | | `armour` | `katana` | |
| `scientist` | `goggles` | `glasses` | `labCoat` | | |
| `pyjamas` | `nightcap` | | `pyjamas` | | |
| `knight` | `knightHelm` | | `plateArmour` | `greatSword` | `cape` |
| `viking` | `vikingHelm` | `moustache` | `furTunic` | | |
| `royal` | `crown` | | `royalRobe` | | `cape` |
| `angel` | `halo` | | `toga` | `wings` | |
| `superhero` | | `heroMask` | `heroSuit` | | `cape` |
| `cowboy` | `cowboyHat` | | `vest` | | |
| `builder` | `hardhat` | | `hiVisVest` | | |
| `farmer` | `strawHat` | | `overalls` | | |
| `sailor` | `sailorCap` | | `sailorTop` | | |
| `artist` | `beret` | | `smock` | | |
| `bee` | `antenna` | | `beeSuit` | `wings` | |
| `cat` | `catEars` | | | | |
| `dj` | `headphones` | `shades` | `hoodie` | | |
| `winter` | `earmuffs` | | `jumper` | | |
| `graduate` | `mortarboard` | | `gown` | | |
| `magician` | `topHat` | | `tuxedo` | | `cape` |
| `fairy` | `flowerCrown` | | `petalDress` | `wings` | |
| `rocker` | `mohawk` | | `leatherJacket` | `guitar` | |
| `aviator` | `aviatorCap` | | `leatherJacket` | | `scarf` |
| `holiday` | `strawHat` | `heartGlasses` | `hawaiianShirt` | | |
| `unicorn` | `unicornHorn` | | | | |
| `festival` | `foxMask` | | `kimono` | | |
| `demon` | `oniHorns` | | | `batWings` | |
| `fighter` | `spikyHair` | | `martialGi` | | |
| `shinobi` | `plateHeadband` | `whiskerMarks` | `gi` | `greatScroll` | |
| `wanderer` | `conicalHat` | | `cloudCloak` | | |
| `slayer` | | `cheekScar` | `checkHaori` | `katana` | |
| `pilot` | | `cyberVisor` | `pilotSuit` | | |
| `hermit` | | `shades` | `hawaiianShirt` | `turtleShell` | |
| `elite` | | `scope` | `battleArmour` | | |
| `magical` | `twinBuns` | | `sailorTop` | | `ribbon` |

### `OutfitName`

```ts
type OutfitName = keyof typeof OUTFITS;
```

The name of a ready-made outfit: one of the keys of [`OUTFITS`](#outfits).

### `OutfitId`

```ts
type OutfitId = OutfitName | (string & {});
```

An outfit as a host names it: one of `OUTFITS`, or one a pack registered with [`registerOutfits`](#registeroutfits). `look.outfit` and `withOutfit` take one.

### `outfitNames`

```ts
function outfitNames(): readonly OutfitId[]
```

Every outfit: the built-in ones in `OUTFITS` order, then those packs added, in the order they were registered. The same array until one is added.

### `OUTFIT_NAMES`

```ts
const OUTFIT_NAMES: readonly OutfitName[];
```

The outfit names, in the order `OUTFITS` lists them.

### `outfitNamed`

```ts
function outfitNamed(name: unknown): Outfit | null
```

The outfit by that name, or `null`. For a name from storage or from untyped code.

### `outfitOf`

```ts
function outfitOf(wear: Readonly<Wearing>, trailing: TrailingName): OutfitName | null
```

Which ready-made outfit this is, slot for slot and trailing included, or `null` when it is a mix of its own. The settings panel uses it to show which outfit is picked.

### `wearing`

```ts
function wearing(look: { wear?: Partial<Wearing> | null; wearable?: unknown }): Wearing
```

What a look comes to, slot by slot. `wear` says it outright. `wearable`, the older single choice, fills its own slot when `wear` leaves that slot empty. Anything that is not worn in the slot it was given for is left off.

### `WEARABLE_PLACES`

```ts
const WEARABLE_PLACES: readonly WearablePlace[];
```

Every place a wearable can sit: `top`, `face`, `head`, `body` and `back`. See [`WearablePlace`](#wearableplace).

### `withOutfit`

```ts
function withOutfit(settings: AvatarSettings, name: OutfitName | 'none'): AvatarSettings
```

The settings dressed in a ready-made outfit: every slot of `wear` and `trailing`, in one go. `'none'` takes everything off. A name that is no outfit changes nothing.

### `withWear`

```ts
function withWear(settings: AvatarSettings, slot: WearSlot, name: WearId): AvatarSettings
```

The settings with one slot of `wear` changed, and the rest left as they are.

### Asleep in its clothes

How what it wears goes to sleep. The table is data; the avatar does the moving. See the README for what each piece and each outfit does.

### `Settle`

```ts
interface Settle {
  x?: number;
  y?: number;
  rot?: number;
  about?: readonly [number, number];
  scale?: number;
  wide?: number;
  opacity?: number;
  breath?: number;
  swell?: number;
  rock?: number;
  down?: boolean;
}
```

Where a worn thing settles for the night, as a change from where it is worn. Distances are body units (the body's radius is 26), y grows downward and a positive turn is clockwise. Everything is optional.

| Field | Meaning |
|---|---|
| `x`, `y` | Moved by this much. |
| `rot` | Turned by this many degrees, about `about`. |
| `about` | The point in the drawing it turns and is sized about. The middle of the body when left out. |
| `scale`, `wide` | Its size, and its width alone, as factors. |
| `opacity` | How solid it is. 1 when left out. |
| `breath` | How far it rises with each breath in. |
| `swell` | How much it swells with each breath in, as a fraction. |
| `rock` | Degrees it rocks to and fro, slowly. |
| `down` | For a thing on the back: it is put down, so it stays where it lies and does not follow the body. |

### `SETTLES`

```ts
const SETTLES: Partial<Record<WearName, Settle>>
```

Every built-in piece that does something when its wearer sleeps. A piece that is not in it stays as it is worn. Nothing worn on the body is in it.

### `settleOf`

```ts
function settleOf(name: unknown): Settle
```

How a built-in piece settles. A wearable from a pack, or a name nobody knows, gives an empty `Settle`: it stays as it is worn.

### `SIGNATURE_SLEEPS`

```ts
const SIGNATURE_SLEEPS = ['astronaut', 'hermit', 'knight', 'wizard', 'dj', 'cat', 'angel', 'ninja'] as const;
type SignatureSleep = (typeof SIGNATURE_SLEEPS)[number];
```

The outfits that sleep in a way of their own. A signature plays only when `behavior.sleepStyle` is `signature` and the whole outfit is worn, which is when `outfitOf(wear, trailing)` gives its name.

### `signatureSleep`

```ts
function signatureSleep(outfit: string | null): SignatureSleep | null
```

The signature sleep of an outfit, or null when it sleeps piece by piece.

### `SIGNATURE_SETTLES`

```ts
const SIGNATURE_SETTLES: Record<SignatureSleep, Partial<Record<WearName, Settle>>>
```

Where a signature sleep has a piece settle differently from `SETTLES`. An empty entry keeps that piece exactly as it is worn (the DJ's headphones, the ninja's sword).

### `settleFor`

```ts
function settleFor(name: unknown, signature: SignatureSleep | null): Settle
```

How a piece settles under a signature sleep: the signature's own entry when it has one, `settleOf(name)` otherwise.

### `SleepStyle`

```ts
const SLEEP_STYLES = ['plain', 'settled', 'signature'] as const;
type SleepStyle = (typeof SLEEP_STYLES)[number];
```

The values of `behavior.sleepStyle`.

## Packs

Imported from `maru-kit` or `maru-kit/core`. A pack is content the avatar does not have built in, usually published as an npm package of its own; the README section [Packs: adding your own](README.md#packs-adding-your-own) explains how one is made and published. Nothing is registered at import. Every registration function here is safe at any time and any number of times, never throws, and reports what it skipped once, through `console.warn`, naming the pack or the call.

### `MaruPack`

```ts
interface MaruPack {
  name: string;
  sprites?: Readonly<Record<string, readonly Shape[]>>;
  superpowers?: Readonly<Record<string, SuperpowerDef>>;
  wearables?: Readonly<Record<string, WearableDef>>;
  pastimes?: Readonly<Record<string, PackPastimeDef>>;
  feelings?: Readonly<Record<string, FeelingDef>>;
  outfits?: Readonly<Record<string, OutfitDef>>;
  palettes?: Readonly<Record<string, PaletteDef>>;
  personalities?: Readonly<Record<string, PersonalityDef>>;
}
```

Everything one pack brings. Every part is optional except `name`.

| Field | Description |
|---|---|
| `name` | A name for the pack, used in messages: a non-empty text of at most 100 characters. A second pack with the same name is ignored, and a different object with that name is reported. |
| `sprites` | Drawings, by name: props for its pastimes and superpowers. Each name takes the form `prefix.name` (see [`isPackName`](#ispackname)), and a drawing has at most [`MAX_SPRITE_SHAPES`](#max_sprite_shapes) shapes. |
| `superpowers` | Superpowers, by name, each a [`SuperpowerDef`](#superpowerdef). Performed while `behavior.superpowers` is on. |
| `wearables` | Things to wear, by name, each a [`WearableDef`](#wearabledef). |
| `pastimes` | Little things it does for itself, by name, each a [`PastimeDef`](#pastimedef). |
| `feelings` | Feelings it can act out, by name, each a [`FeelingDef`](#feelingdef). |
| `outfits` | Ready-made outfits, by name, each an [`OutfitDef`](#outfitdef): built-in pieces, or this pack's or another's. |
| `palettes` | Colour sets, by name, each a [`PaletteDef`](#palettedef). |
| `personalities` | Temperaments, by name, each a [`PersonalityDef`](#personalitydef). |

### `registerPack`

```ts
function registerPack(pack: MaruPack): void
```

Registers everything in a pack, in this order: its drawings, its feelings (so a pastime may end on one of them), its wearables, its outfits (so they may wear its wearables), its pastimes, its superpowers, its palettes and its temperaments. A pack whose `name` is already registered is ignored, and registering the same object twice is silent. Anything in the pack that cannot be used, or whose name is taken, is skipped and reported in one warning for the call, naming the pack. A pack that is not an object, or has no usable name, registers nothing.

### `registerWearables`

```ts
function registerWearables(wearables: Readonly<Record<string, WearableDef>>): void
```

Adds wearables by name, without a pack. Each is then a choice for its slot (`wearChoices`), for `look.wear` and for `look.wearable`, and it appears in the settings panel's wardrobe under its place. A name that is taken, or a drawing that cannot be drawn, is skipped with a warning.

### `registerPastimes`

```ts
function registerPastimes(pastimes: Readonly<Record<string, PackPastimeDef>>): void
```

Adds pastimes by name. Each then plays by itself now and then, can be asked for with the `pastime` event, and can be switched off in `behavior.pastimeKinds` (on unless set to `false` there).

### `registerFeelings`

```ts
function registerFeelings(feelings: Readonly<Record<string, FeelingDef>>): void
```

Adds feelings by name. Each can then be asked for with `express`, `say` and `answer_end`, and a pastime may end on it.

### `registerOutfits`

```ts
function registerOutfits(outfits: Readonly<Record<string, OutfitDef>>): void
```

Adds ready-made outfits by name. Each is then a choice for `look.outfit` and in the settings panel's Outfit row, after the built-in ones. Every piece must be worn in the slot it is given for, a built-in piece or one a pack registered for that slot first, and an outfit wears at least one thing. One that cannot be used is skipped and reported. Never throws.

### `registerPalettes`

```ts
function registerPalettes(palettes: Readonly<Record<string, PaletteDef>>): void
```

Adds colour sets by name. Each is then a choice for the `palette` prop and in the settings panel, after the built-in ones. Its colours are keys of [`AvatarColors`](#avatarcolors) with hex values (`#rgb`, `#rrggbb` or `#rrggbbaa`), at least one. Never throws.

### `registerPersonalities`

```ts
function registerPersonalities(personalities: Readonly<Record<string, PersonalityDef>>): void
```

Adds temperaments by name. Each is then a choice for the `personality` prop and in the settings panel: `behavior` and `look` start from it, under whatever the host sets itself. Every key must be one of [`AvatarBehavior`](#avatarbehavior) or [`AvatarLook`](#avatarlook), with a value of the same kind as its default. Never throws.

### `OutfitDef`

```ts
interface OutfitDef extends Partial<Outfit> {
  title?: string;
}
```

An outfit a pack adds: a pick for any of `head`, `face`, `body` and `back`, and for `trailing`. A slot left out is bare. `title` is what a settings panel calls it; left out, a name is made from the id.

### `PaletteDef`

```ts
interface PaletteDef {
  colors: Partial<AvatarColors>;
  title?: string;
}
```

A colour set a pack adds: any of the avatar's colours, as hex. `title` is what a settings panel calls it.

### `PersonalityDef`

```ts
interface PersonalityDef extends Omit<ConfigOverrides, 'customProps'> {
  title?: string;
}
```

A temperament a pack adds: a starting point for `behavior` and `look`, as the built-in `calm`, `balanced` and `playful` are. `title` is what a settings panel calls it.

### `registeredPacks`

```ts
function registeredPacks(): readonly string[]
```

The names of the packs registered so far, in the order they were registered.

### `wearableNames`

```ts
function wearableNames(): readonly WearableId[]
```

Every wearable a pack or `WEARABLES` provides: `WEARABLES`, then those packs registered, in the order they were registered. It is the same array until one is registered, so a UI can compare it cheaply and redraws when it changes. It does not list the built-in things added with `WARDROBE`; for those, by slot, use `wearChoices`.

### `WEARABLE_CHOICES`

```ts
const WEARABLE_CHOICES: readonly WearableId[];
```

The wearables the configuration accepts for `look.wearable`: `WEARABLES` and the packs' wearables. It is the same array throughout and grows in place as packs register, so a check made against it stays current. A component that redraws when the list changes wants `wearableNames()` instead, whose identity changes.

### `pastimeNames`

```ts
function pastimeNames(): readonly PastimeId[]
```

Every pastime there is: `PASTIMES` in their order, then those packs added, in the order they were registered. The same array until one is added.

### `feelingNames`

```ts
function feelingNames(): readonly EmotionId[]
```

Every feeling there is: `EMOTIONS` in their order, then those packs added, in the order they were registered. The same array until one is added.

### `WearableDef`

```ts
interface WearableDef {
  sprite: readonly Shape[];
  place?: WearablePlace;
  settle?: Settle;
  title?: string;
}
```

A wearable a pack adds.

| Field | Description |
|---|---|
| `sprite` | The drawing, in body units (the body is a circle of radius 26 around the origin), painted back to front. At most `MAX_SPRITE_SHAPES` shapes. The origin depends on the place: the point between the eyes for `face`, and the body's centre for the others. |
| `place` | Where it sits. `top`: on top of the head, turning with it, making way for a party hat or nightcap. `face`: on the eyes, following them, fitted to their size and spacing (drawn for eyes 8.8 apart). `head` (the default): elsewhere on the head, turning with it, always worn. `body`: clothing over the lower body, clipped to its outline. Nothing above y 8 may sit between x -17 and 17, so the face stays clear; at the sides cloth may rise to y 0, or to y -6 for a hood or cowl that frames the face. Worn at 28 to 44 pixels, it is built round one bold shape and two or three blocks of colour. `back`: behind the body, so only what reaches past it shows. `top` and `head` both use the `head` slot; each other place is a slot of its own in `look.wear`. |
| `settle` | How it settles when its wearer falls asleep, as a [`Settle`](#settle), the way the built-in pieces do: a hat slides low, glasses slip, a staff is laid down. Used with `behavior.sleepStyle` `settled` or `signature`. Left out, it stays as it is worn. |
| `title` | What a settings panel calls it. Left out, a name is made from the id. |

### `WearablePlace`

```ts
type WearablePlace = 'top' | 'face' | 'head' | 'body' | 'back';
```

The places a wearable may take, as [`WEARABLE_PLACES`](#wearable_places) lists them: see `WearableDef.place`.

### `FeelingDef`

```ts
interface FeelingDef {
  ms: number;
  pose(p: Targets, at: FeelingMoment): void;
  mouth?(at: FeelingMoment): readonly [number, number] | readonly [number, number, number] | null;
  hands?(at: FeelingMoment): readonly { x: number; y: number; wx?: number; wy?: number }[] | null;
  begin?(kit: FeelingKit): void;
  marks?(at: FeelingMarks): void;
  eyes?(at: FeelingMoment): { kind: string; scale: number } | null;
  handsFirst?: boolean;
  lifts?: 'cheer' | 'sadden';
  traits?: FeelingTraits;
  title?: string;
}
```

A feeling a pack adds. The built-in feelings take this same shape (their length and lift are kept with their names, in `EMOTION_MS` and `EMOTION_LIFTS`); every built-in feeling, registered again with [`registerFeelings`](#registerfeelings), acts exactly as it does built in.

| Field | Description |
|---|---|
| `ms` | How long it takes to act out, in milliseconds, unless the event says otherwise. Kept within 200 to 10 000. Must be a positive number. |
| `pose(p, at)` | Shapes the face and body, with the same targets the built-in feelings move (`Targets`, internal to the library). Called every frame while it plays; `at` is a [`FeelingMoment`](#feelingmoment). |
| `mouth(at)` | How the mouth is held: how far open (0 to 1), how wide a grin (0 to 1) and, optionally, how lopsided (-1 to 1). Left out, or `null`, it stays shut. |
| `hands(at)` | Where its hands go, in body units around the body's centre, each `{ x, y, wx?, wy? }` with an optional wobble. Empty or `null` to leave them to whatever else wants them. Called every frame; it may return the same array each time. |
| `handsFirst` | Its hands win over waving for an answer and over the powered form's fists, as a greeting's wave does. Left out, they do not. |
| `begin(kit)` | Marks and particles, fired once as it begins. See [`FeelingKit`](#feelingkit). |
| `marks(at)` | Marks that stay while it plays, redrawn every frame: speed lines, a sprout, a tumbleweed. Push [`SpriteFrame`](#spriteframe)s into the layers of a [`FeelingMarks`](#feelingmarks). Only with `emotes.manga`. |
| `eyes(at)` | Its eyes replaced by a drawing while it plays (one of `SPRITES`, or a pack's drawing) at a size, or `null` for its own eyes: awe's shimmer, exhaustion's hollow stare. Only with `emotes.manga`. |
| `lifts` | What it does to its inner life, as joy (`'cheer'`) or sadness (`'sadden'`) does. Left out, nothing. |
| `traits` | Marks it brings with it while it plays, drawn by the avatar itself: see [`FeelingTraits`](#feelingtraits). Left out, none. |
| `title` | What a menu calls it. Left out, a name is made from the id. |

### `FeelingTraits`

```ts
interface FeelingTraits {
  gloom?: 'cloud' | 'tears';
  impact?: boolean;
  heartEyes?: boolean;
}
```

The marks a feeling brings with it for as long as it plays, the way the built-in feelings have them. Each shows only where its emote is switched on.

| Field | Description |
|---|---|
| `gloom` | Gloom over its head, as when a turn fails. `'cloud'`: a dark cloud, as `sad` has. `'tears'`: the cloud, with tears pouring from both eyes, as `cry` has. Needs `emotes.manga`. |
| `impact` | Focus lines jolting out as it begins, for a feeling that hits hard, as `shock`, `determined` and `angry` have. Not drawn with motion reduced. |
| `heartEyes` | Hearts for eyes while it plays, as `love` has. Needs `emotes.manga`. |

### `FeelingMoment`

```ts
interface FeelingMoment {
  e: number;
  q: number;
  k: number;
  still: boolean;
  now: number;
  elapsed: number;
}
```

Where a feeling is in its act, for its `pose`, `mouth`, `hands` and `eyes`. It is the same object every call, filled in again: read from it during the call, and do not keep it.

| Field | Description |
|---|---|
| `e` | Milliseconds since it began. With motion reduced it is held at a moment early in the act. |
| `q` | 0 to 1 through the act. |
| `k` | 0 to 1: how fully it is played. It eases in, holds and eases out over the end, so scale every change by it. |
| `still` | Motion is reduced: hold a pose, with no wobbles or hops. |
| `now` | The clock, in milliseconds. |
| `elapsed` | Milliseconds since it began, whatever motion is set to (`e` is held early in the act with motion reduced). |

### `FeelingMarks`

```ts
interface FeelingMarks {
  at: number;
  q: number;
  still: boolean;
  body: BodyState;
  emotes: SpriteFrame[];
  backdrop: SpriteFrame[];
  worn: SpriteFrame[];
  fade: number;
  flick: boolean;
  rad: number;
}
```

What a feeling's `marks` receives each frame: where it is in its act, where the body is, and the layers to draw into. The same object every frame, filled in again.

| Field | Description |
|---|---|
| `at`, `q`, `still` | Milliseconds since it began, 0 to 1 through the act, and whether motion is reduced. |
| `body` | Where the body is this frame: its centre (`x`, `y`), its turn (`rot`, degrees) and its eyes. |
| `emotes` | Marks over the body, drawn in front of it. |
| `backdrop` | Marks behind the body: focus lines, a glow. |
| `worn` | Things on the body that turn with it. |
| `fade` | 0 to 1: faded in over the first 200 milliseconds and out over the end. Multiply opacities by it. |
| `flick` | Flips every 90 milliseconds, for marks inked as two drawings that alternate. `false` with motion reduced. |
| `rad` | The body's turn, in radians. |

### `FeelingKit`

```ts
interface FeelingKit {
  now: number;
  emotes: AvatarEmotes;
  spawn(particle: Partial<ParticleSpec> & Pick<ParticleSpec, 'kind' | 'life'>): void;
  letter(text: string, x: number, y: number, rot: number, options?: LetterOptions): void;
  flash(strength: number): void;
  random(): number;
}
```

What a feeling can do once, as it begins.

| Member | Description |
|---|---|
| `now` | The clock, in milliseconds. |
| `emotes` | Which [`AvatarEmotes`](#avataremotes) are switched on. Check before spawning a symbol of that kind. |
| `spawn(particle)` | Lets a particle go. `x` and `y` are in body units around its resting place; it drifts and fades by itself. The particle's fields are a [`ParticleSpec`](#particlespec). |
| `letter(text, x, y, rot, options?)` | A lettered sound effect, in a tone, size and moment of your choosing ([`LetterOptions`](#letteroptions)). Does nothing when lettering is switched off. |
| `flash(strength)` | Flashes the whole body this bright (0 to 1), fading over a moment: for a feeling that lands like a blow. |
| `random()` | A number from 0 to 1, from the avatar's own source of chance. |

### `LetterOptions`

```ts
interface LetterOptions {
  tone?: Paint;
  scale?: number;
  delay?: number;
}
```

How a feeling's lettered sound effect is drawn: its colour (left out, `paper`), its size (left out, 1.05) and how many milliseconds after the feeling begins it appears (left out, 60).

### `PackPastimeDef`

```ts
type PackPastimeDef = PastimeDef;
```

Deprecated: the same as [`PastimeDef`](#pastimedef), which a pack's pastime now takes too.

### `PackPastimeVersion`

```ts
type PackPastimeVersion = PastimeVersion;
```

Deprecated: the same as [`PastimeVersion`](#pastimeversion).

### `PackStageKit`

```ts
type PackStageKit = StageKit;
```

Deprecated: the same as [`StageKit`](#stagekit), which a pack's pastime now gets too.

### `PACK_NAME_PATTERN`

```ts
const PACK_NAME_PATTERN = /^[a-z][a-z0-9-]*\.[A-Za-z][A-Za-z0-9-]*$/;
```

The form every name a pack adds must take: a prefix, a dot, and the name. The prefix is lowercase letters, digits and hyphens, starting with a letter; the name is letters, digits and hyphens, starting with a letter. No built-in name has a dot.

### `MAX_PACK_NAME`

```ts
const MAX_PACK_NAME = 64;
```

The longest name a pack may use, in characters.

### `isPackName`

```ts
function isPackName(name: unknown): name is string
```

Whether `name` has the form a pack's names must take (`PACK_NAME_PATTERN`) and is at most `MAX_PACK_NAME` characters. `acme.headband` is one; `Acme.headband`, `headband` and `acme.head_band` are not.

### `WearableId`

See [`WearableId`](#wearableid), the name type a pack's wearables take. `PastimeId` and `EmotionId` are the matching types for pastimes and feelings; both are described in [Events and state](#events-and-state).

## Physics

Imported from `maru-kit/core`. Small, exact physics for things that fly: thrown rubble, a bouncing ball, a body that recoils and settles. Everything here is a plain function of time, so a movement looks the same on every run and at any frame rate.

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

Imported from `maru-kit/core`. The avatar's inner life is three slow numbers that follow what has really happened in the session: spirits, stress and fatigue. Nothing in it is random. Every change has a cause in an event the host sent. The README section [Its inner life](README.md#its-inner-life) describes how it shows. The helpers that change the numbers (`feel`, `passTime`, `afterPastime`, `copyLife`) are internal and are not exported.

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

Makes a stored inner life whole and in range. Each field that is missing or not a usable value falls back to the same field of `base`, which defaults to [`NEUTRAL_LIFE`](#neutral_life). Numbers are clamped: `spirits` to -1 to 1, `stress` and `fatigue` to 0 to 1, and `turns` is rounded down to a whole number, at least 0. `greeted` keeps a `yyyy-mm-dd` date or `null`; anything else falls back to the same field of `base`. The engine uses it on the `life` option and on `life` events.

### `ageStoredLife`

```ts
function ageStoredLife(life: AvatarLife, awayMs: number): void;
```

Ages a saved life, in place, by the time that has passed since it was put away: tiredness and stress fade and spirits drift back, as they do while the avatar rests. At most a day counts, and a clock that went backwards ages nothing. Use it on a saved life before passing the life to the engine. `useAvatarEngine` does this for a `persistKey`.

## World and ledges

Imported from `maru-kit/core`. Where the avatar stands. The host's UI is reduced to ledges: the top edges of the composer and of whatever panels are stacked above it. The avatar rides the topmost ledge at its position. When a ledge appears under it, it hops up; when one goes away, it falls to the next; when thrown, it lands on whichever ledge it meets. The class is framework-free. Positions are viewport pixels and time is seconds, and `x` and `y` is the point between the avatar's feet.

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

Imported from `maru-kit/core`. Use these if you draw the avatar with something other than [`Maru`](#maru). The [`Animator`](#animator) turns the engine's view into a [`Frame`](#frame) every frame. The frame holds plain numbers and SVG path strings, so any renderer can paint it. All lengths are in avatar units, where the body is roughly a circle of radius [`BODY_RADIUS`](#body_radius) centred on the origin. The React component's own painter is not exported.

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
| `setConfig(config)` | Replaces the configuration, made usable first, as the `config` option is. A numeric field that is not a finite number falls back to its default, and one outside its range is brought to the nearest end of it. An unknown `shading`, `eyeStyle` or `wearable` name falls back to its default. |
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
  clothes: SpriteFrame[];
  behind: SpriteFrame[];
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
  trails: readonly TrailFrame[];
  trailsOpacity: number;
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
| `worn` | What it wears on its head and face, and moment props, drawn on the body inside its squash, over the eyes. Capped at `MAX_WORN`. |
| `clothes` | Clothing on the body: what it wears over its body, and a mask that wraps its face. Draw it inside the body's squash, clipped to the body's outline, over the body's colour and under the eyes. Capped at `MAX_CLOTHES`. |
| `behind` | What it wears on its back. Draw it behind the body: it follows the body's position only. Capped at `MAX_BEHIND`. |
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
| `trails` | The cloth the look wears (`look.trailing`): at most `MAX_TRAILS` paths, each a [`TrailFrame`](#trailframe). Empty unless the look has one. |
| `trailsOpacity` | 0 to 1: how solid that cloth is. 1 except asleep with a cape, when the cape fades out because it has become the blanket (`blanket` in `clothes`), and while a superpower changes it out of its own clothes and back. A renderer multiplies every trail path by it. |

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
  clothes: SpriteFrame[];
  behind: SpriteFrame[];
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
  trailsOpacity: number;
  trailing: TrailingName | null;
  camera: { x: number; y: number; zoom: number; rot: number; cut?: boolean } | null;
  powered: boolean;
  stroll: number | null;
  goHome: boolean;
}
```

The extra drawings for one frame, made by the flair layer and merged into the [`Frame`](#frame) by the animator. Most fields share their names and meaning with the matching fields of `Frame`, including `clothes` and `behind`. `bodyScale` is the whole body's size from where it stands (1 is its own size). `powered` says whether the avatar is powered up.

### `TrailFrame`

```ts
interface TrailFrame {
  d: string;
  fill: Paint | null;
  stroke: Paint | null;
  width: number;
  layer: 'back' | 'front';
  shown: boolean;
}
```

One path of the cloth from `look.trailing` (a scarf, cape or ribbon), as [`Frame.trails`](#frame) lists them. `d` is the outline as path data, `fill` and `stroke` are paints (or `null`), and `width` is the outline weight in avatar units. `layer` says whether the path goes behind the body or in front of it and its face. Draw nothing for a frame whose `shown` is false, and `d` is empty then.

The paths are in the drawing's own space, not in the body's transformed group: the body's centre is the anchor, and every point already includes the body's offset and squash. A renderer therefore draws each `back` path before the body (after the shadow and the rings, so the body covers it) and each `front` path after the body and its face, and before any prop held beside it. The component does this with two pools of `MAX_TRAILS` paths, `paintTrails` in [`Maru.tsx`](src/react/Maru.tsx).

### `MAX_TRAILS`

```ts
const MAX_TRAILS = 6;
```

The most paths one accessory draws: the ribbon has five. A renderer should keep this many slots for `Frame.trails`.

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
const MAX_WORN = 10;
```

The most wearables and moment props drawn on the body in one frame. Clothing and back items have caps of their own, `MAX_CLOTHES` and `MAX_BEHIND`.

### `MAX_CLOTHES`

```ts
const MAX_CLOTHES = 4;
```

The most clothes drawn on the body in one frame: what it wears on its body, and a mask that wraps its face (`Frame.clothes`).

### `MAX_BEHIND`

```ts
const MAX_BEHIND = 4;
```

The most things drawn behind the body in one frame: what it wears on its back (`Frame.behind`).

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
const MAX_SPRITE_SHAPES = 64;
```

The most shapes one drawing may have: a built-in sprite, or one a pack registers. A pack's drawing with more is skipped, with a warning. A drawing's paths are built once, when it first shows, and only moved after that, so a detailed drawing adds elements to the page rather than work to each frame.

### `SPRITES`

```ts
const SPRITES: Record<SpriteKind, readonly Shape[]>;
```

Every drawing the avatar uses besides its body and eyes, keyed by name: manga symbols and backdrops, lettering, props, wearables, hands and feet, and the drawings for the pastimes and superpowers. Each sprite is a short list of [`Shape`](#shape) values around its own origin, painted back to front. The base set, 253 drawings, is here from the start. The superpowers' drawings (2 504 more, 2 757 in all) are added when the superpowers load (see [`registerSprites`](#registersprites)); until then `SPRITES` does not have them, so a renderer should draw nothing for a name it does not find. Drawings are drawn in body units. Props are oversized on purpose, and wearables sit on the body with no offset.

### `SpriteKind`

```ts
type SpriteKind = keyof typeof SPRITES;
```

The name of any drawing in [`SPRITES`](#sprites), including the superpowers' drawings before they are loaded. Symbols include `spark`, `heart`, `drop`, `note` and `bang`. Held props include `book`, `pencil` and `wrench`. The wearable names from [`WEARABLES`](#wearables) are also sprite kinds.

### `registerSprites`

```ts
function registerSprites(more: Readonly<Record<string, readonly Shape[]>>): void
```

Adds drawings to [`SPRITES`](#sprites). A name already there keeps the drawing it has. [`registerSuperpowers`](#registersuperpowers) calls this for the superpowers' drawings.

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

The original wearables, all for the head and face, which are the `head` and `face` slots of the [Wardrobe](#wardrobe). `none` puts nothing on. Its eyes always stay readable. The choice is made with `look.wear` (or the older `look.wearable`) or the settings panel.

### `WearableName`

```ts
type WearableName = (typeof WEARABLES)[number];
```

One of the names in [`WEARABLES`](#wearables).

### `WearableId`

```ts
type WearableId = WearableName | (string & {});
```

A wearable as a host names it: one of `WEARABLES`, or one a pack registered with `registerWearables` (see [Packs](#packs)). The configuration's `look.wearable` uses this type. The slots of `look.wear` use [`WearId`](#wearid), which covers the whole wardrobe. A switch over either needs a default case.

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
