# The settings panel: specification

This describes `<MaruSettings>` exactly enough to rebuild it in another toolkit, and to check the rebuild against the original. If your settings screen can host a React component, do not rebuild it: use the component.

The reference implementation is [src/react/Settings.tsx](src/react/Settings.tsx). Run `npm run dev` and open `#settings` to see it beside a composer it controls, in light and dark.

Everything the panel knows lives in [src/core/settings.ts](src/core/settings.ts) and needs no React: the settings object, its validation, the functions that apply it, and `FINE_CONTROLS`, the table that every fine-tuning control is drawn from. Import them from `maru-buddy/core`. A rebuilt panel that renders from that table gets every control, its limits and its labels for free, and stays right when controls are added.

## 1. The contract

The panel edits one plain object and nothing else. It holds no state of its own apart from the preview.

```ts
<MaruSettings value={settings} onChange={setSettings} name="Maru" theme="auto" />
```

- `value` in, `onChange(next)` out, with the whole object every time.
- Read stored settings through `sanitizeSettings(stored)` before passing them in. Write `value` back as JSON.
- Turn settings into avatar props with `settingsToProps(settings)` and spread the result on `<Maru>`. Render `<Maru>` only when `settings.enabled`.
- One setting belongs to the engine and not to the component: `avatar.setOptions(settingsToEngineOptions(settings))`, whenever the settings change.

A rebuilt panel must produce the same object. Reuse these functions from `maru-buddy/core` rather than reimplementing them:

| Function | Use |
|---|---|
| `sanitizeSettings(stored)` | Make stored settings whole |
| `settingsToProps(settings)` | The props for `<Maru>` |
| `settingsToEngineOptions(settings)` | The options for `avatar.setOptions` |
| `withPersonality(settings, name)` | Choose a temperament (a preset: see section 4) |
| `withPalette(settings, name)` | Choose a colour set (see section 4) |
| `FINE_SECTIONS`, `FINE_CONTROLS` | Every fine-tuning section and control, in order |
| `fineValue(settings, control)` | What a fine-tuning control shows |
| `isFineSet(settings, control)` | Whether the person changed it |
| `setFine(settings, control, value)` | Change it; `undefined` hands it back |
| `fineChanges(settings, section?)`, `resetFine(settings, section?)` | Count and undo changes |
| `effectiveConfig(settings)` | The full configuration in effect |

## 2. The settings object

| Key | Type | Range | Default | Becomes |
|---|---|---|---|---|
| `version` | number | the current shape, `2` | `2` | nothing: `sanitizeSettings` writes it, and hosts need not set it. See the versions paragraph below |
| `enabled` | boolean | | `true` | whether `<Maru>` is rendered |
| `size` | number, px | 28 to 96, whole | `44` | `size` |
| `calm` | boolean | | `false` | `calm` |
| `palette` | string | `classic`, `violet`, `mint`, `rose`, `graphite`, `sun` | `classic` | `palette` |
| `personality` | string | `calm`, `balanced`, `playful` | `balanced` | `personality` |
| `eyeStyle` | string | `anime`, `glow` | `anime` | `look.eyeStyle` |
| `shading` | string | `cel`, `flat`, `soft` | `cel` | `look.shading` |
| `wear` | object | one name per slot: `head`, `face`, `body`, `back`. Each is `none`, a name from `WARDROBE` for that slot, or one a pack registered there | every slot `none` | `look.wear`. Applies in calm mode too. Dress every slot at once with `withOutfit`, one slot with `withWear` |
| `trailing` | string | `none`, `scarf`, `cape`, `ribbon` | `none` | `look.trailing`. Applies in calm mode too |
| `loudness` | number | 0.4 to 1.5 | `1` | `behavior.attention` |
| `motion` | number | 0.4 to 1.4 | `1` | `behavior.motion` |
| `wander` | boolean | | `true` | off sets `behavior.roam: 0` |
| `pastimes` | boolean | | `true` | off sets `behavior.pastimes: false` |
| `pastimeEveryMin` | number, minutes | 5 to 60, whole | `15` | `behavior.pastimeEveryMs` (× 60 000) and `pastimeJitterMs` (a third of it) |
| `stories` | boolean | | `true` | off sets `behavior.pastimeFeelings: false` |
| `life` | boolean | | `true` | off sets `behavior.life: false` |
| `dayNight` | boolean | | `true` | off sets `behavior.dayNight: false` |
| `pastimesOff` | string[] | names from `PASTIMES` | `[]` | each becomes `behavior.pastimeKinds[name]: false` |
| `lettering` | boolean | | `true` | `behavior.emotes.sfx` |
| `marks` | boolean | | `true` | `behavior.emotes.manga` |
| `powerUp` | boolean | | `true` | `behavior.powerUp` |
| `superpowers` | boolean | | `false` | on sets `behavior.superpowers: true` |
| `reducedMotion` | string | `auto`, `on`, `off` | `auto` | prop `reducedMotion`: `'auto'`, `true`, `false` |
| `followPointer` | boolean | | `true` | prop `trackCursor` |
| `touchable` | boolean | | `true` | prop `interactive` |
| `announce` | boolean | | `true` | prop `announce`: important changes are read out politely to screen readers. Applies in calm mode too |
| `speech` | boolean | | `true` | prop `speech`: what the host tells it to say shows in a bubble over its head. Applies in calm mode too |
| `sleepAfterMin` | number, minutes | 1 to 120, whole | `30` | engine option `sleepAfterMs`, through `settingsToEngineOptions` |
| `fine` | object | see section 5 | all four maps empty | `colors`, `look`, `behavior`, `behavior.emotes` |
| `align` | number | 0 to 1 | `0.08` | `perch.align`. Not a control: saved from `perch.onAlignChange` when the avatar is dragged |

