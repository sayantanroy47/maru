<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="media/banner.png">
    <img src="https://raw.githubusercontent.com/sayantanroy47/maru/main/media/banner.webp" alt="Maru drawn as a manga splash page beside the kanji 丸 and the word MARU: a round blue character at work in the centre with tool calls orbiting it, powering up in a golden burst and celebrating; in two smaller panels it sleeps under the moon dressed as a wizard, and changes outfits in puffs of smoke" width="100%">
  </picture>
</p>

<h1 align="center">Maru <sub>丸</sub></h1>

<p align="center">
  <b>AIのそばに、まるい相棒。</b><br>
  <i>A round companion that lives beside your AI agent's composer.</i>
</p>

<p align="center">
  <code>TypeScript</code> · <code>React or plain DOM</code> · <code>framework-free core</code> · <code>Apache-2.0</code>
</p>

<br>

丸 (*maru*) means round, and it is also the circle a teacher in Japan draws beside a right answer. Maru is a small companion for an AI agent's composer, drawn and animated in the language of manga and anime: a flat-shaded round body with big glossy eyes, each running tool call a dot circling it, each subagent a larger satellite on an outer ring. It acts everything out with oversized props, focus lines, impact flashes, lettered sound effects and a great deal of body language.

<table>
  <tr>
    <td align="center" width="120"><h3>正直</h3><sub><i>shōjiki</i><br>honest</sub></td>
    <td><b>It mirrors the agent honestly.</b> One state at a time, driven only by the events you send: thinking, working with the right prop in hand, stalled when nothing is arriving, pleading when it needs you, crushed when a turn fails.</td>
  </tr>
  <tr>
    <td align="center"><h3>心</h3><sub><i>kokoro</i><br>heart</sub></td>
    <td><b>It has a life of its own.</b> How the session has been going moves three slow numbers: its spirits, its stress and its tiredness. They colour how it idles, and decide which of 39 pastimes it reaches for and how each one turns out, 157 ways in all: a coffee that is perfect or scalding, a game it wins, loses or rage-quits, popcorn spilled in the dark. Each ends on one of several feelings that fit, so spilled popcorn is tears one day and a huff the next. It knows morning from night, says hello once a day, and sleeps under a moon.</td>
  </tr>
  <tr>
    <td align="center"><h3>足場</h3><sub><i>ashiba</i><br>footing</sub></td>
    <td><b>It stands on your UI.</b> It rides the top of whatever panels and notifications are stacked above the composer, hops up when one appears, falls when one goes, strolls along the edge, and can be dragged or thrown.</td>
  </tr>
  <tr>
    <td align="center"><h3>道具</h3><sub><i>dōgu</i><br>tool</sub></td>
    <td><b>It is a library:</b> a framework-free TypeScript core, a React component, and a settings panel, with colours, proportions, shading, behaviour and every emote configurable.</td>
  </tr>
</table>