A switch that is **on** sends nothing for that key, so the chosen temperament keeps its own value. A switch that is **off** overrides the temperament. While calm mode is off, the dials (`loudness`, `motion`, `lettering`, `marks` and `pastimeEveryMin`) are always sent, so changing `personality` alone on a stored settings object does not move them; `withPersonality` does, since it sets their values too.

`fine` holds four sparse maps: `{ colors: {}, look: {}, behavior: {}, emotes: {} }`. A key is present only when the person changed that control; an absent key means "whatever the palette and the temperament give". Values are stored in the configuration's own units (milliseconds, not minutes), colours as hex.

**Calm mode** (`calm: true`) sends the `calm` temperament with only `behavior.powerUp` on top: no other behaviour setting and no fine-tuned behaviour or emote is sent while it is on. The look and the colours still apply. Nothing in the object changes, so switching calm mode off brings every dial back.

**Versions.** `version` is the shape the object was stored in, so an object saved by an older build keeps its meaning when the shape changes. `sanitizeSettings` brings an older object up to the current version first: one with no `version`, or with a version that is not a finite number, is read as version 0, the shape from before versions existed, and its `fine.look.shading` becomes the top-level `shading`. An object from before version 2 had one thing to wear, `wearable`: it moves to the slot it belongs in (`wear.head` or `wear.face`). A stored object from a newer build is not migrated: its known keys are read as usual and the rest are dropped. The result is always the current version, so a host that saves what `sanitizeSettings` returns stores the new shape.

## 3. Layout

One column, 420 px at most, fluid below that. Three bands, top to bottom:

```
┌──────────────────────────────────────────┐
│ Name                          [ on/off ] │  stage: tinted with the chosen colour
│ Feeling content this afternoon           │
│                                          │
│                  (avatar)                │  the live preview, standing on a ledge
│            ▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔             │
│  Think  Work  Done  Fail  Needs you      │  try-it row
│        Sleep  Pastime  Power  Say        │
├──────────────────────────────────────────┤
│ PRESENCE                                 │  body: scrolls on its own
│ ┌──────────────────────────────────────┐ │
│ │ Size                     ──●───────  │ │
│ │ Calm mode                      [  ]  │ │
│ │ Wanders                        [●]   │ │
│ └──────────────────────────────────────┘ │
│ CHARACTER … A LIFE OF ITS OWN … EXPRESSION│
│ FINE TUNING                Every other dial│
│ ┌──────────────────────────────────────┐ │
│ │ Colours                            › │ │  seven sections, each folds open
│ │ Face                           (2) ⌄ │ │  a badge counts what was changed
│ │   Eye width          ──●─────  5.0 ↺ │ │
│ │ Body … Emotes                      › │ │
│ └──────────────────────────────────────┘ │
├──────────────────────────────────────────┤
│                    [ Reset to defaults ] │  footer
└──────────────────────────────────────────┘
```

**Stage.** Title (the `name` prop) and a one-line status under it: `Feeling {mood} {this morning | this afternoon | this evening | tonight}`, or `Hidden` when `enabled` is off. The master switch is top right. The avatar stands in the middle on a small ledge that suggests a composer; the stage grows with `size` so the avatar never clips, and leaves room above it for props and lettering. The background is a soft radial tint of the chosen palette colour, fading to the panel's background.

**Body.** Five groups: four of everyday controls, then "Fine tuning" with every other dial folded away. Each has a small uppercase heading and a card of rows separated by hairlines. A row is a label with a one-line hint under it on the left and the control on the right; rows whose control needs width (segmented controls, swatches, the wardrobe, the pastime chips) stack the control under the label.

**Footer.** One quiet button, right-aligned: "Reset to defaults". It restores every key except `align`, fine tuning included.

## 4. Controls, in order

| Group | Row | Control | Key | Notes |
|---|---|---|---|---|
| stage | Show {name} | switch | `enabled` | Off dims the preview and the body; the try-it row is disabled |
| stage | try-it row | 10 chips | none | See section 6 |
| Presence | Size | slider 28–96, step 1 | `size` | Hint shows `{size} px`. Four named stops under the track (S 32, M 44, L 60, XL 80) jump to that size |
| Presence | Calm mode | switch | `calm` | Hint: "Status only: no play, no pastimes, quiet" |
| Presence | Wanders | switch | `wander` | Disabled in calm mode |
| Presence | Announces to screen readers | switch | `announce` | Hint: "Reads out when it needs you, a turn ends or fails, or it goes offline". Not disabled in calm mode |
| Presence | Shows messages | switch | `speech` | Hint: "What your app tells it to say appears over its head". Not disabled in calm mode |
| Character | Temperament | segmented, 3 | `personality` and more | Calm, Balanced, Playful. A preset: apply it with `withPersonality`. Disabled in calm mode |
| Character | Colour | 6 round swatches | `palette` | The selected one has a ring in its own colour. Apply it with `withPalette`. The rose set also brings indigo clothes (`wear`), so they do not blend into its body |
| Character | Eyes | segmented, 2 | `eyeStyle` | Labelled Glossy (`anime`) and Glowing (`glow`) |
| Character | Shading | segmented, 3 | `shading` | Labelled Two-tone (`cel`), Flat (`flat`) and Soft (`soft`) |
| Character | Outfit | row of 41 text chips: None, then one per name in `OUTFITS` (40) | `wear` and `trailing` | A ready-made outfit dresses every slot and the trailing cloth at once (`withOutfit`). The chip of the outfit being worn, slot for slot, is selected; none is selected when the slots are a mix. Hint: "Dresses every slot at once; change single pieces below" |
| Character | Wearing | segmented, 4 (Head, Face, Body, Back), then a grid of tiles for the chosen place (one per name in `WARDROBE` for that slot, then any from packs) | `wear` | The segmented control only chooses which place the grid shows; it is not stored. Each tile draws the item as it is worn (`<MaruSprite kind slot />`): clothes cut to the body, a thing for its back behind it, a mask or hat where it sits. The first tile is "nothing". Hint: "One thing in each place" |
| Character | Trailing | segmented, 4 | `trailing` | Labelled None, Scarf, Cape and Ribbon. Hint: "Cloth that swings as it moves". Applies in calm mode too, like Wearing |
| A life of its own | Pastimes | switch | `pastimes` | |
| A life of its own | How often | slider 5–60, step 1 | `pastimeEveryMin` | Hint: "About every {n} min". Ends labelled Often and Rarely. Disabled when pastimes are off |
| A life of its own | Stories | switch | `stories` | Disabled when pastimes are off |
| A life of its own | Moods | switch | `life` | |
| A life of its own | Day and night | switch | `dayNight` | |
| A life of its own | Which pastimes | chip per pastime | `pastimesOff` | A pressed chip is on; an unpressed one is struck through. Disabled when pastimes are off |
| Expression | When it needs you | slider 0.4–1.5, step 0.05 | `loudness` | Hint reads Quiet below 0.7, Theatrical above 1.25, Loud between. Ends labelled Quiet and Theatrical |
| Expression | Movement | slider 0.4–1.4, step 0.05 | `motion` | Hint reads Subtle below 0.7, Lively above 1.15, Natural between |
| Expression | Sound-effect lettering | switch | `lettering` | Disabled in calm mode |
| Expression | Manga marks | switch | `marks` | Disabled in calm mode |
| Expression | Power-up form | switch | `powerUp` | |
| Expression | Superpowers | switch | `superpowers` | Hint: "Right-click or Alt+click it for a special move, a different one each time". Switching it on plays one in the preview. Disabled in calm mode |