**See it move:** [the agent's states](#wiring-it-into-a-harness) · [feelings](#feelings) · [standing on your UI](#standing-on-your-ui) · [saying and talking](#saying-something) · [pastimes](#pastimes) · [a day of its inner life](#its-inner-life) · [superpowers](#superpowers) · [the wardrobe](#look) · [asleep in its clothes](#asleep-in-its-clothes)

The package is called `maru-kit` and is on the public npm registry: `npm install maru-kit` (see [Distributing it](#distributing-it) for the other routes). Status: prototype. It runs in the playground and installs cleanly into another project; it has not yet been wired into a real harness.

## Try it

```
npm install
npm run dev      # playground at http://localhost:5183
npm test         # engine and animator unit tests
npm run build    # library build into dist/
```

The playground has a mock composer with a scripted session, a button for every event, a **Customize** panel for every option (it prints the props to copy), a wardrobe whose outfits can be shown at 76, 44 or 28 pixels, and a gallery holding every state at a readable size. `#art` is an art board: every drawing on its own, large, which is how the art gets judged and redrawn.

Two more tools, for working on it:

```
npm run bench                                    # speed, garbage per frame, an eight-hour run: see bench/README.md
node tools/look.mjs "pastime=game&version=ragequit&feeling=angry&at=0.2,0.5,0.8,1.07" out.png
```

`tools/look.mjs` photographs the playground's `#look` page with a headless browser (the dev server has to be running). The page freezes each avatar on a clock of its own at exactly the moment asked for, so a drawing, a moment of a pastime (`at` is the fraction of its length; past 1 is the feeling after it), a feeling (`feeling=sulk&at=300,900,1500`) or a wearable (`wear=beanie,scope&state=working&hour=23`) can be judged from a picture in about two seconds. `outfit=wizard,chef` (or `outfit=all`) shows the whole avatar in each ready-made outfit, and `item=robe,tuxedo` shows each thing from the wardrobe worn alone in its own slot. [playground/Look.tsx](playground/Look.tsx) lists every option.

The animations on this page show the real avatar. Each is a page in the playground, `#reel/<name>`: the banner at the top is `#reel/banner`, and the reels in the sections below are `states`, `feelings`, `perch`, `talk`, `pastimes`, `day`, `superpowers`, `roulette`, `wardrobe` and `sleep`, all drawn with the manga kit in [playground/manga.tsx](playground/manga.tsx). Opened in the playground, a reel plays and plays again. To record one (the dev server has to be running; the encoder needs Pillow):

```
node tools/reel.mjs perch .frames/perch                    # every frame, at 1600 pixels wide
python tools/reel.py .frames/perch media/perch --still 70  # media/perch.webp, and media/perch.png from frame 70
```

`tools/reel.mjs` runs the page on a clock of its own: timers, animation frames, `performance.now`, `Date.now`, event time stamps and `Math.random` move only when it says, a sixtieth of a second at a time, so every frame is the same on every run. A reel is an ordinary page that schedules what happens with `setTimeout`; a drag or a throw is real mouse input sent at the moment the reel asks for it, and a reel may run its clock on before the first frame so an avatar starts already asleep. `tools/reel.py` keeps each animation under 10 MB with `--width`, `--quality` and `--frames`.

## Distributing it

The package is licensed under Apache-2.0 (see [Licence](#licence)) and is published on the public npm registry as `maru-kit`. There are three routes, in this order; all three carry the same package, and the superpowers are inside it in every case. They are a separate chunk in `dist` that an app's bundler splits off and fetches only when superpowers are switched on, so nothing extra needs to be shipped or installed for them.

1. **The public npm registry.** In the app that uses it:

   ```
   npm install maru-kit
   ```

   A new version is published from this repository:

   ```
   npm run check                             # typecheck, tests, build
   # bump "version" in package.json
   npm login
   npm publish                               # prepack builds first, so what is published is current
   ```

   To publish a copy of your own, give it a name that is free on the registry: `npm view <name>` shows whether one is taken. A scoped name (`"name": "@your-scope/maru-kit"`) is published with `npm publish --access public`, and the app installs that name instead.

2. **A private or company registry**, when a company does not allow packages from the public registry or wants its own copy. Publish the same package there by setting `publishConfig.registry` in `package.json` (and a scope in `name` if that registry needs one), then run the `npm publish` above. The app installs it from that registry as it would any other package.

3. **A tarball**, when no registry is acceptable. In this repository:

   ```
   npm run check                             # typecheck, tests, build
   npm pack                                  # builds, then writes maru-kit-2.0.1.tgz
   ```

   In the app that uses it:

   ```
   npm install /path/to/maru-kit-2.0.1.tgz
   ```

   This route has been tested end to end: installed into a fresh app, type-checked and bundled. The tarball can also be committed into the consuming repository and installed from a relative path. It holds `dist`, the examples (without their tests), the docs (README, INTEGRATION, API, SETTINGS and CHANGELOG), `LICENSE` and `NOTICE`: 149 files, 1.2 MB packed, 4.3 MB unpacked.

`npm run check` runs the typecheck, the tests and the build. There is no limit on the size of the bundle; the build prints the size of each file. The repository has two GitHub workflows, `check` (the same checks) and `release` (publishing). Both run only when someone starts them by hand: from the Actions tab with "Run workflow", or with `gh workflow run check.yml` or `gh workflow run release.yml`. Nothing runs on push. `release` is a dry run unless its `dry_run` input is turned off, and publishing needs the `NPM_TOKEN` secret, kept in the repository environment of the same name.

It has four entry points: `maru-kit` (the React components and everything else), `maru-kit/core` (the headless engine, with no React), `maru-kit/dom` (the avatar mounted with `mount` on a page not written in React) and `maru-kit/superpowers` (the special moves, for carrying them in your own bundle). It is ES modules only, with type declarations and no `require` build. React and React DOM 18 or later are optional peer dependencies: `maru-kit` and `maru-kit/dom` need them, and `maru-kit/core` uses neither. `engines.node` is 18 or later.

Sizes, as built (your bundler minifies further): an application loads 832 kB raw (221 kB gzipped) up front, in eight files: the core, the React layer, the `dom` entry and the shared chunks. The superpowers are a separate 2.66 MB chunk (722 kB gzipped), fetched only once superpowers are switched on. Before they were split out, everything was one 3.24 MB chunk (868 kB gzipped). The type declarations in `dist` total about 0.28 MB. The shading uses CSS `color-mix()`, which Electron's Chromium supports.

## Use it

```tsx
import { Maru, useAvatarEngine } from 'maru-kit';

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
      look={{ wear: settings.wear }}
      behavior={{ attention: settings.avatarLoudness }}
      perch={{
        home: composerRef,               // the composer element
        stack: panelStackRef,            // element whose children are the panels above it
        align: settings.avatarAlign,
        onAlignChange: saveAvatarAlign,  // the user dragged it somewhere new
      }}
      attentionTarget={approveButtonRef} // it looks between this and the user when blocked
      onSideChat={openSideChat}          // double-click, or Enter when focused
      onOpenMenu={openAvatarMenu}        // "More…" in the right-click menu
      actions={[{ id: 'hide', label: 'Hide', onSelect: hideAvatar }]}
    />
  );
}
```

### Without React in your app

`maru-kit/dom` draws the avatar inside any element of the page, and the application writes no React of its own:

```ts
import { mount } from 'maru-kit/dom';

const maru = mount(document.getElementById('avatar')!, { size: 'medium' });
maru.send({ type: 'message_sent' });
maru.say('Build passed');
maru.update({ palette: 'mint' });
maru.unmount();
```

`mount(container, options)` takes the component's props, except `engine`, and returns a handle:

| Member | What it does |
|---|---|
| `engine` | The `AvatarEngine` behind it |
| `send(event)` | The same as `engine.send(event)` |
| `say(text, options?)` | Says something over its head. `options` is a length in ms, or `{ ms?, emotion? }`; see "Saying something" |
| `hush()` | Takes away what it is saying |
| `update(props)` | Changes some props. Those not named keep their value; `undefined` goes back to the default |
| `unmount()` | Takes it off the page and stops its work. The engine is left as it is |

The options also take `engine`, an engine of your own to share, or `engineOptions`, for the engine `mount` makes. It throws a `TypeError` if the container is not an element. `react` and `react-dom` (18 or later) must still be installed, because the drawing is done by the React component. `mount` stores nothing: the `persistKey` option of `useAvatarEngine` is not there. To keep the avatar's inner life across sessions, save `handle.engine.getLife()` yourself and pass it back on the next start as `engineOptions: { life }`. [API.md](API.md#maru-kitdom) lists the types.

## Wiring it into a harness

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="media/states.png">
    <img src="https://raw.githubusercontent.com/sayantanroy47/maru/main/media/states.webp" alt="Six panels running at once: the avatar thinking under a thought cloud; working with a prop for each kind of tool call as electrons orbit it; stalled when nothing arrives; turned orange and pleading when it needs an answer; crushed with a bandage when a turn fails, then trying again; and celebrating in a party hat when a turn is done" width="100%">
  </picture>
</p>

**[API.md](API.md) documents every export**, all four entry points, with its signature, defaults and what it is for. **[INTEGRATION.md](INTEGRATION.md) is the step-by-step procedure**, written so an agent can follow it: survey the harness, write the bridge, mount the component, verify, with a symptom-to-cause table and a definition of done. What follows here is the summary.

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
| has a short status worth a glance (a finished command, a count) | `say {text, ms?}`; `hush` takes it away |

**Say what your tools are; nothing is guessed.** Declare each tool once, and the declaration is checked when it is made:

```ts
import { defineTools } from 'maru-kit/core';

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

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="media/feelings.png">
    <img src="https://raw.githubusercontent.com/sayantanroy47/maru/main/media/feelings.webp" alt="A grid of thirty avatars, each acting out one feeling, labelled in Japanese and English, from joy and laughter to sulking, exhaustion and panic, with a red spotlight moving from one to the next" width="100%">
  </picture>
</p>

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

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="media/perch.png">
    <img src="https://raw.githubusercontent.com/sayantanroy47/maru/main/media/perch.webp" alt="A mock agent window: as an approval panel and then a notification appear above the composer, the avatar hops up onto each; as they go it falls back down; then it is picked up with the mouse, thrown against the window edge and lands dizzy" width="100%">
  </picture>
</p>

Pass `perch` and the avatar renders in its own fixed layer on `document.body` and positions itself. Every frame it reads the rectangles of `home` (the composer), the direct children of `stack`, and any extra `ledges`, and stands on the topmost one under it. Until it is mounted it is drawn in place, so a perched avatar is safe to server-render.

- **A panel appears over it**: it crouches, hops up and lands with a squash and a puff of dust. A panel that grows from nothing is simply ridden up.
- **The panel goes away**: it hangs for an instant, then falls to the next ledge.
- **Something appears beside it**: it stays put and glances over, startled.
- **Idle**: it strolls along its ledge now and then (`behavior.roam`), and walks back to its spot when work starts or it falls asleep.
- **Dragged**: it hangs from the pointer. Dropped, it falls onto whatever ledge is below; thrown, it flies, bounces off the window's sides and lands dizzy. Wherever it lands becomes its new spot, reported through `onAlignChange`. Thrown out of the window, it drops back in from the top.
- **Reduced motion**: it moves to the right ledge without any travel.

Ledges narrower than the avatar, or less than 2 px tall, are ignored. The layer's `z-index` defaults to 40 (`perch.zIndex`).

Without `perch` it renders in place and you position it yourself; it then stays where you put it. Rings, props and symbols paint outside the `size` box either way.

The package knows nothing about the harness. `maru-kit/core` is the framework-free part (engine, animator, config) for a different renderer.

## The action menu

A right-click on the avatar (or the context-menu key, or Shift+F10, when it is focused) opens a small bubble just above its head, with a tail pointing down at it, like a notification. It is text only and deliberately plain: the page's own font, a quiet light or dark card that follows the page's `color-scheme`, a hairline border and a soft shadow. A choice, Escape, a click anywhere else or a window blur closes it. A scroll or a resize moves it along with the avatar, and it closes only when the avatar itself leaves the window. When it closes with focus inside it (Escape, a blur, or the avatar leaving the window), focus goes back to the avatar.

The host configures it in four ways: `actions` adds choices of its own (a list goes after the built-in ones; a function is given the built-in ones and returns the whole menu, so it can reorder, drop or replace them), `actionMenu={false}` turns the bubble off, and `onOpenMenu` opens a menu of its own. Its built-in items, and when each one appears, are these, in this order:

| Item | There when |
|---|---|
| Talk | you passed `conversation`; it reads "Talk" when idle, "Stop listening" while it listens and "Stop answer" while it thinks or speaks (see "Talking with it") |
| Open side chat | you passed `onSideChat` |
| Play a superpower | `interactive` is on, it is not in calm mode, and `behavior.superpowers` is on |
| yours | you passed `actions` |
| More… | you passed `onOpenMenu`; it is called with the click's position, for a native menu of your own |

```tsx
<Maru
  engine={avatar}
  onSideChat={openSideChat}
  onOpenMenu={openAvatarMenu}
  actions={[
    { id: 'hide', label: 'Hide', onSelect: hideAvatar },
    { id: 'settings', label: 'Settings…', onSelect: openSettings },
  ]}
/>
```

To reorder or drop the built-in items, pass a function instead of a list: `actions={(builtIn) => [...mine, ...builtIn.filter((a) => a.id !== 'chat')]}` (with a function, "More…" is given last when `onOpenMenu` is given, and you can move or drop it). It holds at most twelve. With only one item to show, a right-click simply does that one. `actionMenu={false}` turns it off: a right-click then goes to `onOpenMenu`, or asks for a superpower.

Its colours can be set from outside: `--maru-menu-bg`, `--maru-menu-fg`, `--maru-menu-muted` (disabled items), `--maru-menu-border`, `--maru-menu-hover` and `--maru-menu-focus` (the keyboard focus ring; the body colour by default).

To the keyboard and screen readers it is a menu: the first item takes focus when it was opened from the keyboard, the arrow keys, Home and End move through it, Enter chooses, Escape closes it and gives focus back to the avatar, and Tab leaves it. It drops below the avatar when there is no room above.

## Saying something

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="media/talk.png">
    <img src="https://raw.githubusercontent.com/sayantanroy47/maru/main/media/talk.webp" alt="Three panels: the avatar says three short lines with joy, nerves and pride; another listens to a spoken question with sound arcs, thinks, and speaks the answer as it streams; a third, with a soft body and a cape, wobbles at each poke and turns dizzy after four quick ones" width="100%">
  </picture>
</p>

The host can have the avatar say a few words over its head, in a small plain bubble just above it:

```ts
avatar.send({ type: 'say', text: 'Build passed' });
avatar.send({ type: 'say', text: '3 files changed', ms: 6000 });
avatar.send({ type: 'say', text: 'Tests passed', emotion: 'proud' });  // and act the feeling out as it speaks
avatar.send({ type: 'hush' });                       // take it away early
```

It is for a result worth a glance: tests passed, a build number, "3 files changed", a reminder. It is not for long text, and not for anything that needs an answer; that is `needs_input`.

- With `ms`, it stays that long (kept between 0.8 and 60 seconds). Without it, it stays as long as the text takes to read: 2.5 to 10 seconds, longer for more words.
- With `emotion`, it acts that feeling out as it speaks (the same feelings `express` takes, including one a pack registered). Without it, the avatar perks up. An unknown feeling name makes the whole event invalid: it is ignored and reported through `onInvalid`.
- The text is made one line and cut with an ellipsis past 140 characters (`MAX_SPEECH_CHARS`). A new one replaces the one before. Empty text is ignored.
- It is not a state: whatever the agent is doing carries on underneath. It counts as attention, so it wakes a sleeping avatar.
- A click on the bubble dismisses it. It hides while the action menu is open and while the avatar is out of view, and comes back when either ends, if the words are still there.
- With `announce` on, it is read out to screen readers as "<label> says: <text>" as it changes.
- The `speech` prop, or the "Shows messages" switch in the settings panel, turns the bubble off. The engine still carries the text.
- Its colours are `--maru-say-bg`, `--maru-say-fg` and `--maru-say-border`. Each falls back to the action menu's variable of the same kind, so a themed menu gets a matching bubble. The muted text of a bubble (what is heard, placeholders) is `--maru-say-muted`.

## Talking with it

The avatar neither hears nor thinks. A host that wants people to talk to it supplies two async functions: `listen`, which turns speech into words, and `answer`, which turns words into an answer. `createConversation` does everything in between. It keeps the phases in order, shows what is happening over the avatar's head, and makes sure that nothing going wrong (a microphone refused, a model that never replies, a person who starts again mid-answer) leaves the avatar stuck or showing an answer to an earlier question.

```ts
import { createAvatarEngine, createConversation } from 'maru-kit/core';
import { answerFromEndpoint, listenWithSpeechRecognition } from './talk'; // examples/talk.ts

const avatar = createAvatarEngine();
const talk = createConversation(avatar, {
  listen: listenWithSpeechRecognition({ lang: 'en-GB' }),
  answer: answerFromEndpoint('/api/ask'),
  onError: (error, during) => console.warn(`talk failed while ${during}`, error),
});

// A button of your own.
button.onclick = () => talk.toggle();
```

In React, pass the conversation to `<Maru>`. The action menu then gains "Talk", and what is heard and answered shows over the avatar:

```tsx
<Maru engine={avatar} conversation={talk} />
```

[examples/talk.ts](examples/talk.ts) has the two hooks used above, written for the browser: `listenWithSpeechRecognition` uses the browser's speech recognition (it reports the words as they are recognised, and the loudness of the voice unless `level: false`), and `answerFromEndpoint` posts the question and the exchanges before it to an endpoint of yours and shows the reply as it streams in. Either can be replaced on its own: a recogniser running in a worker, or a model in the same process. Copy the file and change what does not fit.

The two hooks are given these, and do these:

| Hook | It is given | It does |
|---|---|---|
| `listen(io)` | `signal`, aborted when the exchange is called off; `finish`, aborted when the user has finished speaking; `heard(text)`, for the words so far; `level(0 to 1)`, for the loudness | Opens the microphone. On `signal`, stops at once and lets go of the microphone. On `finish`, stops recording and resolves with what was heard (empty when nothing was said). |
| `answer(question, io)` | `signal`, aborted when the exchange is called off; `add(text)`, for more of the answer; `set(text)`, for the whole answer so far; `history`, the exchanges before this one | Sends the answer as it is generated, with `add` or `set`, or resolves with the whole text, or both. On `signal`, stops generating. It may also resolve with `{ text, emotion }`, to act a feeling out as the answer finishes. |

Each phase is one the avatar shows:

| Phase (`talk.phase`) | What the avatar is doing | What shows over its head |
|---|---|---|
| `listening` | Listening to the user | What has been heard so far, in a muted colour; "Listening…" until the first words |
| `thinking` | Working out an answer | Three dots |
| `speaking` | Giving the answer | The answer as it streams in. A finished answer stays as long as it takes to read (4 to 30 seconds), and a click on it takes it away |

Its behaviour, in the cases that matter:

- **Starting again.** `start()` (or `toggle()`) during an answer calls the old answer off. Its `signal` is aborted, and nothing of it is shown afterwards, even if the model sends more.
- **Calling it off.** `cancel()` or `toggle()` while listening or answering stops the exchange and shows nothing more of it. A click on the bubble, or Escape, does the same; a finished answer is simply dismissed.
- **Stopping for the answer.** `stop()` (or `toggle()` while listening) tells `listen` the user is done. The recogniser then has 8 seconds to hand its words over.
- **Timeouts.** `maxListenMs` (30 seconds) takes what has been heard once that much time has passed; `maxAnswerMs` (60 seconds) gives up on an answer that does not arrive, or stops moving, and the avatar shows that something went wrong. The engine has its own, as a second line of defence: `listenTimeoutMs` (15 seconds, counted from the last word or loudness) and `answerTimeoutMs` (30 seconds). A recogniser that is only quiet is kept alive by the conversation, so the engine does not give up on it.
- **Errors.** A hook that throws or rejects ends the exchange, the avatar shows that something went wrong, and `onError(error, during)` is told. `createConversation` never throws; a callback of yours that throws is logged and ignored.
- **Nothing said.** An empty utterance, or an empty answer, ends the exchange quietly.
- **History.** Finished exchanges are handed to `answer` as `history`, as many as `remember` keeps (8 by default; 0 keeps none). `talk.history` and `talk.forget()` read and clear them.
- **Typed questions.** `talk.ask(text)` answers a question that was typed, with no microphone; its promise resolves when the answer is complete or called off. Without a `listen` function, only `ask` works.
- **Long answers.** The bubble shows at most `MAX_ANSWER_CHARS` (600) characters. The host has the whole text: it is what `answer` resolved with, and `onTurn` is called with each finished exchange.
- **For the host's own UI.** `talk.subscribe(listener)` is told when the phase or the history changes; `talk.phase` reads the phase. `talk.dispose()` calls off whatever is going on and stops for good.

A host with its own pipeline can send the same events without `createConversation`: `listen_start`, `listen_level`, `heard`, `listen_end`, `answer_start`, `answer`, `answer_end` and `talk_end`, with one `id` on every event of an exchange (events that arrive late for an exchange that is over are ignored). The full list is in [API.md](API.md#talking-with-it).

## Props for your own tools

The six tool kinds each have a built-in prop. For a tool of your own you can draw one, say how it is held and how it moves, and name it when the tool starts:

```tsx
import { Maru, defineProps } from 'maru-kit';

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

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="media/pastimes.png">
    <img src="https://raw.githubusercontent.com/sayantanroy47/maru/main/media/pastimes.webp" alt="Six panels of pastimes and how they end: a paper plane that bonks it, bubble gum that floats it away, a music jam that ends in love, a game it rage-quits, coffee that scalds, and a horror film eaten with popcorn in the dark" width="100%">
  </picture>
</p>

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

**When.** One plays 15 to 20 minutes after the last, never the same one twice running. It plays only when nothing needs attention: while idle, or while waiting on work that has gone quiet for 20 seconds (it puts its tool down for the break). A pastime played while it is up does not put sleep off: half an hour with nobody about and it is asleep, pastimes or not (a pointer moving in the window is someone about, and keeps it up). If one comes due while it sleeps, it wakes itself a minute early, comes round, plays it, and stays up for another `sleepAfterMs` (half an hour) after it. One that comes due just as it drops off, within the first two minutes of a nap, is missed and not woken for. It wakes itself like this for an hour after anyone was last about (an agent event, typing, the pointer; `pastimeWakeMs`), then sleeps on until someone is back, so an unattended screen goes still and stays still all night. It never wakes against a `sleep` request. Anything real, such as a message, tool output, a request for input or a poke, puts a pastime away at once, without the feeling. It never plays in calm mode or with reduced motion.

**Which.** What it reaches for depends on the hour and on how it is (see "Its inner life"): coffee, a stretch and its teeth in the morning; noodles at lunch; stargazing only after dark; a stress ball or meditation when it is wound up; a nap or coffee when it is worn out; dancing and juggling when it is happy. Wound up, more goes wrong; in good spirits, more goes right.

| `behavior` field | Default | What it does |
|---|---|---|
| `pastimes` | `true` | Play them at all |
| `pastimeEveryMs` | `900000` | Shortest wait between two |
| `pastimeWakeMs` | `3600000` | When one is due while it naps, it wakes itself up for it and dozes off again, for this long after anyone was last about (an agent event, typing, the pointer). 0: never, so a quiet spell is all sleep |
| `pastimeJitterMs` | `300000` | Up to this much more, at random |
| `pastimeKinds` | all `true` | Which may be picked, for example `{ sneeze: false }` |
| `pastimeFeelings` | `true` | Versions, moods and feeling endings. Off, each always goes well and plays plainly |

`avatar.send({ type: 'pastime', name: 'coffee', version: 'hot' })` plays one now (it wakes for it). `name`, `version`, `mood` and `feeling` are each picked for you when left out. The root element carries `data-pastime` while one plays.

## Its inner life

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="media/day.png">
    <img src="https://raw.githubusercontent.com/sayantanroy47/maru/main/media/day.webp" alt="One avatar through a day, with a clock and three gauges for spirits, stress and tiredness: it says good morning, is pleased by a good turn, is crushed and in tears by two failed ones as stress rises, yawns through a tired evening, and falls asleep in a nightcap under the moon" width="100%">
  </picture>
</p>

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
| `superpowers` | `false` | Perform a special move when asked (Alt+click, "Play a superpower" in the right-click menu, or a `superpower` event). Never by itself |
| `superpowerStage` | `110` | The avatar size, in pixels, the moves are framed for. On a smaller avatar a wide shot keeps the avatar its own size instead of shrinking it; 0 plays every shot exactly as written |
| `superpowerWear` | `'costume'` | What it wears while a superpower plays: `costume` (its own clothes go in a puff and it wears what the move dresses it in, or nothing when the move has no costume), `bare` (its clothes come off and nothing goes on) or `own` (it keeps its own clothes on). Its own clothes come back when the move ends |
| `sleepStyle` | `'signature'` | How it sleeps in what it wears: `plain` (a nightcap in place of the hat, nothing else changes), `settled` (every piece settles in its own way) or `signature` (as settled, and eight outfits sleep in a way of their own). See [Asleep in its clothes](#asleep-in-its-clothes) |

## Superpowers

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="media/superpowers.png">
    <img src="https://raw.githubusercontent.com/sayantanroy47/maru/main/media/superpowers.webp" alt="The avatar powers up in a golden aura, then performs three special moves back to back: a charged palm beam, a domain of a fanged shrine with slicing cuts, and a gathered energy sphere thrown at a boulder" width="100%">
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="media/roulette.png">
    <img src="https://raw.githubusercontent.com/sayantanroy47/maru/main/media/roulette.webp" alt="Eight manga panels, each with an avatar performing a different special move at the same time: fire from a finger snap, a long-haired golden ascension, a red sphere, a spirit wave, frost and flame, a purple wave cannon, a mirror-step merge and a void realm" width="100%">
  </picture>
</p>

Pure entertainment, off by default. Switch on `behavior.superpowers` (the **Superpowers** switch in the settings panel) and a right-click or Alt+click makes it perform a special move: about eight seconds of full manga staging, with a long wind-up, a held beat, an impact frame, lettering and an aftermath. Each one is a homage to a kind of moment anyone who watches action anime will know, performed by a small round thing that takes it entirely seriously.

There is nothing to earn and nothing to unlock. Asking plays one at random, and none comes round again until every one has played. Asking again while one is playing does not cut it off mid-frame: the one playing ends and fades out, about a fifth of a second, and then the one asked for begins, with the camera gliding from one framing to the next. Only the latest request is kept.

**Loaded when wanted.** The moves and their drawings are not in the base library. The first time an avatar with `behavior.superpowers` on is drawn, they are fetched as a separate chunk, and a request made while they are on their way waits for them, for up to 15 seconds. To have them ready earlier, call `loadSuperpowers()` when the setting is switched on. To carry them in your own bundle from the start instead, import `SUPERPOWER_LIBRARY` from `maru-kit/superpowers` and call `registerSuperpowers(SUPERPOWER_LIBRARY)`; a bundler that cannot split code, or an offline app, is the usual reason. Until they are loaded, `SUPERPOWERS` and `SUPERPOWER_NAMES` are empty and `superpowerTitle(id)` returns the id.

| Id | Title | What it does |
|---|---|---|
| `goldenTransformation` | Golden Transformation | Strains, fists clenched, while rubble lifts off the ground; roars; stands transformed in a blaze of gold with a crown of upright spikes |
| `chargedPalmBeam` | Charged Palm Beam | Cups a growing ball of light at its hip through four slow beats, then thrusts both palms forward and fires a beam off the edge of the screen |
| `gatheredEnergySphere` | Gathered Energy Sphere | Arms straight up, motes of light drifting in from everywhere to a sphere bigger than itself, which it heaves away |
| `mirrorStepMerge` | Mirror-Step Merge | Splits in two; the pair shuffle together in mirrored steps, touch fingertips, and merge into one bigger, prouder self |
| `twoFingerTeleport` | Two-Finger Teleport | Two fingers to its forehead, and it is gone: there, then there, then home again |
| `powerLevelReadout` | Power Level Readout | An eyepiece reads a number that climbs, and climbs, and bursts |
| `twinOrbMerge` | Twin Orb Merge | A blue orb in one hand, a red in the other; brought together into a violet one, held pinched, and flicked away to carve a groove along the ledge |
| `voidRealmShatter` | Void Realm Shatter | A hand sign, a quiet word, and a starry void swells out around it with a vast pale eye; then the void cracks and falls away |
| `darkLightningPunches` | Dark Lightning Punches | A punch that lands so exactly the frame turns black and red for an instant. Its fist stings afterwards |
| `leanFormDash` | Lean Form Dash | Round and steaming in glasses; a burst of steam and it stands tall, lean and fast; one bite of a bun and it is round again |
| `shopCounterShowdown` | Shop Counter Showdown | Unwraps a sweet. A shot rings out; only its eyes move; it spits the sweet and knocks the bullet out of the air |
| `waveCrestBladeSlash` | Wave-Crest Blade Slash | A long breath, then one flat cut that trails a rolling woodblock wave; the boulder beside it slides apart a beat later |
| `sleepwalkLightningDash` | Sleepwalk Lightning Dash | Nods off with a bubble at its nose, sinks into a crouch still asleep, and is suddenly past the post with a line of lightning behind it. The post falls in two as the blade clicks home, and it wakes up confused |
| `flamingCircleSweep` | Flaming Circle Sweep | A black blade heats to red and sweeps a ring of fire round it while a sun blazes up behind |
| `twinBladeTuskCharge` | Twin-Blade Tusk Charge | A boar mask drops onto it, two saw-toothed swords spring out, and it charges head first into a tree |
| `giantOverTheWall` | Giant Over the Wall | Lightning, steam, a great wall. A huge red hand hooks over the top, and something enormous looks over at the tiny people below |
| `grapplingGearSwing` | Grappling Gear Swing | Wires shoot out and bite; it swings across on them and spins like a top inside a ring of blade light |
| `clapGroundSpikes` | Clap Ground Spikes | Claps, slaps both palms to the ground, and a stone fist rises on a crackle of blue light. A pebble drops off it and bonks it |
| `fingerSnapFireBlast` | Finger-Snap Fire Blast | A snap of a gloved hand, a line of fire, an explosion. Then a rain cloud drifts over and the next snap fizzles |
| `awakenedFangBlade` | Awakened Fang Blade | A battered old sword throbs and becomes a huge fang of a blade; one swing sends golden streaks tearing along the ground |
| `commandWordSlam` | Command Word Slam | Dog ears and a string of beads. The beads glow, it is slammed flat on its face, and it gets up grumbling |
| `spiralDrillBeam` | Spiral Drill Beam | Two fingers to its brow through a long crackling charge, then a thin beam with a corkscrew round it drills a neat hole through a boulder. It peers through the hole |
| `spinningDiscThrow` | Spinning Disc Throw | One hand straight up; a flat disc spins up over the palm, whirring; thrown, it passes through a tree, and the top slides off a moment later |
| `silverEyedDodge` | Silver-Eyed Dodge | Silver eyes and a shimmering aura; it dodges everything thrown at it by the smallest lean, without looking, then stops a rock with one fingertip |
| `blindingLightFlash` | Blinding Light Flash | Hands spread beside its face, and a white-out. The bystander reels; so does it, having kept its own eyes open |
| `wishGrantingDragon` | Wish-Granting Dragon | Seven starred balls pulse together, the sky darkens, and a long green dragon winds up over its head. It wishes for a cookie |
| `lightningBoltShift` | Lightning Bolt Shift | Bites its hand; a bolt strikes; a shaggy giant of itself roars out of the steam. It pops out of the back of the giant's neck, dizzy |
| `fistToHeartSalute` | Fist-to-Heart Salute | Fist struck to its heart in a streaming green cloak, feathers blowing past, and one tear |
| `sharedPotatoPunishment` | Shared Potato Punishment | Eating a potato in the ranks. A huge shadow; a long silence; it offers a very small "half". Laps until sunset |
| `emptyArmourKitten` | Empty Armour Kitten | A great suit of armour whistles innocently until the chest door creaks open and a kitten looks out |
| `shortFuseEruption` | Short-Fuse Eruption | A tag saying "small" points down at it. It freezes, then erupts. Afterwards it measures itself, on tiptoe |
| `shadowWolfPair` | Shadow Wolf Pair | A dog's head in shadow puppetry; the shadow spreads into a pool; two hounds rise out of it and howl. One licks it flat |
| `preciseStoneCut` | Precise Stone Cut | Deadpan, a line ticked into tenths and lit at seven to three, one unhurried stroke. Then its watch beeps, and overtime begins |
| `spokenStopCommand` | Spoken Stop Command | Unzips a high collar and says one word; the hopping dummy freezes in mid-air. Then a cough, and throat medicine |
| `bankedRifleShot` | Banked Rifle Shot | A parrot on its head and a shot aimed the wrong way, banked off a sign, a pan and a bell to knock a can off a post behind it |
| `sparklingMusclePose` | Sparkling Muscle Pose | The shirt bursts; three bodybuilder poses on enormous arms, in pink sparkles; then it is overcome and weeps |
| `palmWindVortex` | Palm Wind Vortex | Draws the beads off its bound hand and opens a void in the palm that drags in leaves, a dummy and the lettering, until a wasp comes near |
| `purifyingLightArrow` | Purifying Light Arrow | A longbow taller than itself, light gathering on the arrowhead, and an arrow of pink-white light that bursts a dark cloud |
| `giantBoneBoomerang` | Giant Bone Boomerang | Hurls a boomerang bigger than itself, shades its eyes and waits, and catches it on the way back, skidding |
| `flamingManeCharge` | Flaming Mane Charge | A flame-hemmed cloak, fire spiralling up, gone as a comet and back again; then a boxed lunch, and a shout at every bite |
| `bambooMouthedKick` | Bamboo-Mouthed Kick | Hops into a wooden box. Pink eyes peer out; it climbs out tiny with a bamboo tube, grows, and lands a kick in pink fire |
| `goldenCloudRide` | Golden Cloud Ride | Yells at the sky, and a golden cloud swoops down to carry it off; it knocks the top off a far rock spire with a red staff, then waves after the cloud, a little dizzy |
| `sproutBurstCrater` | Sprout-Burst Crater | Turns its back on a flattened sprout, which wakes, clamps on to its head and bursts; it lies curled in a smoking crater, then sits up dazed with stars round its head |
| `goldenBlastVolley` | Golden Blast Volley | Fires a volley of golden blasts at a far boulder, faster and faster, then one last blast from both hands; the smoke clears on an unscathed boulder, and its face falls |
| `fourCloneSquadPose` | Four-Clone Squad Pose | Four smaller copies of it somersault in and strike poses, the tallest leaping to the centre in a sunburst; then the smallest tips over and the whole tableau falls like dominoes, one left standing |
| `cloudSealingWhirlwind` | Cloud-Sealing Whirlwind | Whirls a sneering dark cloud into a funnel with both palms and drags it down into a rice cooker; then it slaps a paper seal on the lid and sits on it, arms folded |
| `crimsonPowerUpRush` | Crimson Power-Up Rush | Powers up through three red surges, each bigger, until a crimson aura shatters a far rock with one punch; then everything aches, and it shuffles home stiff as a board, creaking |
| `fingerGunBlast` | Finger Gun Blast | Aims with a finger-gun and charges a ball of blue-white light at its fingertip, then fires a bolt as big as itself that blows a far boulder apart; it blows on its smoking finger |
| `constellationPunchFlurry` | Constellation Punch Flurry | Traces a constellation across the sky, its stars streaming down into its fist; then a flurry of punches sends shooting stars hammering a dummy into the air; one last star drops at its feet |
| `hundredJabFlurry` | Hundred Jab Flurry | Lands a hundred jabs on a boulder, each leaving a glowing point, then walks calmly away; the points flare one by one and the rock bursts from inside; a last pebble bonks its head |
| `blackPowerCrescentSlash` | Black Power Crescent Slash | Swings a sword taller than itself, looses a crescent of black power that tears across the ground and splits a far spire down the middle; then the blade's weight nearly topples it |
| `bladeUnleashingTransformation` | Blade Unleashing Transformation | Vanishes in a whirlwind and returns in a long black coat lined in red, with a slim blade; a thin cut splits a falling leaf, then it trips on its too-long hem and falls flat |
| `giantRedSphereBlast` | Giant Red Sphere Blast | Chants with palms apart, gathering a sphere of red light; a beam blasts a far hill into a smoking hollow, then it throws up a V for victory and deflates, out of magic |
| `nineStrikeBladeDash` | Nine-Strike Blade Dash | Draws a sword in a blur and lands nine strikes on a straw dummy at once, eight like spokes and one through the middle; it sheathes with a click and wobbles home, swirly-eyed |
| `cloneBuiltWindSphere` | Clone-Built Wind Sphere | Spins a ball of wind between its palms with a copy's help, then drives it into a far boulder, grinding a spiral into the stone until it bursts; its eyes spin as it staggers home |
| `crowdOfCopies` | Crowd of Copies | Puffs into a crowd of copies of itself, rows of them off both edges; they all hop into the same sign at once, then the copies pop one after another until it stands alone, pleased |
| `handHeldLightningRush` | Hand-Held Lightning Rush | Crouches with lightning crackling in one hand and sprints, dragging a trench of lightning behind it to drive the hand into a far boulder; the rock splits in two, and its hand tingles, smoking |
| `logStandInSwap` | Log Stand-In Swap | A thrown ball hits its cheek, and a puff leaves a stubby log with a startled face where it stood; it turns up far off, arms folded and smug, and strolls back |
| `armsBackSprint` | Arms-Back Sprint | Leans into a run with both arms flung straight back, blurring off the edge; it tears through a wood, then comes skidding back in the same pose and holds it, deadly serious |
| `mirrorSightEyes` | Mirror-Sight Eyes | Its eyes turn red with whirling comma marks; it copies a rival's three hand signs at the same instant, mirrored and shouting the same words, leaving the rival gaping; then it rubs its aching eyes |
| `giantToadSummon` | Giant Toad Summon | Bites its thumb and slaps a palm to the ledge, summoning an enormous orange toad in a blue jacket; the toad rolls its eyes and vanishes, and it drops the long way down, dizzy |
| `ankleWeightsDrop` | Ankle Weights Drop | Unstraps two weights from its ankles and drops them off a pillar, each landing like a meteor; then a blur, and it is back on the ledge, cool, squinting as its own wind catches up |
| `rockPaperScissorsPunch` | Rock-Paper-Scissors Punch | Chants rock-paper-scissors with its fist charging gold, each call winding it back further; on rock, it lunges and punches a far boulder into pieces, then shakes out its stinging fist and hops home |
| `lightningSpeedBlink` | Lightning Speed Blink | Crackles white-blue, then a blue spark carries it to a dummy and back, afterimages arriving late; the dummy is knocked flying, smoking, and a last static zap makes it jump |
| `giantSpiritPalm` | Giant Spirit Palm | Bows, palms together, as a golden figure ten times its height rises; its hand slams down on a far boulder, leaving a great handprint in the ground; it bows again and peeks one eye open |
| `stretchingArmPunch` | Stretching Arm Punch | Stretches one arm far back like rubber, then the fist streaks across and sends a dummy spinning into the sky; the arm snaps home, bouncing it about, and it laughs off the daze |
| `steamPumpedDash` | Steam-Pumped Dash | Pumps up in a crouch, flushing pink and steaming, then a pink jet carries it past three straw dummies; its blows land one after another, sending them flying, and it whistles steam from its head |
| `inflatedGiantFist` | Inflated Giant Fist | Blows its fist up to several times its size, then hoists it and swings it across; the pillar bursts, the air hisses out, and it shrinks to a squeaking tiny thing until it pops back |
| `cartoonTransformation` | Cartoon Transformation | Hears its heartbeat as a festive drum and turns white, hair like flame, eyes boing out on springs; it swings a bolt of lightning like a stick, tosses it away, and the white drains out |
| `threeBladeSlash` | Three-Blade Slash | Grips a blade in each hand and one in its teeth, cutting a boulder in three lines of light; it slides apart in four slices, and it sets off the wrong way and sheepishly comes back |
| `dreadPressureWave` | Dread Pressure Wave | Stares, red-black lightning crawling round it; a wave of pressure rolls out and topples the onlookers like dominoes, one trembling survivor left; then it looks at what it has done and sweats |
| `blackCrossFarewell` | Black Cross Farewell | Copies of it line up, each raising an arm with a bandage that unwinds to show a black cross; one tear is blown sideways, and it turns round, eyes wet, with a small smile |
| `frozenTimeBladeVolley` | Frozen Time Blade Volley | Freezes the world in a sphere of negative colour, throwing knives that hang in mid-air round a dummy, then straightens one crooked blade; the colour snaps back and every knife lands at once |
| `contortedFashionPose` | Contorted Fashion Pose | Snaps into a contorted pose, leaning back wrong, one hand splayed over an eye glaring between the fingers; a second pose follows, one arm pointing at the rival, and its back gives a crick |
| `spiritFistFlurry` | Spirit Fist Flurry | Summons a towering violet spirit from its back, which throws a blur of dozens of punches at a boulder, then one huge last punch bursts it apart; it blows on its pointing finger |
| `freezeFrameCliffhanger` | Freeze-Frame Cliffhanger | Strolls humming under a sill where a flowerpot teeters; the pot falls and it trips, hangs in mid-air for a beat, then lands on its bottom with the pot right way up on its head |
| `singlePlainPunch` | Single Plain Punch | Throws one ordinary punch at a glowering crag; it bursts, and the blast splits the rain cloud to open a lane of sunshine, in which it stands, sighing, disappointed, before plodding home |
| `deflatingBlankFace` | Deflating Blank Face | A rival rants at it in bubbles of scribble until the words fill the sky, then runs out of breath; it answers with one tiny two-letter word, and the rival deflates and topples over |
| `hundredPercentBurst` | Hundred Percent Burst | Takes stone after stone under a deadpan fringe while a counter climbs to 99; at 100 a column of light blasts up, lifting every rock for a hundred paces, then it sags, spent, at 1% |
| `greenStormPunch` | Green Storm Punch | Charges its fist in green lightning, then a punch sends a wind cone tearing across to burst a far boulder; the updraft wheels clouds into a rainstorm, and its fist goes purple and sore |
| `frostAndFlameHalves` | Frost and Flame Halves | Frost creeps up one side and flame up the other; it stamps, and a glacier erupts in a row of crags, fire sweeps across, and a steam cloud swallows it, from which it sneezes |
| `pullCordSawCharge` | Pull-Cord Saw Charge | Yanks a starter cord, and only smoke comes out, until saws sprout from its head and forearms; it saws through a log twice its height, then hops home as the saws wind down |
| `shadowKnightArmy` | Shadow Knight Army | Its shadow spreads into a pool, and two ranks of shadow knights climb out, blue-eyed; they kneel as one, all but the last, a beat late, then sink back into the shadow |
| `levelUpChoicePanel` | Level-Up Choice Panel | A blue panel pops up; it reads, taps one of two choices, and a ring of light runs up its body with a floating +1; it checks itself over and gives a small, pleased hop |
| `bloomingMeadowStaff` | Blooming Meadow Staff | Taps a long red staff on the ground, and a meadow blooms in white, pale blue, pink and yellow, petals lifting on the breeze; a petal lands on its face, and it sneezes them loose |
| `petrifiedThenFreed` | Petrified Then Freed | Caught by a green wall of light and turned to grey stone, it waits out the years while moss creeps up; a single drop cracks the shell, and it bursts out with a shout |
| `endlessSwordField` | Endless Sword Field | Chants in a red coat, and the world becomes a dusky plain bristling with swords; swords rain down round it, then the world snaps back, leaving one sword, tucked behind its back as it whistles |
| `goldenLightSwordSlam` | Golden Light Sword Slam | Lifts a silver sword overhead until it blazes with gold; it brings it down, and a wave of light ploughs across the ground to blast a far crag, leaving it winded, its stomach growling |
| `starShapedBladeFlurry` | Star-Shaped Blade Flurry | Dashes at a dummy with two swords in a blur of sixteen blows; five strokes hang in the air as a five-pointed star, then a great cross finishes it, shattering into glassy shards |
| `redThreadTransformation` | Red Thread Transformation | Tugs a red tab, and red threads whip round until a black band with an eye-shaped mark snaps round its middle, giant shears in its hand; then it squeezes, and the band unravels |
| `onceADayFireBlast` | Once-a-Day Fire Blast | Chants under a darkening sky, stacking magic circles, then casts one huge spell at the horizon: a dome of fire and a mushroom of smoke; spent, it topples flat and says one small, satisfied word |
| `rewindReset` | Rewind Reset | A flowerpot flattens it under a window, then time winds backwards and it remembers, dodges the pot and wipes its brow, pleased; then a second pot lands on its head |
| `cyberReflexDash` | Cyber Reflex Dash | Tosses a can and the world all but stops; it dashes a loop through the frozen rain, snatching the can and leaving copies in neon; then the world restarts, and it opens the can, overheated |
| `fireJetKick` | Fire Jet Kick | Rockets straight up on fire from its soles, then kicks a sheet of flame across the ground into a straw dummy; it drops back beside the scorched footprints, hopping on a burnt foot, still grinning |
| `franticCleaningSweep` | Frantic Cleaning Sweep | Sweeps a dusty room in a kerchief and face-cloth, scrubs the window and itself, then finds one speck on the shelf and wipes it clean; it sips tea from a cup dangled by its rim |
| `stoneScatterKick` | Stone-Scatter Kick | Crushes a boulder to gravel and hurls it in a fan across a field, knocking a row of trees flat; then, steaming, it pushes a pair of small round glasses up its nose |
| `nightMotorbikeSlide` | Night Motorbike Slide | Vanishes, then a red motorbike slides broadside down the night road, sparks flying from its foot; it rocks to a stop with a cool, level stare, though the foot turns out to be rather hot |
| `rocketFistPunch` | Rocket Fist Punch | Fires an iron fist from its side on a roaring flame, smashing a far boulder to pieces; it stares at its empty wrist, then the fist comes sheepishly back, steering by puffs, and clicks home |
| `jetFoldTransformation` | Jet Fold Transformation | Dives in as a jet, hovers on jets from its feet, then clanks into a robot; its shoulder pods loose a swarm of missiles that corkscrew into a knot and burst three far drones |
| `mechAwakeningLightBlade` | Mech Awakening Light Blade | Wakes in a dark hangar, eyes flashing green, and draws a hilt over its shoulder; a pink blade hums out and cuts a post, its top sliding off; then it powers down with steam |
| `tripleSpeedDash` | Triple Speed Dash | A horn rises and its eyes glow pink; then it dashes the ledge and back three times while a plain copy manages one lap, and it is there when the copy sits down, puffed out |
| `steepledHandsAtDesk` | Steepled Hands at Desk | Sits behind a desk, white-gloved hands laced before its mouth and tinted glasses hiding its eyes; it says nothing for a long time, then a tiny smirk shows, and the lights come up |
| `restrainedBeastPounce` | Restrained Beast Pounce | Slumped in restraints, it wakes with a roar, bursts free and pounces across the ground to split a boulder; it howls on top of the rock, then calms down and sheepishly hops home |
| `octagonBarrierBlock` | Octagon Barrier Block | A boulder hurled at it stops dead against an invisible barrier of orange octagons that rings like glass; it knocks on the air to check, and the third time the barrier bonks it back |
| `applauseRingEnding` | Applause Ring Ending | Alone in the dark, it sees the dark shatter into a blue sky, with a ring of little figures clapping and calling out congratulations; it blushes, says thank you, and they clap on |
| `skyPiercingDrill` | Sky-Piercing Drill | Cocky in red shades, it points a finger at the sky; a green spiral drill grows until it towers over it, and it rides it up, tearing a hole through clouds, then falls back flat |
| `armsFoldedRisingPose` | Arms-Folded Rising Pose | Rises from a ship's hatch in a storm, arms folded and red cape snapping, holding a heroic pose; then the wind drops, the cape flops, and it glances back at the cape |
| `threeMachineCombine` | Three-Machine Combine | Three machines, yellow, blue and red, dive in and lock on to it with sparks; a sword appears in its hand, and it raises it high, then the parts clatter off and it hops out |
| `rocketBootHover` | Rocket Boot Hover | Two hair points spring up and red boots snap on; it lifts off, flies a loop across the sky, and hovers back, pleased, until the jets cough out and it drops |
| `glassCloakFade` | Glass Cloak Fade | Turns to glass on a tower roof and drops down the face of the tower into the city lights; then it hauls itself back over the edge, a little pink, with a bead of sweat |
| `wireframeScan` | Wireframe Scan | Cables click into the back of its head; it fades to a ghost under a green outline, then its eyes snap open and the cables yank away, and a stray symbol drops on it |
| `fingerGunFarewell` | Finger-Gun Farewell | On the stairs before dawn, it lifts a finger gun, says one soft word, and tips over; a star over the window twinkles and goes out, then one eye opens to see if anyone saw |
| `rainyBusStopUmbrella` | Rainy Bus Stop Umbrella | Opens an umbrella under a street lamp beside a huge soft grey friend; rain drips from the trees, and they jump to shake more down, roaring with joy while the friend gets drenched |
| `growingSproutDance` | Growing Sprout Dance | Heaves itself up on its toes with an umbrella over the rows, sprouting seedlings each time; on the third heave an enormous tree shoots up, then vanishes, leaving one little sprout it is pleased with |
| `forestSpiritHeadRattle` | Forest Spirit Head Rattle | Among pale spirits in a forest, it clicks its head round with a rattle; the answer runs through the crowd, the furthest one late, then all vanish, and a tiny one clicks on its head |
| `goldOfferingRefusal` | Gold Offering Refusal | A pale-masked shadow comes to it and offers gold from cupped hands; it shakes its head, no thank you, and the gold spills and crumbles into dirt as the shadow fades |
| `broomFlightRide` | Broom Flight Ride | Lurches off on a broom with a red bow and a black cat aboard, crashing through trees before soaring past the moon; it comes down fast, rolls, and the cat lands on top of it |
| `walkingIronFortress` | Walking Iron Fortress | Iron plates clank up round it into a ramshackle house, which strides on four thin bird legs over the hills, chimneys huffing; it sits down with a thump, and one sooty cough puffs out |
| `waveRidingRun` | Wave-Riding Run | Rides a great indigo fish-wave through a storm, leaping from fish to fish; it waves to a car on the cliff road, then the fish dives and it drops into the sea, soaked |
| `digitalPixelGiant` | Digital Pixel Giant | Glitches into a digital grid and swallows a stream of icons, growing and reddening until it towers over all; then a fist shockwave stops the countdown, the icons fly home, and it shrinks back scrambled |
| `fullCupMountainDrift` | Full-Cup Mountain Drift | Becomes a white hatchback with a cup of water in the holder, and drifts round a mountain hairpin without spilling a drop; it parks perfectly, then the handbrake slops the water over the side |
| `rimRattlingDunk` | Rim-Rattling Dunk | Runs up and leaps, palms the ball and slams it down through the hoop, then hangs from the bent rim, grinning; the rim sags a little further as it drops |
| `burningVolleyShot` | Burning Volley Shot | Winds up a kick until the boot is behind its head; then the flaming ball climbs a high arc and dives into the top of the goal, and it topples onto its seat, pleased |
| `wingedQuickSpike` | Winged Quick Spike | Launches above the net, black wings spread at the top; eyes shut in blind trust, it smashes the set ball into a booming line of light, then lands, roaring, a feather shaken off its head |
| `glowingEyeDribble` | Glowing Eye Dribble | Its eye ignites red and draws one long streak through three defenders, low, over and round, with a pull-up jumper clean through the net; then it is spent, steaming, and the defenders topple |
| `figureEightHookCombo` | Figure-Eight Hook Combo | Weaves side to side in a figure of eight until it blurs, hooking the bag from each side; the last hook flings the bag high, and it wobbles back, seeing stars |
| `kickingTennisServe` | Kicking Tennis Serve | Tosses the ball, drops a racket behind its back; the serve corkscrews over the net and kicks up at the receiver's face, and its smash digs a smoking crater, blowing the receiver over |
| `glitterIceSpin` | Glitter Ice Spin | Glides into a spotlit spin on ice, a camel first, then hands drawn in until it blurs; a four-turn jump lands on one foot; a rose drops onto its head, and it blushes |
| `fiercePenWriting` | Fierce Pen Writing | Writes in a black notebook in four wild strokes, grinning, with its pen flung aloft; then it turns the page round to show a biscuit it has conjured on the page |
| `dramaticCrispBite` | Dramatic Crisp Bite | Reading, it lifts a crisp beside its face as if it mattered most; then crunches it with a sound like thunder, the crisp bursting into glitter, and goes straight back to its book |
| `sugarCubeTowerThinking` | Sugar-Cube Tower Thinking | Perches on a chair, knees to its chin, and stacks sugar cubes into a tower, then drops the whole tower into a teacup, plop after plop, and sips, perfectly content |
| `dramaticDeductionPoint` | Dramatic Deduction Point | Thinks with a hand at its chin, then its glasses flash white; it points straight at a figure in the shadows across the room, which flinches, and it pushes its glasses up its nose |
| `redEyeMindCommand` | Red-Eye Mind Command | Flings its red-lined cape wide and throws a hand at a bystander, its bared eye glowing red; the bystander hops three times on command, then the commander laughs and ends with a cough |
| `smugGrinToShock` | Smug Grin to Shock | Reads someone's scribbled thought bubble, then goes smug, a sly grin and a snicker; a second, alarming thought drops the smugness into wide-eyed shock and a little jump |
| `boredTelekineticFloat` | Bored Telekinetic Float | Floats a little way off the ground behind green-tinted glasses, unimpressed; a glance rights a toppling pot, lifts a paper plane, and stops a falling book a hand's breadth overhead, then it sinks back down |
| `fiveCopyFinaleDance` | Five-Copy Finale Dance | Dances with four small copies of itself in a line, through points, hip sways and a jump, ending with one finger to the sky and a wink; it holds the pose a beat too long |
| `pomPomCheerRoutine` | Pom-Pom Cheer Routine | Shakes pom-poms over its head through a run of cheer moves: step-touches with the poms punched up and out, arm pumps, a spin, a V, and a kick pose with a wink |
| `idolRibbonDance` | Idol Ribbon Dance | Sways and hops in a soft idol routine, a big black ribbon in its hair; a deep bow knocks the ribbon off, and it catches it and pops it back on, a little embarrassed |
| `panicMeltdown` | Panic Meltdown | Caught in a spotlight, it breaks down like a bad signal, melts into a puddle, reforms as a jerkily twitching clay figure, then peeks out of a cardboard fruit box and pulls itself together |
| `rosePetalWelcomeBow` | Rose Petal Welcome Bow | Doors swing open on a gust of rose petals; it poses with a red rose and bows, hand on heart, then a bare bulb drops over its head and switches on for no reason |
| `deliciousOmeletteBurst` | Delicious Omelette Burst | Eats a spoonful of omelette and freezes, wide-eyed, for two heartbeats; then it erupts in golden rays and flowers, a wave sweeps it off its feet, and it drifts down, blissful and flushed |
| `coldSplashSwap` | Cold Splash Swap | A bucket of cold water turns it into a small panda, which holds up a startled sign; a kettle of hot water changes it back, and it sneezes, steaming gently |
| `clapPositionSwap` | Clap Position Swap | Claps and swaps places with a training dummy, then swaps again with a tossed stone, and again, faster, until it is home with no idea where it is; one last feint, and it checks, relieved |
| `shadowRabbitFlood` | Shadow Rabbit Flood | Laces its hands into a rabbit shadow, and a flood of white rabbits pours out to swallow it; it slips away under cover, and a last rabbit hops off its head into the dark |
| `hammerAndNailBarrage` | Hammer-and-Nail Barrage | Swings a hammer to fire three glowing nails like bullets into a far boulder; then blue energy bursts out of every nail, the boulder splits in two, and it blows on the hammer, proud |
| `inkMarkedTransformation` | Ink-Marked Transformation | Gulps down a foul shrivelled thing, and black ink marks creep across its face as its eyes turn red; it fights back, and a mouth opening on its cheek cackles, so it slaps the cheek |
| `rapidFaceSwap` | Rapid Face Swap | Rips off faces one after another, a workman then a gentleman, to reach itself; a folding tool flicks out a blade, a saw, and finally a little spoon, which it sheepishly folds away |
| `chopstickBulletCatch` | Chopstick Bullet Catch | Eats noodles calmly behind round glasses while a bullet creeps through the air; at the last instant it plucks it from midair with chopsticks, drops it in an ashtray, and returns to its noodles |
| `knowledgeGateOpening` | Knowledge Gate Opening | Stands before a vast stone door, which opens on a dark void with a great calm eye; black ribbon arms haul it in, symbols pour into its head, and it is thrown back out, dazed |
| `hexagonShieldWall` | Hexagon Shield Wall | Seals itself in a glossy black-blue shell of red hexagons; a boulder bursts on it, a sword snaps on its head; then an itch it cannot reach makes the shell flake off |
| `wrenchBonkScolding` | Wrench Bonk Scolding | Flexes its dented steel arm proudly; a wrench spins across to bonk its head, then it sits meekly to be scolded and repaired, dents popping out, and a bolt bounces away |
| `clawedCrescentLeap` | Clawed Crescent Leap | Leaps high and dives, claws going through a far boulder in a white flash; it lands well beyond, back to the rock, and as the boulder slides apart it shakes out a stinging hand |
| `leafTransformationTrick` | Leaf Transformation Trick | Sets a leaf on its head and makes a sign; it pops into a pink balloon, a spinning top, a stone statue, each with its fox tail showing, then is itself again, sheepish |
| `lightWhipLash` | Light Whip Lash | Gathers light at two fingertips and lashes a yellow-green whip through the grass, mowing it clump by clump and slashing a far boulder in two; it turns away without looking back |
| `wingedNeedleDash` | Winged Needle Dash | A butterfly settles in its hair and a patterned cloak wraps round it; it leaps in a violet trail, stings a dummy in a blur, and floats back smiling as the dummy keels over |
| `chainedCleaverWheel` | Chained Cleaver Wheel | Two chained cleavers swing in a wheel of light, scattering bombs that go off in time like drums; a double slam ends with a thunderclap, and the headband slips over one eye |
| `ribbonBladeDash` | Ribbon Blade Dash | Twirls a ribbon-thin pink blade like a gymnast, then one lash cuts three straw posts' tops clean off; it winds the blade back round its middle and goes pink, hiding its face in its hands |
| `ironHeadbutt` | Iron Headbutt | Bows politely to a boulder, then rears back and snaps its head into the rock, not a scratch on it; the stone splits in two, and it bows, very sorry, to the halves |
| `gourdBlowBurst` | Gourd Blow Burst | Blows into gourds one after another, each bigger and the last as big as it is, scarlet and steaming, until one bursts with a bang; then it wobbles and tips over, light-headed |
| `healingBeanRevival` | Healing Bean Revival | Lies bandaged on a mattress, eyes spinning, until a green bean sails into its mouth; it crunches, eyes snap open, every bandage flies off, and it springs up glowing, patting its full belly |
| `spreadArmsFlash` | Spread-Arms Flash | The spread-arms flash. Side-on, feet wide, it flings both arms straight out to its sides, palms open and fingers spread |
| `purpleWaveCannon` | Purple Wave Cannon | Twists back with both palms out at its side, charges a crackling violet orb, sneers, and fires a thick violet beam that clashes with an incoming blue one; the blue one wins and bowls it over |
| `openPalmStarBlast` | Open-Palm Star Blast | The open-palm star blast. Wide: a boulder stands far off across the ground. It snaps one arm straight out at shoulder height, the palm open and flat at the target like a sign saying stop, the other hand clenched at its side |
| `fingertipSunSphere` | Fingertip Sun Sphere | The fingertip sun sphere. It hovers, calm, a cruel smirk on its face and a tail swishing behind it, and raises one index finger straight up |
| `guidingSpiritWave` | Guiding Spirit Wave | The guiding spirit wave. It stands battered, steam coming off it, with only one good hand: the other hangs limp. Its aura burns gold and small blue-white lightning crackles in it |
| `destructionPalm` | Destruction Palm | The bored god's erasure. It yawns, half-lidded. Far off stands a great boulder |
| `crackleAscension` | Crackle Ascension | The second golden ascension. A little friend sits crying over its broken pinwheel while two small imps jeer at it |
| `longHairAscension` | Long-Hair Ascension | The third golden ascension. Already golden, it plants its feet wide, fists clenched at its sides, and screams. And screams |
| `candyRayTreat` | Candy Ray Treat | The sweet-making ray. Puffed out and gleeful, a floppy pink antenna on its head, it bounces on the spot until it spies a training dummy. A grin; the antenna's tip glows pink and a zig-zag pink ray zaps across with a "bzzt" |
| `lastBlastStand` | Last Blast Stand | The last stand. It glances back over its shoulder at two little ones with a calm smile, draws them into a hug, then a gentle tap on the back of the neck and they drop off; they float away to safety, out of it |
| `destroyerPrideForm` | Destroyer's Pride Form | Bursts into a violet flame and lets a blaster pound it unguarded, growing stronger and grinning wider with every hit, then hurls a violet-black orb that dissolves the blaster into motes; arms folded, "hmph" |
| `flamingThunderDragon` | Flaming Thunder Dragon | The flaming thunder dragon. Wide awake and grave, it sinks into a low crouch, a hand on the hilt of the sheathed sword at its hip, eyes shut |
| `stillWaterCalm` | Still-Water Calm | The dead calm. It stands perfectly still, sword hanging low and loose in one hand, eyes half shut, and round its feet the ground turns into water so still it is a mirror, a pale calm stretching off to the horizon |
| `driftingMistBlade` | Drifting Mist Blade | The drifting mist. Blank pale-mint eyes, long hair to the ground, a mint blade hanging loose in one hand: it is not quite paying attention |
| `galeSlashWhirl` | Gale Slash Whirl | The gale. Veins standing out, eyes bloodshot, teeth bared in a snarl, it holds its green blade high and back |
| `crimsonBloodBlaze` | Crimson Blood Blaze | The little sister's blood turned to pink fire. Close on it, dressed as she is (a ribbon, a pink collar under a dark coat, a bamboo muzzle), its eyes shut while vine marks creep up its cheek; they snap open pink, the pupils slit |
| `coinFlipDecision` | Coin Flip Decision | The quiet girl's coin. It stands smiling and silent, a butterfly in its hair, a gold coin in its hand; a little friend in a checked coat trots up and asks it something |
| `snowflakeCompassStrike` | Snowflake Compass Strike | A demon fighter's compass. Close: it drops into a low, wide stance, one fist forward and one drawn back at the hip, and dark-blue stripes come up on it |
| `slicingShrineDomain` | Slicing Shrine Domain | The shrine that opens with no walls. Calm, half-lidded and smirking, it brings its hands together into a seal shaped like a little shrine. Close on its eyes: they go red, and small slit eyes open under them |
| `adaptingWheelTurn` | Adapting Wheel Turn | The wheel that turns once for every blow. A heavy gold wheel with eight handles floats over its head, and a pale, muscular giant with folded wings stands faint behind it |
| `jackpotReelFever` | Jackpot Reel Fever | The gambler's jackpot. A gaudy parlour lights up round it: pink and green machines, chasing bulbs, three reels spinning over its head |
| `ringBoundGiantSpirit` | Ring-Bound Giant Spirit | The giant spirit called up through a ring. Calm and gentle, it raises one hand: a small silver ring glints on it. A soft "come" |
| `blindfoldLiftReveal` | Blindfold Lift Reveal | The blindfold lifted. A black band across its eyes, spiky white hair standing up over it, a cocky grin |
| `crimsonNeedleBeam` | Crimson Needle Beam | The needle of crimson light. A dark band across the bridge of its nose, two spiky tufts of black hair. Stern, it presses its palms together, fingers straight out at a row of boulders far across the ground |
| `armBladeTransmute` | Arm Blade Transmute | The steel arm made a blade. A red coat stirring behind it and one steel arm, it claps: blue lightning crackles between the palms |
| `proudParentPhotos` | Proud Parent Photos | The proud parent. Glasses, stubble, a uniform collar; idling, it catches sight of a tiny passer-by, its glasses flash, and it rushes over waving |
| `destructionArmMark` | Destruction Arm Mark | The marked arm. The world darkens; scarred across the brow, dark glasses, eyes glinting red, it walks slowly forward, each step heavy |
| `stretchingSpearFingers` | Stretching Spear Fingers | Fingers that shoot out as blades. Long black hair behind it, a fringe over one eye, violet eyes half-lidded, a smirk. It lifts one gloved hand, fingers spread, and the fingertips glint |
| `teacherHipThrow` | Teacher Hip Throw | The housewife's throws. Dreadlocks tied back, an apron on, one hand on its hip; a huge bear comes charging |
| `rooftopMarksmanship` | Rooftop Marksmanship | The marksman on the roof. Short fair hair clipped up at the back, it kneels at the edge of a roof, a long rifle shouldered, the town's roofs far off |
| `reboundTwisterSpiral` | Rebound Twister Spiral | The blast turned back. A huge broad fang of a sword held ready; far off, a towering beast of dark storm cloud opens its maw and a roaring blast of purple-black power comes down at it |
| `diamondSpearBarrage` | Diamond Spear Barrage | The crystal blade's barrage. It raises the great fang of a sword high, and the blade turns to crystal from the hilt to the tip, faceted pale blue and white, glittering. Wide: a wall of boulders far off along the ground |
| `palmPrintSlap` | Palm-Print Slap | The palm-print slap. A monk in a black robe and purple stole, prayer beads on one hand and a ringed staff in the other, eyes closed, serene, holy |
| `fleaSquashFlutter` | Flea Squash Flutter | The old flea. Close on its cheek: a tiny old flea (bald dome and topknot, a big nose, four little arms, a little robe) hops along and up onto its cheek, and drinks, blissful, swelling round and red. Its eye twitches. SLAP |
| `newMoonNight` | New Moon Night | The night of the new moon. Night falls, deep blue, the stars come out, and the thin crescent of the moon fades to nothing |
| `giantWhiteHoundForm` | Giant White Hound Form | The great white hound. Elegant and aloof: a crescent on its brow, two stripes on each cheek, a long white fur boa over its shoulder, cold golden eyes. A green-yellow poison mist curls round it; its eyes turn red, the pupils teal |
| `explodingHarpoonVolley` | Exploding Harpoon Volley | The spear volley. It swings in on its wires out of the upper left, cloak streaming, and lands in a crouch before a towering plated giant that has its back to it. Close: both forearm launchers come up and lock on the nape |
| `spinningBladeVortex` | Spinning Blade Vortex | The spinning blade vortex. Bored and cold-eyed, two long blades held backhanded, it stands before a huge hairy long-armed giant that reaches down at it |
| `crystalCocoon` | Crystal Cocoon | The crystal cocoon. Cornered, two little soldiers closing in on it with blades from either side, it raises its fists: sad, but defiant to the last |
| `shoulderChargeBreach` | Shoulder Charge Breach | The shoulder charge. Pale gold-white plates crackle into being over its brow, its cheeks and its chest, dark seams between them, steam hissing from the joins, and a great plate over its right shoulder |
| `redScarfWrap` | Red Scarf Wrap | The red scarf. A cold blue dusk, a few flakes drifting: it is small, a child, shivering, hugging itself, its breath clouding |
| `commanderChargeAdvance` | Commander Charge Advance | The commander's charge. Low and close on it, astride a galloping horse, one hand only, the blade thrust high, a green cloak streaming: it yells "advance!" |
| `endlessGiantsMarch` | Endless Giants March | The endless march. Close on it, standing in drifting steam before a colossal skinless giant's feet, the ground shuddering in a slow rhythm; its eyes blank and set |
| `mindReadDodge` | Mind-Read Dodge | The mind reader. Hands in its pockets, blond hair, green shop apron, utterly bored. The big boss across from it raises his fists; it hears his thoughts click in like a radio, eyes flickering |
| `householdRuleGlare` | Household Rule Glare | The household rule. Glasses glaring, it squares up to a dummy, and for once it means it: a jagged red aura of real intent flares up round it and its fist burns red. It lunges, and an inch from the target it freezes. A chill |
| `ferrisWheelCrash` | Ferris Wheel Crash | A night-time fun-park brawl with a bomber: bouncing ball bombs, one popped in a bare fist, a rocket gauntlet met punch for punch, both blown into a Ferris-wheel gondola, and a dizzy tumble out at the bottom |
| `tipsySwayingFist` | Tipsy Swaying Fist | The tipsy fighter. A haunted house: dark, purple mist on the floor, cold blue wisps drifting. It creeps along, trembling, red braid hanging behind. A ghost shoots up in its face and it leaps a foot in the air |
| `lastBackpackLeap` | Last Backpack Leap | The last school backpack. A department store: on a stand in a spotlight, the very last of the limited backpacks, and round it a scrum of shoppers, a cloud of dust with arms and handbags flailing out of it. Its glasses flash |

That is 208. `SUPERPOWER_NAMES` lists them once they are loaded. Each is a `SuperpowerDef` (see [src/core/superpower-kit.ts](src/core/superpower-kit.ts)) in a pack under [src/core/superpowers/](src/core/superpowers), with its drawings under [src/core/sprites/](src/core/sprites); [golden-transformation.ts](src/core/superpowers/golden-transformation.ts) is a worked example to copy. A move's length is its `ms`. To make one longer without redoing its beats, raise `ms`, give the old length as `scriptMs`, and list the fast beats (an impact, a dash) in `quick`: the slow parts stretch and the fast ones keep their speed.

**Directing one.** A move is staged like a shot from a cartoon, and the kit has what that needs:

| | |
|---|---|
| `kit.camera(zoom, x, y, tilt)` | Pull back for a wide shot (`0.5` shows twice as far, so a target can stand far off and a sphere can hang high overhead), push in for a close-up, lean the picture. The ground stays on the composer: the picture grows and shrinks upward from it, so `y` is ignored. The camera glides to each new framing in about a third of a second instead of cutting |
| `kit.cut()` | A hard cut to the framing just asked for, for a change of scene hidden behind a white-out or an impact flash |
| `kit.shake(amount)`, `kit.jolt(amount)` | A rumble while power builds; a blow that shakes the picture and dies away |
| `glow…`, `soft…`, `beam…` paints | The twelve `fx…` colours as light: `glowBlue` is white-hot at its heart and fades out through blue, `softBlack` is a soft-edged shadow, `beamGold` is a bar of light with a white core. For orbs, auras, beams, a darkened sky |
| `floor`, `bounce`, `drag` on a particle | Rubble that falls, bounces and lies where it lands; a burst that flies out and hangs |
| `kit.every(ms, id?)` | Smoke, sparks, rain: true at most once every `ms`, each call on a timer of its own. Name the timer when the interval changes over time or the call is made only on some frames (`kit.every(lerp(150, 45, k), 'volley')`); a test fails on any call that needs a name and has none |
| `tossAt`, `springAt`, `arcAt`, `jitter` | Exact physics as plain functions of time ([src/core/physics.ts](src/core/physics.ts)), for a boulder knocked flying, a recoil that settles, a thrown arc |

A drawing may have up to 64 shapes (`MAX_SPRITE_SHAPES`), and a frame up to 12 drawings behind the body.

**Small avatars.** The moves are framed for an avatar 110 px across. On a smaller one (the presets are 32, 44 and 60 px) a wide shot does not shrink the avatar below its own size: it pulls back only as far as keeps the picture the size it was framed at, so the avatar and the lettering stay readable and the scene takes the room it was designed to take. `behavior.superpowerStage` sets that size: lower keeps a small avatar's moves more compact, 0 plays every shot exactly as written. A renderer of your own can do the same with `stageZoom(frame.camera.zoom, sizeInPixels, stage)`.

The playground has a page for them, `#super`: a stage with room round it, a button for each, and one that plays them all in turn.

**When.** Only when asked, never by itself. Anything real ends one at once: a turn finishing or failing, the agent needing the user, going offline. It wakes up for one, and puts a pastime away for one. None plays in calm mode or with reduced motion.

**Asking.** Alt+click always asks, and the right-click menu has "Play a superpower" while they are on (with nothing else in the menu, a right-click plays one straight away). `avatar.send({ type: 'superpower' })` plays one at random and `{ type: 'superpower', name: 'chargedPalmBeam' }` plays that one. The root element carries `data-superpower` while one plays. They draw well outside the avatar's own box (a beam, a giant behind it, a target far off), so they need room to the sides and above it; the camera keeps a wide scene to about the same footprint by pulling back. Whatever the camera does, the ground the move is drawn on stays on the composer's top edge: nothing sinks into the composer or floats above it. The camera glides between framings rather than cutting, except for the odd hard cut hidden behind a flash. On a light page the moves' dark hazes turn into a faint dusk tint, so they never lay a grey smudge over the app.

## The settings panel

`<MaruSettings>` is a ready-made panel with every choice a person has, and a live preview that shows what each one does as it is changed. The everyday choices come first; a "Fine tuning" group folds away every other dial in the library, 70 of them: each colour, eye proportions, shading, which parts and emotes show, bounce and snap, the timings, and the size superpowers are framed for.

```tsx
import { Maru, MaruSettings, sanitizeSettings, settingsToEngineOptions, settingsToProps, useAvatarEngine } from 'maru-kit';

const [settings, setSettings] = useState(() => sanitizeSettings(loadFromYourStore()));
useEffect(() => avatar.setOptions(settingsToEngineOptions(settings)), [avatar, settings]); // when it falls asleep

<MaruSettings value={settings} onChange={setSettings} name="Maru" />

{settings.enabled && <Maru engine={avatar} {...settingsToProps(settings)} perch={{ home: composer }} />}
```

- **One plain object.** `AvatarSettings` is JSON: store it however you store settings. `sanitizeSettings` makes whatever comes back whole again (missing keys, values out of range, settings from an older version), and `settingsToProps` turns it into the avatar's props.
- **Nothing left out.** A test fails if the configuration gains an option that the panel has no control for. Fine-tuned values are kept only where the person changed something, each can be handed back on its own, and a temperament or colour set chosen later still shows through.
- **Built from a table.** The settings object, its validation and the table of controls (`FINE_CONTROLS`) are in `maru-kit/core` and need no React, so a panel in another toolkit can draw the same controls from the same table.
- **A preview that answers.** Its own avatar on a little stage, with buttons to try each state (thinking, working, done, failed, needs you, asleep, a pastime, the power-up). Switching a pastime on plays it; letting go of the loudness slider shows "needs you" at that loudness.
- **Keyboard.** Each set of choices (the colour swatches, the wardrobe and the segmented controls) is one Tab stop that the arrow keys, Home and End move through, as a native radio group would.
- **Announcements.** The "Announces to screen readers" switch sets `announce`, which reads out important changes politely; it is on by default and still applies in calm mode.
- **Messages.** The "Shows messages" switch sets `speech`, which shows what the host tells the avatar to say over its head; it is on by default and still applies in calm mode.
- **Self-contained.** It carries its own styles, follows light and dark (`theme`: `auto`, `light`, `dark`), takes its accent from the colour chosen for the avatar, and is restyled with `--maru-panel-*` variables.

- **A host's engine.** Pass `engine` to have the preview mirror your own engine instead of its own. The try-it buttons then wait while a real turn, tool call, subagent or request is open, the panel never sends `reset` to your engine, and it closes anything it started when it unmounts.

[SETTINGS.md](SETTINGS.md) is the full specification: every control, the setting it changes, its range and default, and how the panel is laid out and behaves, written so the panel can be rebuilt in another toolkit.

## Packs: adding your own

A pack is content for the avatar that lives outside this library: things to wear, feelings it can act out, pastimes it plays by itself, drawings and superpowers. A pack is one plain value, a `MaruPack`, in which every part is optional except `name`. `registerPack` adds all of it at once. This is the smallest useful one, a single wearable, trimmed from [examples/pack-example.ts](examples/pack-example.ts), which has a feeling, a pastime and a drawing as well:

```ts
import { registerPack, type MaruPack } from 'maru-kit';

const examplePack: MaruPack = {
  name: 'example',
  wearables: {
    'example.headband': {
      title: 'Headband',
      place: 'head',
      sprite: [
        { d: 'M-24.8 -12Q0 -19.6 24.8 -12L24.4 -6.6Q0 -14.2 -24.4 -6.6Z', fill: 'wear', stroke: 'outline', width: 1.4 },
        { d: 'M-3.2 -12.6A3.2 3.2 0 1 0 3.2 -12.6A3.2 3.2 0 1 0 -3.2 -12.6Z', fill: 'wearAccent', stroke: 'outline', width: 1.1 },
      ],
    },
  },
};

registerPack(examplePack);
// Now `look={{ wear: { head: 'example.headband' } }}` works, as does a built-in wearable.
```

| Part | What it adds | Where it is used |
|---|---|---|
| `wearables` | Things to wear, each a drawing in body units, with `place` (`top`, `face`, `head`, `body` or `back`) | `look.wear` in its slot, `look.wearable`, the settings panel's wardrobe under its place |
| `feelings` | Feelings it can act out, each with `ms` and a `pose` | `express`, `say` and `answer_end` with `emotion`, and the ending of a pastime |
| `pastimes` | Short stories it plays by itself, each with `versions` and a `stage` | The `pastime` event, the pastimes it picks by itself, `behavior.pastimeKinds` and the settings panel's pastime list |
| `sprites` | Named drawings, for props and superpowers | The `stage` of a pastime, and the superpowers |
| `superpowers` | Special moves, as the built-in ones are | The `superpower` event, while `behavior.superpowers` is on |

**Registering.** Call `registerPack` once, at start-up. It may come before or after the avatar is mounted. Registration never throws, and it is safe at any time and any number of times: a second call with the same pack does nothing. A name that is already taken keeps what it has. Anything in a pack that cannot be used, or whose name is taken, is skipped, and the skipped items are reported in one `console.warn` naming the pack. Inside `registerPack` the order is drawings, feelings, wearables, pastimes, superpowers, so a pastime may end on a feeling in the same pack. `registerWearables`, `registerPastimes` and `registerFeelings` add one kind on its own, and `registeredPacks()` lists the packs registered so far.

A wearable is a choice the configuration makes. Register the pack before the configuration that wears it is first applied, or apply that configuration again afterwards.

**Where a wearable sits.** Its `place` names the slot it is worn in. `top` and `head` both use the `head` slot; `face`, `body` and `back` are slots of their own (see "Wardrobe and outfits" below). The drawing is laid out from the origin its place uses: for `face`, the point between the eyes; for `body`, the body's centre, clipped to the body's outline, so draw past the circle (out to about 36). Nothing above y 8 may sit between x -17 and 17, so the face stays clear; at the sides cloth may rise to y 0, or to y -6 for a hood or cowl that frames the face. Worn at 28 to 44 pixels, a garment is built round one bold shape and two or three blocks of colour, not fine detail; for `back`, the body's centre, drawn behind the body; and for `head` and `top`, the body's centre, like the hats. A pack's wearables appear in each slot's choices and in the settings panel under their place.

**Names.** Every name a pack adds takes the form `prefix.name`: the prefix is lowercase letters, digits and hyphens, starting with a letter; the name after the dot is letters, digits and hyphens, starting with a letter; the whole is at most 64 characters. `acme.headband` is valid. `Acme.headband`, `headband` (no prefix) and `acme.head_band` (an underscore) are not, and are skipped with a warning. No built-in name has a dot, so a pack's names never clash with one. The pack's own `name` is a label of 1 to 100 characters, used in messages, and it need not follow the rule.

Once registered, a pack's names work wherever a built-in name does. Events accept them (`{ type: 'express', emotion: 'example.salute' }`), and the settings panel lists them in the wardrobe and with the pastimes. Before the pack is registered, an event that names it is invalid and reported through `onInvalid`. Stored settings keep a pack's name even when that pack is not loaded: a stored wearable is worn as nothing until the pack is back, and a pastime switched off stays off.

**Limits.** A registered feeling's marks and particles are fired once, as it begins, and it has no per-frame marks of its own. A pack wearable is a fixed drawing and has none of the moving parts that some built-in wearables have. The settings panel reads its lists when it renders, so registering does not by itself redraw it: register before the panel is shown, or render it again. Drawing styles cannot be registered.

**Publishing a pack.** A pack is an npm package of its own. It lists `maru-kit` as a peer dependency, so the host's copy is the one it registers with, imports only types and helpers from it, and exports the pack value. Registration happens in the host, not on import, so a bundler can leave the package out when it is not used:

```ts
// package.json: "peerDependencies": { "maru-kit": ">=2.0.0" }
import type { MaruPack } from 'maru-kit';

export const acmePack: MaruPack = { name: 'acme', wearables: { /* … */ } };

// In the host, once at start-up:
import { registerPack } from 'maru-kit';
import { acmePack } from 'maru-kit-acme-pack';
registerPack(acmePack);
```

The types and functions are in [API.md](API.md#packs).

## An engine that is hard to break

The engine is the one part that must never be wrong, so it is built defensively:

- **Bad events are ignored and reported, never thrown.** No `type`, an unknown one, a tool call without an id, a feeling that does not exist: each is dropped and passed to `onInvalid(event, problem)`.
- **Time never runs backwards, and never freezes.** A clock that returns nonsense is ignored. One that jumps back by more than a second (a suspended laptop, a corrected system clock) is taken up from where time had got to, instead of leaving the avatar stuck until the clock catches up. An event stamped more than a second ahead of the clock (an epoch time handed to an engine that runs on `performance.now()`) is given the clock's time.
- **Listeners cannot break it.** One that throws does not stop the others; events sent from inside a listener are handled in order after the current one; a listener that keeps sending cannot spin it for ever.
- **What it tracks is bounded.** At most `maxTools` (64) tool calls, `maxSubagents` (32; each can be set up to 512) and 64 requests waiting on the user at once; beyond that the oldest is dropped. Over a simulated eight-hour day every list, map and set it keeps ends the day the size it was after the first hour.
- **A bad number cannot reach the screen.** A configuration value that is `NaN` or a string (from storage, from a slider) falls back to its default; a pointer, caret or ledge position that is not a number is dropped. If the layer that draws props and marks ever throws, the body and eyes are still drawn and the error is reported once.
- **Unusable options are refused.** A zero half-life or a negative timing is ignored instead of producing `NaN`.
- **The same verdict twice counts once.** A repeated `turn_done` does not clap twice, and a `turn_done` with no turn behind it earns no credit.
- **It can explain itself.** `engine.explain()` says what it is showing and why, with everything it believes is still open:

```ts
engine.explain();
// { state: 'thinking',
//   why: 'a turn is open with nothing running: it stays that way until turn_done, turn_failed or turn_stopped is sent',
//   turnOpenForMs: 734000, runningTools: [], runningSubagents: [], pendingRequests: [],
//   talk: null, lastEvent: 'tool_end', ignoredEvents: 0, gaveUp: 0 }
```

- **It can give up on a turn that never ends.** `stuckAfterMs` (off by default) closes a turn, its tool calls and its subagents quietly once the harness has been silent for that long, and calls `onStuck` with what was still open. It never does so while waiting on the user or offline, and `explain().gaveUp` counts how often it happened. Use it for a harness that can go silent without ending a turn; see [INTEGRATION.md](INTEGRATION.md#symptoms-and-causes).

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
| Superpowers, while one plays (real browser, 44 px) | about 1.5 ms of main-thread time a frame against 0.55 idle; layout is most of the rise; up to about 1,000 SVG nodes |
| Superpowers, memory | the moves' code and drawings are a separate 2.65 MB chunk (723 kB gzipped), fetched once when they are switched on; the first time each is played adds about 8 MB more in a browser (compiled code and drawings). Played over and over (1,300 plays), the heap levels off: there is no leak |

- **It draws only as often as it needs to.** About 60 frames a second while anything moves, 30 at rest, on a timer between frames rather than waking on every refresh of a 144 Hz screen. Any event, pointer movement or hover brings it back to full rate on the next frame.
- **It writes only what changed.** The painter remembers what it last wrote and skips any part that has not moved; hidden parts are not visited.
- **Off screen or in a hidden window it nearly stops**: two repaints a second to keep its state honest, and none while the window is hidden. A perched avatar rests the same way while the composer it stands on is scrolled out of view and it is standing still; while it walks, falls or is held it keeps its full rate.
- **Frames are read-only.** Parts that did not change (an eye at rest) are the same objects from one frame to the next, so do not alter a frame you are handed.

The browser figures were taken with other work running on the machine and on a 144 Hz screen; raster and compositing time, a 60 Hz screen, battery use and Electron itself were not measured.

## Events

| Event | Meaning |
|---|---|
| `user_typing`, `user_active` | Keystroke in the composer; any other sign of presence (keeps it awake, but does not wake it from a nap) |
| `wake` | Wake it gently; the component sends it when the pointer comes over it |
| `message_sent` | Starts a turn |
| `thinking_start` / `thinking_end` | Reasoning |
| `stream_start` / `stream_delta` / `stream_end` | Response text |
| `activity` | Any other sign of life (reasoning tokens, tool output) |
| `tool_start {id, kind, prop?}` / `tool_progress` / `tool_end {id, ok}` | One electron per call. `kind`: `read`, `search`, `edit`, `shell`, `web`, `other`. `prop` names a prop of your own for this call |
| `pastime {name?, version?, mood?, feeling?}` | Play a pastime now: the one named, the version named, or whatever comes up |
| `superpower {name?}` | Perform a superpower now: the one named, or one at random. Ignored unless `behavior.superpowers` is on |
| `life {set}` | Set its inner life directly: to restore what was saved, or to try things out |
| `subagent_start {id}` / `subagent_end {id, ok}` | One satellite each. They survive `turn_done` |
| `needs_input {reason, id}` / `input_resolved {id}` | Blocked on the user: `approval` or `question`. Ids are optional; with them several requests can be pending |
| `turn_done` / `turn_failed` / `turn_stopped` | Ends the turn: pleased, crushed, or quietly (cancelled or interrupted) |
| `compact_start` / `compact_end`, `offline` / `online` | System states |
| `celebrate` | A real success (tests passed, PR merged) |
| `power_up` / `power_down` | Enter and leave the powered-up form, for example while a max-effort mode is on |
| `say {text, ms?, emotion?}` / `hush` | Says a few words over its head, and takes them away. See "Saying something" |
| `listen_start`, `listen_level`, `heard`, `listen_end`, `answer_start`, `answer`, `answer_end`, `talk_end` | Talking with it: listening, what is heard, thinking, the answer, and how the exchange ends. `createConversation` sends them for you. See "Talking with it" |
| `sleep`, `reset` | Sleep now; clear everything |

Send `activity`, `stream_delta` or `tool_progress` whenever something real happens. Motion and electron trails are driven by those events and decay without them, so a stalled agent looks stalled.

## Props

| Prop | Default | |
|---|---|---|
| `engine` | required | From `useAvatarEngine(options)` or `createAvatarEngine(options)` |
| `size` | `'medium'` | `'small'` (32), `'medium'` (44), `'large'` (60), or pixels. `AVATAR_SIZES` exports the presets |
| `perch` | none | `{ home, stack, ledges, align, onAlignChange, zIndex }`: stand on the host's UI and follow it |
| `attentionTarget` | none | The element that needs the user's answer; it looks between that and the user |
| `palette` | none | `classic`, `violet`, `mint`, `rose`, `graphite`, `sun`. `rose` also sets its clothing colour (`wear`) to indigo, so clothes do not blend into its body |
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
| `onSideChat` | none | Double-click, Enter, or "Open side chat" in the menu |
| `onOpenMenu` | none | Your own menu: "More…" in the action menu, or the right-click itself with `actionMenu={false}` |
| `actionMenu` | `true` | Right-click (or the context-menu key) opens a small text bubble over its head. See "The action menu" |
| `actions` | none | Choices of your own for the menu: a list added to the built-in ones, or a function that returns the whole menu |
| `conversation` | none | A conversation from `createConversation` (see "Talking with it"). Adds "Talk" to the action menu, and shows what is heard and answered over its head |
| `label` | `'Maru'` | Name in the accessible label |
| `announce` | `true` | Reads important changes out politely to screen readers: it needs your answer or approval, a turn fails or finishes, or it goes offline. Nothing else is read |
| `speech` | `true` | Shows what the host tells it to say (the `say` event) in a bubble over its head. See "Saying something" |
| `styleNonce` | none | A nonce for the stylesheet it injects, if your Content Security Policy blocks inline styles |

To hide it, do not render it. Size, colour, personality and hiding are per-user choices for the harness to store.

Everything in the playground's **Customize** panel is one of these props; the panel prints the exact JSX for whatever is dialled in. The only controls that are not props are the playground's own: its theme switch, the simulated agent heartbeat, and "sleeps after", which is the `sleepAfterMs` engine option.

Engine options (`useAvatarEngine({...})`): `sleepAfterMs` (1 800 000, half an hour), `watchMs` (1 500), `minHoldMs` (300), `minToolMs` (450), `failedToolMs` (700), `energyHalfLifeMs` (3 000), `typingHalfLifeMs` (500), `energyPerEvent` (0.6), `verdictDedupeMs` (800), `drowsyMs` (60 000), `pokesForDizzy` (4), `pokeWindowMs` (2 500), `maxTools` (64), `maxSubagents` (32), `reactionMs` (the length of each reaction), `stuckAfterMs` (0, never gives up), `listenTimeoutMs` (15 000: stops listening after this long with nothing heard), `answerTimeoutMs` (30 000: gives up on an answer that has not moved for this long), `now`. The ranges and the callbacks are in [API.md](API.md#engineoptions).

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

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="media/wardrobe.png">
    <img src="https://raw.githubusercontent.com/sayantanroy47/maru/main/media/wardrobe.webp" alt="Five avatars in a row at sizes from large to small, each in a different palette, swapping ready-made outfits in a puff of smoke one after another until all forty have been worn, each named on a label beneath" width="100%">
  </picture>
</p>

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
| `wear` | every slot `'none'` | What it wears, slot by slot: `head`, `face`, `body` and `back`, each one thing or `'none'`. Give only the slots you change, for example `{ body: 'robe', back: 'staff' }`. Each takes a name from its slot's list in "Wardrobe and outfits" below, or a pack's. A name that does not belong in its slot is worn as nothing |
| `outfit` | `'none'` | A ready-made outfit: `wizard`, `chef`, `astronaut`, `ninja`, `detective`, `pirate`, `samurai`, `scientist`, `pyjamas`, `knight`, `viking`, `royal`, `angel`, `superhero`, `cowboy`, `builder`, `farmer`, `sailor`, `artist`, `bee`, `cat`, `dj`, `winter`, `graduate`, `magician`, `fairy`, `rocker`, `aviator`, `holiday`, `unicorn`, `festival`, `demon`, `fighter`, `shinobi`, `wanderer`, `slayer`, `pilot`, `hermit`, `elite` or `magical`. It dresses every slot and sets `trailing` in one go; `wear` and `trailing` given beside it change single pieces of it |
| `wearable` | `'none'` | The older single choice: one of `glasses`, `halfGlasses`, `bow`, `antenna`, `cap`, `beanie`, `headphones`, `visor`, `hardhat`, `propeller`, `dish`, `headband`, `catEars`, `sprout`, `scope`, `shades`, `monocle`, `goggles`, `crown`, `topHat`, `wizardHat`, `strawHat`, `chefHat`, `halo`, `flowerCrown`, `bunnyEars`, `earmuffs` or `headlamp` (`WEARABLES` exports the list), or a pack's. It fills its own slot when `wear` leaves that slot empty. Some have a life of their own: the propeller spins faster the busier the agent is, the `scope`'s readout flickers while it works and overloads on power-up, the `shades` catch the light, the `headlamp` comes on when it works after dark. A pack can add more (see "Packs: adding your own") |
| `trailing` | `'none'` | Something that trails behind it and swings as it moves: `none`, `scarf`, `cape` or `ribbon`. It hangs from the body on a short chain, so each hop, lean and landing shows in it a moment later |
| `propScale` | `1` | Size of held props. They are oversized on purpose |
| `activityProps` | `true` | Acts out the running tool with a big prop: reads a book with both hands, peers through a magnifier with one huge eye, scribbles with a pencil, ratchets a wrench, holds up a globe with a paper plane circling; sweeps with a broom while compacting, holds an unplugged plug when offline |
| `momentProps` | `true` | Party hat on celebrate, a nightcap on a bare head asleep, a bandage for a while after a failed turn |
| `hands`, `feet`, `mouth` | `true` | Body parts that only appear when needed: hands to hold, wave and clap; feet to walk and jump; a mouth to yawn, gasp, shout and grin |

### `behavior`

| Key | Default | |
|---|---|---|
| `motion` | `1` | Size of every movement, 0 to about 1.5 |
| `bounce` | `1` | Springiness of the body, 0 (no overshoot) to 1.5 (rubbery) |
| `jelly` | `1` | How soft the body is, 0 (a rigid ball) to 1.5 (a water balloon). The settings panel calls it Softness. Calm is 0.35, playful 1.3 |
| `snap` | `0.35` | How fast the face moves between expressions. 0 eases over about half a second with no overshoot; 1 snaps like limited animation |
| `fidgets` | `1` | How often it fidgets; 0 never |
| `boredom` | `true` | Gets visibly bored when the agent is busy but nothing arrives for a long while |
| `blinkRate` | `1` | |
| `hover` | `true` | Perks up under the pointer |
| `saccades` | `true` | Idle gaze jumps between points instead of drifting |
| `attention` | `1` | How loud "needs you" is. 0.4: a modest badge. 1: a big ! in a shout bubble, a wave, a ring. 1.5: theatrical. A per-user dial |
| `roam` | `1` | How much it strolls along its ledge when idle; 0 stays put. Needs `perch` |
| `powerUp` | `true` | Show the power-up form on `power_up`; off ignores those events |
| `superpowers` | `false` | Perform a special move when asked (right-click, Alt+click or a `superpower` event). See "Superpowers" |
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
| Asleep | Closed, lids curving down; z z z and a nose bubble | Melted, shaded from above; a nightcap on a bare head, and whatever it wears settled for the night (see [Asleep in its clothes](#asleep-in-its-clothes)); after ten at night, under a moon with stars coming out |
| Done | Happy arcs, blush | A crouch, a double hop, clapping hands, a grin, a little confetti |
| Celebrate | Star eyes, a wide grin | Three seconds of victory: a deep crouch, an impact flash, a leap with a full spin and both arms up, a sunburst and focus lines behind it, やったー lettered across the top, a confetti cannon, streamers, three fireworks, twinkles all round, a hard landing, then bouncing in a party hat |
| Failed | Sad slant, tears pouring from both eyes | Red, slumped, wailing; gloom lines overhead, its soul drifting up out of it, ガーン lettered beside it; a bandage for a while afterwards |
| Tool failed | A wince | One sweat drop, a red electron; the body stays its colour. Twice in a row: an anger vein and a puff of steam |
| Powered up | Fierce, flat-lidded | Staged. **Charge** (about a second): it sinks, shakes harder and harder, pebbles lift off the ground, the aura flickers, ゴゴゴゴ rumbles up. **Burst**: an impact frame, three shockwaves, ドンッ, lightning. **Sustained**: a three-layer flame aura twice its height, embers, wind streaks, floating pebbles, lightning crawling over it, fists clenched, hovering, the body glowing white-hot. **It blazes only while the agent works**: between turns it settles to a low glow with a few embers, flares again when work resumes, and goes out while asleep or offline. Sits on top of any state; needs-you still turns it amber |
| Long think ends | | A lightbulb pops up |

**Play**: click pokes (ぷに; four quick pokes make it dizzy, with spiral eyes and stars), stroking pets it (hearts, then heart eyes), drag and throw. Wearing glasses, it now and then pushes them up and a lens flashes (キラーン).

**A soft body.** Its body is soft by default (`behavior.jelly`, where 1 is the designed amount). It squashes when it lands, ripples out from a poke on the side it was poked, stretches along its way when it is dragged or thrown, and a sharp stop squashes it along the way it was going. It settles in about a second and a half. Reduced motion holds it rigid.

**Trailing cloth.** `look.trailing` gives it a scarf, a cape or a ribbon. The cloth hangs from the body on a short chain, so it swings with every move and settles after each one. Reduced motion holds it still. Set `behavior.jelly` to `0` for a rigid body.

**Wardrobe and outfits.** `look.wear` puts one thing in each of four slots: `head`, `face`, `body` and `back`. `look.outfit` dresses all four at once, and `look.trailing` is the fifth piece; `wear` or `trailing` given beside an outfit changes single pieces of it. There are 117 built-in things, 89 more than the original 28 wearables, and 40 outfits: `wizard`, `chef`, `astronaut`, `ninja`, `detective`, `pirate`, `samurai`, `scientist`, `pyjamas`, `knight`, `viking`, `royal`, `angel`, `superhero`, `cowboy`, `builder`, `farmer`, `sailor`, `artist`, `bee`, `cat`, `dj`, `winter`, `graduate`, `magician`, `fairy`, `rocker`, `aviator`, `holiday`, `unicorn`, `festival`, `demon`, `fighter`, `shinobi`, `wanderer`, `slayer`, `pilot`, `hermit`, `elite` and `magical`. What it wears is dress and nothing more: it changes how the avatar looks, never what it does. Its hands stay free, because they belong to what it is doing (a tool's prop, a pastime, a wave). The built-in things by slot:

| Slot | Things (`none` first in each list) |
|---|---|
| `head` | `bow`, `antenna`, `cap`, `beanie`, `headphones`, `visor`, `hardhat`, `propeller`, `dish`, `headband`, `catEars`, `sprout`, `goggles`, `crown`, `topHat`, `wizardHat`, `strawHat`, `chefHat`, `halo`, `flowerCrown`, `bunnyEars`, `earmuffs`, `headlamp`, `spaceHelmet`, `deerstalker`, `tricorn`, `kabuto`, `nightcap`, `knightHelm`, `vikingHelm`, `cowboyHat`, `sailorCap`, `beret`, `mortarboard`, `mohawk`, `unicornHorn`, `aviatorCap`, `spikyHair`, `plateHeadband`, `conicalHat`, `foxMask`, `oniHorns`, `twinBuns`, `peakedCap`, `bandana`, `topknot`, `racingHelmet`, `leafCrown` (48) |
| `face` | `glasses`, `halfGlasses`, `scope`, `shades`, `monocle`, `moustache`, `ninjaMask`, `eyepatch`, `heroMask`, `heartGlasses`, `cyberVisor`, `whiskerMarks`, `cheekScar`, `sleepMask` (14) |
| `body` | `robe`, `apron`, `spacesuit`, `gi`, `trenchCoat`, `pirateCoat`, `armour`, `labCoat`, `pyjamas`, `hoodie`, `plateArmour`, `furTunic`, `royalRobe`, `toga`, `heroSuit`, `vest`, `hiVisVest`, `overalls`, `sailorTop`, `smock`, `beeSuit`, `jumper`, `gown`, `tuxedo`, `petalDress`, `leatherJacket`, `hawaiianShirt`, `kimono`, `martialGi`, `cloudCloak`, `checkHaori`, `battleArmour`, `pilotSuit`, `schoolJacket`, `fieldJacket`, `jersey`, `blazer`, `raincoat`, `cardigan`, `pufferCoat`, `tankTop`, `cheerTop`, `poloShirt`, `longCoat` (44) |
| `back` | `staff`, `jetpack`, `katana`, `backpack`, `wings`, `guitar`, `batWings`, `turtleShell`, `greatSword`, `greatScroll`, `quiver` (11) |

Body clothes are cut to the body's outline, so they squash and wobble with it, and a mask that wraps the face is cut the same way. A thing on the back is drawn behind the body. A hat on top makes way for a party hat. While a superpower plays, everything it wears comes off in a puff, it wears the move's own costume (pieces from this same wardrobe, picked move by move to go with what the move draws itself), and its own clothes return when the move ends. 151 of the 208 moves have a costume; the rest are played bare, because the move draws everything it needs itself or nothing in the wardrobe suits it. `behavior.superpowerWear` can play every move bare, or keep its own clothes on. Reduced motion holds everything still: nothing flutters or glints.

### Asleep in its clothes

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="media/sleep.png">
    <img src="https://raw.githubusercontent.com/sayantanroy47/maru/main/media/sleep.webp" alt="Six night panels: avatars dressed as a wizard, a knight, a hermit, an astronaut, a cat and an angel fall asleep one by one, each in its own signature way, then wake and spring back" width="100%">
  </picture>
</p>

When it falls asleep, each piece it wears settles in its own way, so any mix of pieces sleeps sensibly. What it carries goes down first, then its glasses slip, then its hat; on waking everything springs back at once.

| Slot | What happens |
|---|---|
| `head` | A hat slides low over its brow and tilts; the wizard’s and chef’s hats swell with each breath. A crown slips askew, a halo dims and sinks, ears flatten or flop, an antenna and a sprout droop, a mohawk and spiky hair go flat, a topknot leans over, and the fox mask is pulled down over the face. Helmets, bands and buns stay as they are; a space helmet fogs with each breath. A bare head gets the nightcap |
| `face` | Glasses slip down and sit askew, sunglasses slide right down the nose, a monocle drops to dangle, a scope and a visor go dim, a moustache flutters with the breath, and a sleep mask, worn pushed up on the forehead, is pulled down over the eyes. Masks, patches and marks stay |
| `back` | Wings fold. A staff, a sword, a guitar and a scroll are laid on the ground behind it, and a backpack is set down at its side. A jetpack and a shell stay on |
| `body` | Stays on |
| `trailing` | A cape is pulled over it as a blanket, the sheet turned down under its chin. A scarf and a ribbon stay |

Under a unicorn’s horn the z’s are letters in the colours of the rainbow. In the short doze pastime only the hat and the glasses slip.

Eight outfits also have a sleep of their own, played when the whole outfit is worn (every slot and the trailing cloth as the outfit has them):

| Outfit | How it sleeps |
|---|---|
| `astronaut` | Weightless: it lifts off the ground and drifts, slowly turning, with stars coming out round it and its breath fogging the helmet |
| `hermit` | Pulled into its shell, which rocks as it breathes; the z’s rise from the shell |
| `knight` | Standing guard: the sword stood in the ground with a hand on the pommel, the cape left on, the head sinking and jerking back up |
| `wizard` | The hat snores (it swells with each breath and the z’s come from its tip) while the staff hangs in the air with its crystal aglow |
| `dj` | Headphones and shades left on, bobbing to a slow beat and breathing notes |
| `cat` | Curled into a loaf with its paws tucked, purring |
| `angel` | Afloat on a cloud, wings folded, the halo left on as a nightlight |
| `ninja` | Upright with one eye open, sweeping the room; the sword stays on its back and it does not snore |

`behavior.sleepStyle` chooses how much of this happens: `signature` (the default) is all of it, `settled` is the pieces settling without the outfits’ own sleeps, and `plain` is the older way, where a nightcap takes the place of a hat on top and nothing else changes. The settings panel has it under Fine tuning, Around it, as "Asleep in its clothes". The table of what each piece does is `SETTLES` in [`sleepwear.ts`](src/core/sleepwear.ts); a wearable from a pack stays as it is worn.

The settings panel's Character group has an Outfit row, which dresses every slot at once, and a Wearing row, where a control picks the slot to change and a grid of tiles picks what goes in it.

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
- **It costs little.** Attributes are only written when they change, the drawing is built once per avatar, and an avatar scrolled out of view does almost no work. Measured in the playground with 56 avatars on the page: a steady 144 frames per second through a whole scripted session, worst frame 14 ms.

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

- Comparable work converges on the same few states (idle, thinking, working, needs input, done, blocked): the companions shipped in other coding tools show the same set.
- Speech bubbles and quirky status text are what people mute and complain about; silent state-driven characters draw the fewest complaints. The emotes here are symbols, not words, and each can be switched off.
- An early office-assistant character failed on behaviour, not art: it interrupted and did not learn. This avatar never interrupts.
- People get attached. When an assistant's companion was taken away without notice, its users asked for it back. Do not ship a companion you may take away, and always give a one-step hide.
- A 2023 study found mascots shortened perceived waits in leisure apps but not utilitarian ones, which is one reason the status mirror comes first.
- WCAG 2.2.2 wants a way to pause or hide motion that runs longer than five seconds; reduced motion alone may not satisfy it.
- For riding a changing UI, the closest precedent is an experimental chat pet in a code editor, which falls and re-lands when the chat panel changes. Tracking the host's rectangles every frame and animating the trip in the avatar's own loop was recommended over CSS anchor positioning, whose transitions are unreliable.
- Alert symbols in games and manga are hand-drawn shapes in a bubble with a pop and impact lines, not font glyphs; props read at small sizes when they are one simple silhouette, and nothing may cover the eyes.
- The power-up is an original take on the generic anime transformation: it copies no existing character.
- The stroke-eye and morphing techniques follow prior open-source work on animated avatars. Maru has its own design and contains no code or artwork copied from elsewhere.

## Not done yet

- Not tried inside a real Electron app, and the Copilot SDK bridge has not been run against a live session. It compiles against the SDK's 2.0.1 type definitions and passes its tests with a stand-in session, so the order events really arrive in (for example `session.error` before `session.idle`) is taken from the SDK's types and docs, not observed.
- Looked at as frozen moments with `tools/look.mjs`, in the dark theme at 96 px: all 157 versions of the 39 pastimes at six moments each, the thirty feelings at 44 px, and the 28 original wearables while working, asleep and at night. That is stills, not motion: timing and the feel of a movement were judged only for the handful watched live in the playground. Moods other than `easy`, and each ending's other feelings, are covered by tests for bad numbers, not by eye.
- The hands are mittens with a thumb, turned to point away from the body, and the mouth can be lopsided (a smirk for `smug` and `mischief`, a curl for `disgust`). Both were judged in stills at 200 to 260 px, not yet at 44 px or in motion. Hands drawn by a superpower itself are not turned.
- The right-click menu was tried in the playground with a mouse and the keyboard, not yet with a screen reader or inside a real Electron window.
- Not watched end to end by eye: the daily hello at each time of day, the tired and glum looks, strolling, the 20 s wave, boredom, each fidget, petting and heart eyes, the lens flash. The tests run those paths but cannot judge how they look.
- The inner life's rates (how fast stress fades, how long before it is worn out) are first guesses. They are in one file, `src/core/life.ts`, and want tuning against real sessions.
- The art is hand-written vector paths. An illustrator would improve it; the sprite format (a list of paths with named colours) is built so drawings can be replaced one at a time.
- Much of this is too detailed to read at 32 px; it is designed for 44 px and up.
- A CSS `zoom` on an ancestor of the page throws off the floating layer's position; browser or Electron zoom is fine.
- The perch reads layout every frame for a handful of elements. That is cheap, but it has not been profiled inside a large real app.
- The type declarations assume a bundler (`moduleResolution: "bundler"`), which suits Vite, webpack and Electron builds.

## Licence

Apache License 2.0. Copyright 2026 Sayantan Roy. See [LICENSE](LICENSE) and [NOTICE](NOTICE). A product that redistributes maru-kit must keep those two files with it, as the licence requires. Changes from one version to the next are listed in [CHANGELOG](CHANGELOG.md).