The whole "A life of its own" group is disabled in calm mode, with "Off in calm mode" beside its heading. Disabled controls keep their stored value; calm mode does not change the object, it only overrides it while on.

**A temperament is a preset.** Choosing one (`withPersonality`) moves the behaviour controls to that temperament's values (`loudness`, `motion`, `wander`, `pastimes`, `pastimeEveryMin`, `stories`, `life`, `dayNight`, `lettering`, `marks`) and empties `fine.behavior` and `fine.emotes`. The look, the colours and `pastimesOff` stay. The person then adjusts from there.

**A colour set must be visible once chosen.** Choosing one (`withPalette`) removes `fine.colors.body` and any single colour that the new set defines itself, so the choice is not hidden behind an earlier override. Other single colours stay.

## 5. Fine tuning

Everything in the configuration that the everyday controls do not cover: 73 controls in seven sections. The panel draws them from `FINE_CONTROLS`; the tables below are that table written out, and a test fails if a control is missing from this page.

**How it is shown.** One card, one row per section: title, a one-line hint, a badge with the number of changed controls in that section, and a chevron. Pressing a row folds it open; one section is open at a time. Inside, in this order:

1. Sliders and segmented controls, one under another. Each has its label on the left and, for a slider, the current value with its unit on the right.
2. Switches, as a wrapping row of chips: pressed is on, unpressed is struck through.
3. Colours, as a two-column grid: a round well filled with the colour, then its name. The well opens the system colour picker.
4. "Reset {section}" as a quiet link, only when something in the section was changed.

Beside the group's heading: "Every other dial", or "Reset {n} changed" as a link once anything was changed.

**What a control shows.** Its own value if the person set one (`isFineSet`), otherwise the value in effect from the palette and the temperament (`fineValue`). So before anything is touched every control shows the truth, and changing the temperament moves them.

**Changed controls are marked** and can be handed back one at a time. A changed slider or segmented control has its value in the strong text colour and a small ↺ button after it; a changed chip carries a dot in the accent colour; a changed colour has its name in bold and a ↺ button. ↺ calls `setFine(settings, control, undefined)`.

**A colour that follows another** (shading and highlight follow the body; dots and rings follow the text colour) shows a hatched well and the word "auto" until one is picked.

**Disabled.** In calm mode every control whose key starts with `fine.behavior` or `fine.emotes` is disabled. "Wandering range" is disabled while Wanders is off.

**The tables.** "Range" is in the unit shown to the person. "Shows by default" is for the balanced temperament and the classic colour set. Where "Becomes" has a multiplier, the stored value is the shown value times that.

**Colours** (every colour, one at a time)

| Control | Key | Kind | Range | Shows by default | Becomes |
|---|---|---|---|---|---|
| Body | `fine.colors.body` | colour | hex | `#4f6ef7` | `colors.body` |
| Shading | `fine.colors.shade` | colour | hex | auto | `colors.shade` |
| Highlight | `fine.colors.highlight` | colour | hex | auto | `colors.highlight` |
| Eyes | `fine.colors.eye` | colour | hex | `#161a3a` | `colors.eye` |
| Eyes when it needs you | `fine.colors.eyeOnAttention` | colour | hex | `#2b1b04` | `colors.eyeOnAttention` |
| Mouth | `fine.colors.mouth` | colour | hex | `#3b1232` | `colors.mouth` |
| Blush | `fine.colors.blush` | colour | hex | `#ff86b0` | `colors.blush` |
| Needs you | `fine.colors.attention` | colour | hex | `#f5a524` | `colors.attention` |
| Failed | `fine.colors.error` | colour | hex | `#e5484d` | `colors.error` |
| Offline | `fine.colors.muted` | colour | hex | `#7d828d` | `colors.muted` |
| Power-up | `fine.colors.power` | colour | hex | `#25bfff` | `colors.power` |
| Power-up core | `fine.colors.powerCore` | colour | hex | `#e9fbff` | `colors.powerCore` |
| Dots and rings | `fine.colors.ink` | colour | hex | auto | `colors.ink` |
| Outlines | `fine.colors.outline` | colour | hex | `#17181f` | `colors.outline` |
| Paper white | `fine.colors.paper` | colour | hex | `#ffffff` | `colors.paper` |
| Sparkles | `fine.colors.spark` | colour | hex | `#ffc83d` | `colors.spark` |
| Hearts | `fine.colors.love` | colour | hex | `#ff5d8f` | `colors.love` |
| Sweat drops | `fine.colors.drop` | colour | hex | `#6cc3ff` | `colors.drop` |
| Shadow | `fine.colors.shadow` | colour | hex | `#000000` | `colors.shadow` |
| Wearable | `fine.colors.wear` | colour | hex | `#ff6b57` | `colors.wear` |
| Wearable trim | `fine.colors.wearAccent` | colour | hex | `#ffffff` | `colors.wearAccent` |

Eyes shows `#161a3a` in the default look. With Eyes set to Glowing (`eyeStyle` `glow`) it shows `#ffffff` instead, unless the colour set or the person gives one.

**Face** (eye shape, gaze, blinking, blush and mouth)

| Control | Key | Kind | Range | Shows by default | Becomes |
|---|---|---|---|---|---|
| Eye width | `fine.look.eyeWidth` | slider | 3 to 10, step 0.2 | 8.4 | `look.eyeWidth` |
| Eye height | `fine.look.eyeHeight` | slider | 6 to 22, step 0.5 | 19 | `look.eyeHeight` |
| Eye spacing | `fine.look.eyeSpacing` | slider | 5 to 13, step 0.2 | 10.4 | `look.eyeSpacing` |
| Eye position | `fine.look.eyeY` | slider | -10 to 6, step 0.5 | -2.5 | `look.eyeY` |
| Eye lean | `fine.look.eyeLean` | slider | -25 to 25, step 1 (°) | 7 | `look.eyeLean` |
| Gaze travel | `fine.look.eyeReach` | slider | 0 to 1.5, step 0.05 | 1 | `look.eyeReach` |
| Blinking | `fine.behavior.blinkRate` | slider | 0 to 3, step 0.05 | 1 | `behavior.blinkRate` |
| Blush | `fine.look.blush` | chip |  | on | `look.blush` |
| Mouth | `fine.look.mouth` | chip |  | on | `look.mouth` |
| Darting gaze | `fine.behavior.saccades` | chip |  | on | `behavior.saccades` |

**Body** (shade depth, shape, hands and feet)

| Control | Key | Kind | Range | Shows by default | Becomes |
|---|---|---|---|---|---|
| Shade depth | `fine.look.shadeDepth` | slider | 0 to 2, step 0.05 | 1 | `look.shadeDepth` |
| Shape changing | `fine.look.morph` | slider | 0 to 1, step 0.05 | 1 | `look.morph` |
| Highlight | `fine.look.highlight` | chip |  | on | `look.highlight` |
| Shadow | `fine.look.shadow` | chip |  | on | `look.shadow` |
| Hands | `fine.look.hands` | chip |  | on | `look.hands` |
| Feet | `fine.look.feet` | chip |  | on | `look.feet` |

**Around it** (props, rings, dots and ripples)

| Control | Key | Kind | Range | Shows by default | Becomes |
|---|---|---|---|---|---|
| Prop size | `fine.look.propScale` | slider | 0.5 to 1.5, step 0.05 | 1 | `look.propScale` |
| Tool props | `fine.look.activityProps` | chip |  | on | `look.activityProps` |
| Moment props | `fine.look.momentProps` | chip |  | on | `look.momentProps` |
| Asleep in its clothes | `fine.behavior.sleepStyle` | segmented | `plain` Plain, `settled` Settled, `signature` Signature | `signature` | `behavior.sleepStyle` |
| Rings | `fine.look.rings` | chip |  | on | `look.rings` |
| Dots for tools | `fine.look.electrons` | chip |  | on | `look.electrons` |
| Trails | `fine.look.trails` | chip |  | on | `look.trails` |
| Ripples | `fine.look.ripples` | chip |  | on | `look.ripples` |

**Motion** (bounce, snap, fidgets and how it answers the pointer)

| Control | Key | Kind | Range | Shows by default | Becomes |
|---|---|---|---|---|---|
| Reduced motion | `reducedMotion` | segmented | `auto` System, `on` Always, `off` Never | `auto` | prop `reducedMotion` |
| Bounce | `fine.behavior.bounce` | slider | 0 to 1.5, step 0.05 | 1 | `behavior.bounce` |
| Softness | `fine.behavior.jelly` | slider | 0 to 1.5, step 0.05 | 1 | `behavior.jelly` |
| Snap | `fine.behavior.snap` | slider | 0 to 1, step 0.05 | 0.35 | `behavior.snap` |
| Fidgets | `fine.behavior.fidgets` | slider | 0 to 3, step 0.05 | 1 | `behavior.fidgets` |
| Wandering range | `fine.behavior.roam` | slider | 0 to 3, step 0.05 | 1 | `behavior.roam` |
| Follows your pointer | `followPointer` | chip |  | on | prop `trackCursor` |
| Poke, pet and drag | `touchable` | chip |  | on | prop `interactive` |
| Perks up on hover | `fine.behavior.hover` | chip |  | on | `behavior.hover` |
| Gets bored | `fine.behavior.boredom` | chip |  | on | `behavior.boredom` |
| Superpowers framed for | `fine.behavior.superpowerStage` | slider | 0 to 200 px, step 10 | 110 px | `behavior.superpowerStage` |
| In a superpower it wears | `fine.behavior.superpowerWear` | segmented | `costume` The move’s costume, `bare` Nothing, `own` Its own clothes | `costume` | `behavior.superpowerWear` |

**Timing** (when it sleeps, gets bored and waves at you)

| Control | Key | Kind | Range | Shows by default | Becomes |
|---|---|---|---|---|---|
| Falls asleep after | `sleepAfterMin` | slider | 1 to 120, step 1 (min) | 30 | engine option `sleepAfterMs` (× 60 000) |
| Gets bored after | `fine.behavior.boredAfterMs` | slider | 0.5 to 10, step 0.5 (min) | 2 | `behavior.boredAfterMs` (× 60 000) |
| Wakes for pastimes | `fine.behavior.pastimeWakeMs` | slider | 0 to 240, step 15 (min) | 60 | `behavior.pastimeWakeMs` (× 60 000); 0 never wakes for one |
| First wave | `fine.behavior.needsFirstWaveMs` | slider | 5 to 120, step 5 (s) | 20 | `behavior.needsFirstWaveMs` (× 1 000) |
| Waves again from | `fine.behavior.needsRepeatFromMs` | slider | 10 to 300, step 10 (s) | 60 | `behavior.needsRepeatFromMs` (× 1 000) |
| Then every | `fine.behavior.needsRepeatEveryMs` | slider | 4 to 60, step 1 (s) | 12 | `behavior.needsRepeatEveryMs` (× 1 000) |

**Emotes** (which little symbols it may show)

| Control | Key | Kind | Range | Shows by default | Becomes |
|---|---|---|---|---|---|
| z z z | `fine.emotes.sleep` | chip |  | on | `behavior.emotes.sleep` |
| ! and ? | `fine.emotes.attention` | chip |  | on | `behavior.emotes.attention` |
| Thought bubble | `fine.emotes.thinking` | chip |  | on | `behavior.emotes.thinking` |
| Idea bulb | `fine.emotes.idea` | chip |  | on | `behavior.emotes.idea` |
| Sparkles | `fine.emotes.celebrate` | chip |  | on | `behavior.emotes.celebrate` |
| Confetti | `fine.emotes.confetti` | chip |  | on | `behavior.emotes.confetti` |
| Hearts | `fine.emotes.love` | chip |  | on | `behavior.emotes.love` |
| Dizzy stars | `fine.emotes.dizzy` | chip |  | on | `behavior.emotes.dizzy` |
| Sweat drop | `fine.emotes.sweat` | chip |  | on | `behavior.emotes.sweat` |
| Whistled notes | `fine.emotes.music` | chip |  | on | `behavior.emotes.music` |


## 6. The preview

The preview is a real `<Maru>` on its own engine, given `settingsToProps(value)`, so every change shows at once. Never drive the user's real avatar from the panel.

Each try-it chip resets the preview engine, sends a few events, and where needed sends more after a delay to put it back:

| Chip | Sends | Then, after |
|---|---|---|
| Think | `thinking_start` | 2.6 s: `turn_stopped` |
| Work | `tool_start {id, kind: 'shell'}` | 3.2 s: `tool_end`, `turn_stopped` |
| Done | `message_sent`, `turn_done` | |
| Fail | `message_sent`, `turn_failed` | |
| Needs you | `needs_input {reason: 'approval'}` | 3.6 s: `input_resolved` |
| Sleep | `sleep` | 4 s: `user_active` |
| Pastime | `pastime` | |
| Superpower | `superpower` (one at random). Disabled unless `superpowers` is on | |
| Power | toggles the preview's `powered` prop, and thinks for 3.2 s so there is something to blaze for | |
| Say | `say` with the text "Tests passed" | 3 s: `hush`. Disabled while Shows messages is off | |

While a timed trial runs, `activity` is sent every 300 ms so the preview looks alive. Starting another trial cancels the timers of the last.

Two controls also answer through the preview:

- Switching a pastime **on** plays that pastime.
- Letting go of the "When it needs you" slider shows `needs_input` for 3 s at the new loudness.

## 7. Look and feel

- **Accent.** The accent is the chosen palette's body colour, so the panel recolours as the colour is picked. It is `fine.colors.body` when that is set. It is used for: switches that are on, the filled part of slider tracks, the selected swatch's ring, the selected wardrobe tile, pressed chips, the dot on a changed chip, the stage tint, and focus rings. Badges are a tint of it with normal text on top, never white on the accent, so they stay readable on a yellow avatar.
- **Surfaces.** Three steps: the panel background, a slightly raised card for each group, and a recessed track for sliders and segmented controls. Borders are hairlines at about 9% of the text colour.
- **Controls.** Switch 38 × 22 with an 18 px knob that slides with a little overshoot. Segmented control with one thumb that slides between options. Slider with a 6 px track and an 18 px knob. Swatches 26 px round. Wardrobe tiles 52 px. Chips are pills at 12 px text. Fold rows are 44 px with a 7 px chevron that turns from right to down. Colour wells are 24 px round with a hairline border.
- **Type.** System UI, 13 px base. Headings 11 px uppercase, tracked out, muted. Hints 11.5 px, muted.
- **Motion.** 120 to 240 ms eases on colour, position and size; none when the system asks for reduced motion.
- **Themes.** `theme="auto"` follows the system; `light` and `dark` force one. Everything is driven by variables you can override: `--maru-panel-bg`, `--maru-panel-raised`, `--maru-panel-fg`, `--maru-panel-muted`, `--maru-panel-line`, `--maru-panel-track`, `--maru-panel-radius`.

| | Light | Dark |
|---|---|---|
| background | `#ffffff` | `#16181f` |
| raised | `#f5f6f9` | `#1e212b` |
| text | `#14161d` | `#eef0f6` |
| muted | `#6a7183` | `#969db0` |
| hairline | text at 9% | white at 9% |
| track | text at 12% | white at 14% |

## 8. Accessibility

- Switches are `role="switch"` with `aria-checked` and a label. Segmented controls, swatches and the wardrobe are `role="radiogroup"` of `role="radio"` items with `aria-checked` and a name each. Each group is one Tab stop: the checked item, or the first when none is checked. Left and Up select the previous item, Right and Down the next, wrapping round; Home and End select the first and the last. Focus follows the selection, and disabled items are skipped. Chips that toggle carry `aria-pressed`.
- Sliders are native range inputs with a visible label bound by `for`/`id`.
- A fold row is a button with `aria-expanded` and `aria-controls`; its badge has a label ("2 changed"). Each ↺ button is labelled "Reset {control}". Colour wells are native colour inputs with the control's name as their label.
- Everything is reachable and operable from the keyboard, with a visible focus ring in the accent colour.
- A disabled control is really disabled, not just dimmed.
- Colour is never the only sign of a choice: selected items also have a ring, a border or a weight change, and switched-off pastimes are struck through.

## 9. Checking a rebuilt panel

1. Mount the rebuilt panel and `<MaruSettings>` side by side on the same `value`. Operate every control in one; the other must follow, and the object must be identical.
2. For each key in section 2, set it from the rebuilt panel and compare the result of `settingsToProps` with the "Becomes" column.
3. Do the same for every row in section 5: set it, compare with "Becomes", press ↺ and confirm the key is gone from `fine`.
4. Pass hostile input through `sanitizeSettings` (an empty object, `null`, numbers as strings, values far out of range, an unknown palette, a `pastimesOff` with names that do not exist, a `fine` with unknown keys or colours that are not hex) and confirm the panel renders the defaults for each.
5. Choose each temperament and each colour set and compare the object with `withPersonality` and `withPalette`.
6. Turn calm mode on: the controls listed as disabled in sections 4 and 5 are disabled, and turning it off again restores them with their values unchanged.
7. Check both themes, and the keyboard alone.
