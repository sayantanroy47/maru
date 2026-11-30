# Changelog

This project follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- `Animator.nextMoveIn`: how long after the frame just made the animator next starts a motion on its own clock (a blink, a fidget, the eyes moving to look somewhere new), or `Infinity`. A renderer that draws seldom at rest can draw at that moment.
- Outfits, palettes and temperaments from packs: `MaruPack.outfits`, `palettes` and `personalities`, and `registerOutfits`, `registerPalettes` and `registerPersonalities`, with `OutfitDef`, `PaletteDef` and `PersonalityDef`. Each is found by name beside the built-in ones (`outfitNamed`, `paletteNamed`, `personalityNamed`), listed after them (`outfitNames`, `paletteNames`, `personalityNames`), offered in the settings panel under its title, and kept in stored settings even while its pack is not loaded. `look.outfit`, the `palette` and `personality` props and the settings take `OutfitId`, `PaletteId` and `PersonalityId`, which name either.
- A pack's pastime can do everything the built-in ones do: `StageKit.draw` (a prop exactly where it is put, not brought out and put away), `StageKit.ripple` (a ripple through the soft body), `StageKit.emit` (a particle exactly as given) and `PastimeDef.dozes` (a hat and glasses slip while its eyes are shut). The built-in pastimes are written in exactly this shape; each, registered again as a pack pastime, plays every version frame for frame the same (`src/core/pastimes/pastimes-as-packs.test.ts`).
- A pack's feeling can do everything the built-in ones do: `FeelingDef.marks` (marks that stay while it plays, with `FeelingMarks`), `FeelingDef.eyes` (eyes replaced by a drawing), `FeelingDef.handsFirst` (hands that win over waving for an answer), `FeelingKit.letter` options (`LetterOptions`: tone, scale, delay), `FeelingKit.flash`, and `FeelingMoment.elapsed`. The built-in feelings are now written in exactly this shape and go through the same path; each, registered again as a pack feeling, acts frame for frame the same (`src/core/feelings/feelings.test.ts`).
- `FeelingDef.traits` (`FeelingTraits`): a pack's feeling can bring the marks the built-in feelings have, drawn by the avatar itself. `gloom` is `'cloud'` (as `sad`) or `'tears'` (as `cry`), `impact` gives focus lines as it begins (as `shock`, `determined` and `angry`), and `heartEyes` gives hearts for eyes (as `love`). The built-in feelings now take these marks from the same table, so the two can no longer drift apart.
- `WearableDef.settle`: a pack's wearable can settle when its wearer falls asleep, as the built-in pieces do, with the same `Settle` they use. Before, a pack's wearable always stayed as it was worn.
- `PASTIME_RESTS` and `PastimeRest`: what each built-in pastime does for its fatigue and stress, as data in the terms a pack's pastime uses (`rests`, `restsBadly`). It was a switch inside `afterPastime`.
- `EMOTION_LIFTS`: which built-in feelings cheer it up and which sadden it, as data beside `EMOTION_MS`. The engine used to keep that list to itself.
- `PastimeDef.restsBadly`: what a pack's pastime does for its inner life when it does not go well. Before, only one that went well could do anything.
- Frame-parity tests under `parity/`. Every built-in feeling, pastime (in every version and mood), piece of the wardrobe, outfit, superpower and agent state is played on the seeded simulator, and its frames are fingerprinted, along with the inner life it leaves behind. A few takes go through the mounted `<Maru>` component and fingerprint its markup. A change that alters what is drawn fails the take that shows it. They are there so the built-in content can be moved onto the pack API without anything changing on screen.

### Performance

- Numbers written into paths and transforms are turned into text about three times as fast, with exactly the same text (`fixed2`, `fixed3` in `src/core/format.ts`, checked over millions of values). Painting a frame takes 15–36% less script time in every situation, and a powered-up frame about a quarter less at the median. In a real browser the main thread does 6–16% less work per second idle, asleep, waiting and during a pastime.
- The electrons and the hands no longer make iterators, sort copies or new arrays every frame.
- Frames come as often as the motion needs (`src/react/frame-motion.ts`). The frame loop measures how fast the fastest thing on screen is moving and spaces its frames so that thing steps about three quarters of a pixel: between 60 a second and 30 while anything moves, and between 30 and 7.5 at rest, when only its breathing and a sleeper's z's move. A thinking avatar, one waiting for an answer and most feelings draw at 30; electrons, anything else that moves fast, the power-up and every superpower draw at 60 as before. An event or a touch brings full rate at once. Blinks, fidgets and pastimes go by the clock, so they come as often as before (see the next entry for how a resting avatar catches each one's start). Stepped at 30 and at 60 frames a second, the simulator shows the same symbols on screen in every situation but the power-up, whose embers thin out; that is why it keeps full rate. In headless Chrome on a 144 Hz display at 44 px, the page, its compositor and the GPU process together do half the work asleep, about 55% less idle, about 42% less thinking and about 29% less waiting for an answer. Working, with electrons going round, is unchanged. The mounted-component parity takes have new fingerprints: calm stretches have half the frames, and a symbol can appear a frame earlier or later than it did.
- At rest it draws as few as 7.5 frames a second where it drew 15, as far as its motion allows: asleep at 44 px, about 12 a second where it drew 16. It wakes for the moment a blink, a fidget or a new glance begins (`Animator.nextMoveIn`), so each is drawn from its start; before, a blink could be seen up to a resting frame late with its shutting skipped. The frame a blink begins, its lids still open, no longer counts as rest, nor does the frame the eyes are given somewhere new to look. Measured in a real Chrome window (the engine Electron uses) on a 144 Hz display at 44 px, three runs of each version taken in turn, the page and the GPU process do about 13% less work idle (84 ms a second against 97) and about 9% less asleep (60 against 66, from runs that spread widely); thinking and working are within the noise. The mounted-component parity takes `idle`, `a turn with tools, then joy` and `a superpower` have new fingerprints: their resting stretches draw fewer frames, and where both versions drew, the markup is the same but for numbers up to 0.25 view units apart as a spring settles.
- The pointer moving elsewhere in the window no longer draws a frame at every refresh of the display. It ends a rest, and the eyes follow at the rate their own motion needs.
- The frame loop wakes where the browser gives it the fewest frames it has no use for (`src/react/frame-pacing.ts`). A frame three or more refreshes after the last one costs one animation-frame callback where it cost two. A frame every two refreshes (72 a second on a 144 Hz display, 60 on 120 Hz) still costs a callback in between: Chromium answers a request made in the refresh after a frame at once, whatever is asked.
- The display's refresh interval is measured as the mean of the gaps that agree, and refined from frames far apart. The shortest gap alone read up to 3% short, which over a sleep of ten refreshes is most of a refresh's margin.

### Changed

- The superpowers are a file for each set of moves, named by what is in them (`superpowers/sports.ts`, `superpowers/young-ninja.ts`, …), and their drawings a file of the same name under `sprites/superpowers/`. The props for the pastimes and the marks for the feelings are named the same way. Move names and the order they are picked in are unchanged.

- One shape for a pastime, built in or from a pack: `PastimeDef` takes `rests`, `restsBadly`, `dozes` and `title`; `PastimeVersion` may end on any feeling, a pack's too; `StageKit.put` draws a pack's drawings too. `PackPastimeDef`, `PackPastimeVersion` and `PackStageKit` are kept as deprecated names for the same types.

- The built-in feelings each have a file of their own under `src/core/feelings/`, written in one shape close to a pack's feeling: pose, mouth, hands, what it does as it begins, the marks that stay while it plays, and eyes of its own. Before, each feeling was spread over half a dozen switches in the renderer. Nothing changes on screen: every parity take is the same, frame for frame.
- The built-in pastimes each have a file of their own under `src/core/pastimes/`, named after the pastime: all 39 in the shape of a pack's pastime (`ms`, `versions`, `leans`, `pose`, `stage`), and `pastimes.ts` only schedules them. Before, 25 were drawn inside two switches of 1 500 and 1 900 lines in the scheduler, with their lengths, versions and leanings in tables beside it, and the other 14 lived seven to a file. Nothing changes on screen: every parity take is the same, frame for frame, and so is the inner life each version leaves.
- A pastime's `pose` and `stage` are handed the same `PoseMoment` and `StageKit` objects every frame, filled in again, instead of new ones. Read from them during the call; do not keep them. A frame of a pastime is faster for it, by up to a tenth.
- `MAX_SPRITE_SHAPES` is 64; it was 16. A drawing's paths are built once, when it first shows, and only moved after that, so the higher limit costs elements on the page, not work per frame. `MAX_PROP_SHAPES` stays 16.

### Removed

- 64 superpower drawings no move drew any more, and the shapes only they were made of. Nothing that is drawn changes.

## [2.0.1] - 2026-11-29

Documents and package details only. The code is the same as 2.0.0.

### Fixed

- The README's animations show on the package's npm page. They were addressed relative to the repository, which the registry cannot follow; each now has a full address.
- `package.json` names the repository, its home page and where to report a problem, so the npm page links to them.
- The README says the package is on the public npm registry and gives `npm install maru-kit` first. It said nothing had been published.
- `API.md` gives the console prefix of `defineProps` as `[maru]`, which is what it writes. It said `[maru-kit]`.

## [2.0.0] - 2026-11-29

### Changed

- The package is now called `maru-kit`; it was `maru-buddy`. Every import changes with it: `maru-buddy` becomes `maru-kit`, and `maru-buddy/core`, `maru-buddy/dom` and `maru-buddy/superpowers` become `maru-kit/core`, `maru-kit/dom` and `maru-kit/superpowers`. A pack lists `maru-kit` as its peer dependency. Nothing else in the API changed, which is why the entries below still say `maru-buddy`.
- `defineProps` reports under `[maru]`, like every other message, instead of `[maru-buddy]`.

## [1.0.0] - 2026-11-29

### Added

- Asleep in its clothes. Each piece of the wardrobe settles in its own way when its wearer falls asleep: hats slide low and tilt, a crown slips, a halo dims, ears droop, glasses slip, a monocle dangles, wings fold, a staff, sword, guitar or scroll is laid on the ground, and a cape becomes a blanket. Eight outfits worn whole (`astronaut`, `hermit`, `knight`, `wizard`, `dj`, `cat`, `angel`, `ninja`) sleep in a way of their own. `behavior.sleepStyle` (`plain`, `settled` or `signature`, the default) chooses how much of it happens, and the settings panel has it as "Asleep in its clothes". Exported with `Settle`, `SETTLES`, `settleOf`, `settleFor`, `SIGNATURE_SLEEPS`, `SignatureSleep`, `SIGNATURE_SETTLES`, `signatureSleep`, `SLEEP_STYLES` and `SleepStyle`.
- `Frame.trailsOpacity` (also on `FlairFrame`): how solid the trailing cloth is. A renderer of your own multiplies the trail paths by it.
- Talking with it: `createConversation(engine, { listen, answer, ... })` runs a voice-in, answer-out exchange through the engine, with phases, interruption, timeouts, errors, history, `ask`, `toggle` and `subscribe`. The host supplies `listen` (speech to words) and `answer` (words to an answer). `<Maru conversation={...} />` adds "Talk" to the action menu and shows what is heard and answered over the avatar. `examples/talk.ts` has a browser speech-recognition `listen` and an endpoint `answer`.
- The talk events `listen_start`, `listen_level`, `heard`, `listen_end`, `answer_start`, `answer`, `answer_end` and `talk_end`, for hosts that drive the exchange themselves. Snapshot fields `talk`, `talkText` and `talkStreaming`, view fields `talkSince` and `talkLevel`, `explain().talk`, and the `listenTimeoutMs` (15 000) and `answerTimeoutMs` (30 000) engine options.
- Packs: `registerPack(pack)` adds wearables, feelings, pastimes, drawings and superpowers from a `MaruPack` in one call. `registerWearables`, `registerPastimes`, `registerFeelings`, `registeredPacks`, `wearableNames`, `pastimeNames`, `feelingNames` and `isPackName` are exported with their definition types. `examples/pack-example.ts` is the template for a pack published as its own package.
- `behavior.jelly`, a soft body (default 1): it squashes on landing, ripples from a poke, stretches when dragged or thrown and settles in about a second and a half. Set it to 0 for a rigid body. The settings panel calls it Softness.
- `look.trailing`, something that trails and swings behind the body: `none` (default), `scarf`, `cape` or `ribbon`. Exported with `TRAILING`, `TrailingName`, `Frame.trails`, `TrailFrame` and `MAX_TRAILS`.
- Wardrobe slots: `look.wear` puts one thing in each of four slots, `head`, `face`, `body` and `back`, and `look.trailing` is a fifth piece of cloth. Each takes a name from `WARDROBE` for its slot, or one a pack registered there. Exported with `WEAR_SLOTS`, `WearSlot`, `WARDROBE`, `WearName`, `WearId`, `Wearing`, `NOTHING_WORN`, `WearInfo`, `wearInfo`, `slotOf`, `wearChoices`, `wornIn`, `wearing`, `WEARABLE_PLACES`, `withWear` and `LookOverrides`. The rose palette brings its own indigo clothing colour (`wear`), so clothes do not blend into its body.
- Eighty-nine new things to wear across the four slots, 117 built-in in all (48 for `head`, 14 for `face`, 44 for `body` and 11 for `back`), against the 28 original wearables. The last eighteen (`peakedCap`, `bandana`, `topknot`, `racingHelmet`, `leafCrown`, `sleepMask`, `schoolJacket`, `fieldJacket`, `jersey`, `blazer`, `raincoat`, `cardigan`, `pufferCoat`, `tankTop`, `cheerTop`, `poloShirt`, `longCoat`, `quiver`) were added for the superpowers' costumes and are ordinary wardrobe pieces like the rest. Body clothes are laid out to the rule for the body's outline and the face, and are built round one bold shape for a size of 28 to 44 pixels.
- Outfits: `look.outfit` dresses every slot and `trailing` in one go, with 40 outfits: `wizard`, `chef`, `astronaut`, `ninja`, `detective`, `pirate`, `samurai`, `scientist`, `pyjamas`, `knight`, `viking`, `royal`, `angel`, `superhero`, `cowboy`, `builder`, `farmer`, `sailor`, `artist`, `bee`, `cat`, `dj`, `winter`, `graduate`, `magician`, `fairy`, `rocker`, `aviator`, `holiday`, `unicorn`, `festival`, `demon`, `fighter`, `shinobi`, `wanderer`, `slayer`, `pilot`, `hermit`, `elite` and `magical`. Exported with `Outfit`, `OUTFITS`, `OutfitName`, `OUTFIT_NAMES`, `outfitNamed`, `outfitOf` and `withOutfit`.
- `Frame.clothes` and `Frame.behind`, two new layers of a frame (also on `FlairFrame`): clothes on the body and things on the back. Capped at `MAX_CLOTHES` and `MAX_BEHIND`, both 4.
- `MaruSprite` takes `slot`, to draw an item as it is worn in that slot.
- Settings panel: an Outfit row, a Wearing row with a control for each slot and a grid of tiles, and pack wearables listed under their places.
- Packs: a wearable's `place` may be `body` or `back` as well as `top`, `face` and `head`. `wearChoices(slot)` lists what can be worn in a slot.
- The look tool takes `outfit=` (or `outfit=all`), `item=` and a `dress=` extra in its query: `dress=` dresses the avatar in an outfit for any other view.
- `say` takes an optional `emotion`, which it acts out as it speaks. The `maru-buddy/dom` handle's `say` takes `number | { ms?, emotion? }`.
- Superpowers load on demand. `loadSuperpowers()` fetches them the first time they are wanted, `registerSuperpowers()` takes a library you carry in your own bundle, and `superpowersLoaded()` reports whether they are in.
- `maru-buddy/superpowers` entry point exporting `SUPERPOWER_LIBRARY`, for bundling the superpowers with the application instead of fetching them.
- More than 200 staged superpower moves, with physics, a pinned camera that glides between stages, and a guard against a move repeating itself.
- `maru-buddy/dom` entry point with `mount(container, options)` for pages not written in React. It returns a handle with `engine`, `send`, `say`, `hush`, `update` and `unmount`. React and React DOM are still needed.
- `say` and `hush` events: a few words over the avatar's head, at most `MAX_SPEECH_CHARS` (140) characters, optionally with a length in `ms`. The snapshot carries `speech`, and the view carries `speechSince` and `speechUntil`. The `speech` prop on `Maru` and the `speech` setting turn the bubble off.
- Two GitHub workflows, `check` and `release`. Both run only when started by hand. `release` is a dry run unless its `dry_run` input is turned off, and publishing needs the `NPM_TOKEN` repository secret.
- `stuckAfterMs` engine option and `onStuck` callback. When a turn, tool call or subagent stays open with nothing heard from the agent for that long, it is closed quietly and `onStuck` is told what was open. Off by default. The snapshot counts these in `gaveUp`.
- `reactionMs` engine option, to set how long each reaction plays (100 ms to 10 s).
- Engine timing options: `typingHalfLifeMs`, `energyPerEvent`, `verdictDedupeMs`, `drowsyMs`, `pokesForDizzy` and `pokeWindowMs`. Their defaults match the previous fixed values.
- `announce` prop on `Maru` and `announce` setting. When on, the avatar announces to screen readers, politely, when it needs the user, when a turn ends or fails, and when it goes offline.
- Settings carry a `version` (`SETTINGS_VERSION`, currently 2). `sanitizeSettings` migrates stored settings from older shapes, one version at a time.
- Stored life records carry a version (currently 1). A record written by a version this code does not know is ignored rather than guessed at.
- `LICENSE` (Apache-2.0) and `NOTICE` are shipped in the package, along with this changelog.

### Changed

- While a superpower plays, what the avatar wears comes off in a puff, it wears the move's own costume, and its own clothes return when the move ends, so a move's costume is not piled on top of an outfit. A move names its costume in `SuperpowerDef.costume` (a `Costume`: any of the wardrobe's slots and the trailing cloth); a move without one is played bare; 151 of the 208 built-in moves have one. `behavior.superpowerWear` (`costume`, `bare` or `own`; "In a superpower it wears" in the settings panel) chooses, and `SUPERPOWER_WEAR` lists the values. `FlairFrame.trailing` carries the costume's trailing cloth while it is worn.
- Asleep, the nightcap is now for a bare head: a hat stays on and settles. Set `behavior.sleepStyle` to `plain` for the earlier behaviour, where the nightcap takes the place of a hat on top.
- A `sleep` request is lifted only by a person: typing, a message, a poke, an answer, a request to play. The agent working by itself (`thinking_*`, `stream_*`, `activity`, the turn verdicts, tool calls, subagents, `needs_input`, `compact_*`, `offline`, `online`) shows its states over the sleep while they last, and then it goes back to sleep, instead of staying awake for `sleepAfterMs`.
- A time given with an event more than a second ahead of the engine's clock is taken as now. It was more than a minute, and a time between the two moved the engine's time line ahead for good.
- `AvatarSnapshot` carries `emotion`, the feeling acted out while the reaction is `express`, so a change of feeling is a change of snapshot.
- `subscribe` listeners are also called for a request to play a pastime or a superpower, and for the same words said again, which do not change the snapshot.
- `read().tools` and `read().subagents` are frozen copies, and a new list is handed out whenever anything in one changes, including a call ending, so they can be compared by identity.
- `describeSnapshot` puts waiting on the user ahead of any reaction: "waiting for your approval" rather than "finished" while both are true.
- `explain().why` is worked out by the same reasoning that chooses the state, so the two always agree.
- The z’s of a sleeping avatar may be another drawing (`note`) or lettering (`sfx` with `text` and `tone`), and start from wherever what it wears says.
- **Breaking:** `SUPERPOWERS` and `SUPERPOWER_NAMES` are empty until the superpowers are loaded. Call `loadSuperpowers()` or `registerSuperpowers()` before reading them.
- **Breaking:** `AvatarSettings` has four new fields, `version`, `announce`, `speech` and `trailing`. Build settings from `DEFAULT_SETTINGS` or pass them through `sanitizeSettings`, rather than writing the object out in full.
- **Breaking (TypeScript only):** `EmotionId`, `PastimeId` and `WearableId` now accept pack names as well as the built-in ones, and the engine's events and view and the settings use them. The built-in types `Emotion`, `PastimeName` and `WearableName` are unchanged. Code that switches exhaustively over a feeling, pastime or wearable read from the engine or the settings needs a default case.
- The default look now wobbles, because `behavior.jelly` defaults to 1. Set `behavior={{ jelly: 0 }}` for the rigid body of earlier versions.
- The action menu lists "Talk" first when a `conversation` is given. Its other items are unchanged.
- The superpowers are a separate chunk, fetched when first wanted: 2.66 MB raw, 722 kB gzipped. What an application loads up front is 832 kB raw, 221 kB gzipped.
- The type declarations in `dist/` total about 0.28 MB, down from 1.45 MB.
- The package is published under Apache-2.0 with an author field, and `private` is removed so it can be published.
- The `src/` folder and its test files are no longer in the package. The package ships `dist/`, the examples (without their tests), the documentation, `LICENSE` and `NOTICE`.
- React and React DOM 18 or later are optional peer dependencies. `maru-buddy/core` needs neither.
- The package is ES modules only, with type declarations built into `dist/`. `engines` requires Node 18 or later.
- The action menu is text-only, follows the avatar while it is open, and closes when the avatar leaves the view.
- The avatar sleeps after 30 minutes without activity by default (sooner when it is tired), wakes early for a pastime, and wakes when hovered.
- Superpower names are shown as readable titles (`superpowerTitle`).
- Engine options are validated against floors and ceilings, and `maxTools` and `maxSubagents` are capped at 512.
- Settings panel: the preview is no longer read out to screen readers.
- `MAX_WORN` is 10, up from 6.
- `SETTINGS_VERSION` is 2, up from 1. `sanitizeSettings` migrates a version 1 object: its `wearable` moves into `wear` in the slot it belongs to.
- `MaruProps.look` is typed `LookOverrides`: any look setting, and any slot of `wear`. `AvatarLook` gains `wear` and `outfit`, and `WearablePlace` gains `body` and `back`.
- **Breaking:** `AvatarSettings.wearable` is replaced by `AvatarSettings.wear`. Stored settings are migrated by `sanitizeSettings`; code that reads or writes `settings.wearable` must use `settings.wear`. A renderer of your own must draw the two new frame layers, `Frame.clothes` and `Frame.behind`, to show clothes and back items.

### Fixed

- It never fell asleep with the default settings. Every pastime that finished restarted the sleep timer, and pastimes (every 15 to 20 minutes) come sooner than sleep (30 minutes), so an unattended avatar played all night. Now only a pastime it woke itself for keeps it up afterwards. A quiet day: it plays while it is up, sleeps after half an hour, wakes itself a minute before the next pastime while someone was about within the hour, stays up half an hour after it, then sleeps on.
- Having woken itself for a pastime it stays up until it has played it, however short `sleepAfterMs` is. With a one-minute sleep timer it used to drop off again in the minute it woke ahead of the pastime, and wake a second time in the same frame.
- A pastime that came due in its last drowsy minute woke it in the very frame it dropped off. One due within two minutes of a nap beginning is now missed.
- A pastime slept through, with nobody about for longer than `pastimeWakeMs`, stayed overdue and woke it the moment a pointer moved elsewhere in the window. It is now skipped.
- A pointer moving before the first frame after a long time in the background (`user_active`) kept it awake when it should have been found asleep.
- `needsReason` kept the reason of a request that had been answered: with an approval and a question both waiting, answering the question left it "waiting for your answer". It now shows the newest request still waiting.
- A late or repeated `answer` arriving after `answer_end` reopened the finished answer, held it until `answerTimeoutMs` and ended it looking confused. One that holds nothing new is now ignored.
- A failed tool call lingering in view (`failedToolMs`) held the state at `working` over `streaming` and `thinking`, and a call ended by one turn's verdict made the next turn open at `working`. Only a quick call of the current turn, inside `minToolMs`, holds the state.
- A new turn started while `done` or `failed` was still playing got no `ack`, and `describeSnapshot` called the running turn finished or failed. A new turn now ends the last verdict's reaction.
- Listeners were not told when the same reaction started over (`express` twice, a second `celebrate`).
- A listener unsubscribed by another during a round of notification was still called in it, and the same function subscribed twice was one subscription that either unsubscribe removed.
- Pokes made while a more important reaction blocked `dizzy` were thrown away.
- `explain().why` could contradict `explain().state` while a state was held for `minHoldMs`. It now says the state is being held.
- `createConversation`: a first chunk of only blank lines made the engine show an empty answer being spoken, and the heartbeat replayed the last voice level every 2 seconds, so the ears pulsed in silence.
- Eyes sprang open for a frame when the state changed in the middle of a blink (a `tool_start` just after `thinking_start`), when a scheduled blink landed on the one that covers a change, and on falling asleep or being picked up mid-blink. A blink now carries on from where the lids are.
- The celebration's turn in the air snapped the face back by up to 180 degrees when another reaction took over half-way round. It now finishes the turn. A hat snapped back 54 degrees, and wings 177, when the turn ended; what it wears now goes all the way round with it (`BodyState.spin`).
- A perched avatar carried by the pointer had no stretch and its cloth hung still, because the perch reported no speed while held. The cloth also felt no drag with `behavior.jelly` at 0.
- With a scarf, cape or ribbon worn the animator was never at rest, so the renderer never dropped to its resting frame rate, asleep included. Cloth is now at rest when it only rides along with the body's breathing.
- The cloth's swing from a landing depended on the frame rate: 1.8 times as far at 90 Hz as at 60 Hz. The kick and the cloth's kept motion are now measured over the sub-step actually taken (1.44 times at 90 Hz remains, from the solver being livelier on a shorter step).
- `<Maru>` scrolled out of view drew a full frame on every pointer move anywhere on the page. It keeps to two frames a second there whatever wakes it.
- `useAvatarEngine`: a `persistKey` that changed after mount overwrote the life stored under the new key, and a stored life that was not neutral caused a hydration mismatch on `data-mood`. `MaruSettings` caused one too when the server and the reader were in different parts of the day.
- With reduced motion, dropping a perched avatar somewhere new never called `onAlignChange`.
- A drag in progress when `interactive` turned off (or `calm` on) stayed held for ever. Ctrl+click, a right-click on a Mac, opened the action menu and poked it as well.
- A clock set back was applied twice to times the engine works out from its own clock. A time read from the engine and handed back now means the same moment.
- A listener that answered every change with another change could hang the page: the limit on events sent from listeners counted only those waiting, not the whole chain. At most 1 000 are now handled for each event sent from outside.
- A request without an `id` was forgotten when one with an `id` joined it and was answered. It now stays waiting until an `input_resolved` without an id, or with an id it was never told about, answers it.
- With more tool calls or subagents than `maxTools` or `maxSubagents`, the oldest was dropped even while still running. Ones that have finished and are only still in view now go first.
- A tool call that had ended kept the state at `working` for up to `failedToolMs` after the turn was over, and was described as "waiting on subagents" with no subagents. It stays in view while the turn goes on; once the turn is over it fades out without holding the state, and the description says "working".
- A stretch with no frames (a tab in the background) was counted for its inner life as whatever came next: two hours away followed by a message counted as two hours' work. It now passes in the state it was in, and as asleep from the moment it would have dropped off.
- A `turn_failed` with no turn open lowered its spirits and raised its stress. Like `turn_done`, it now plays its reaction and changes nothing else.
- `reset` now also forgets the last verdict, the typing, the direction of the last poke and the feeling it was acting out. `offline` stays through a reset, as before.
- A pastime or superpower asked for at engine time 0 was never played, and two asked for in the same millisecond counted as one.
- Engine and config values outside their allowed range are clamped, rather than used as given.
- An unknown personality name falls back to the balanced preset instead of throwing during render.
- Overrides read from stored JSON that are `null` are treated as no overrides.
- The settings panel's try-it buttons no longer reset a host's engine. Only the panel's own engine is wiped, so a real turn on the host's engine survives a try-it.
- The action menu no longer stays where the avatar was after the page scrolls or resizes.
- The action menu does not animate under the system's reduced-motion setting when it opens below the avatar.
- Superpower staging: the wash, zoom and shake of each stage use that stage's own scale, and the hair of Destroyer's Pride Form, the arm and the fingertip stop in Silver-Eyed Dodge are corrected.
- A second question asked while the first answer is still up to be read is no longer dropped: an exchange under a new id, or an `answer_start` with no id, takes the place of an answer that is whole. This lost the second answer of `createConversation().ask()` called twice in a row.
- A `needs_input` sent just after a verdict, with no turn begun, is cleared by the next verdict instead of leaving the avatar waiting for ever.
- The same `input_resolved` sent twice no longer also answers a request that had no id.
- A `listen_level` that trails in after an exchange has ended no longer sets it listening again.
- An `answer` with only blank lines in it keeps it thinking, instead of showing an empty card.
- While it listens, the newest words heard stay on show when there are too many to fit; before, it was the first 140 characters that stayed.
- Text cut to its limit never ends on half an emoji.
- An exchange going on keeps it awake: someone speaking, or an answer arriving, for longer than `sleepAfterMs` no longer sends it to sleep in the middle.
- Late events are known for an exchange that ended up to 32 exchanges ago (was 8).
- A `tool_end` or `subagent_end` for a call no longer tracked counts as hearing from the agent, so `stuckAfterMs` does not give up on a harness that is still talking.
- New tool calls and subagents are drawn at once when a burst begins as the last one fades: `Frame.tools` and `Frame.subagents` put the running ones first and never hold more than `MAX_TOOL_ELECTRONS` and `MAX_SUBAGENT_ELECTRONS`.
- Pastimes switched back on, or a kind switched on after every kind was off, wait a fresh gap instead of playing at once; and `pastimeEveryMs` changed during a wait changes what is left of that wait in proportion.
- `look.kindProps` that is not an object (stored JSON) falls back to the default, instead of the flair layer throwing on every frame a tool runs.
- `sanitizeSettings` drops a loaded pack's wearable stored in a slot it was not registered for.
- `defineProps` reports a shape that is not an object instead of throwing.
- `useAvatarEngine`: when `persistKey` changes, the old key keeps its own life (it was overwritten with the new key's), and a component that takes over a key in the same update gets the life as it stands.
- Two `Maru` on one engine given different `powered` props no longer send it back and forth without end: each gives way after a few rounds. `MaruSettings` with an `engine` no longer sets that engine's powered form through its preview; its Power chip sends the change, shows what the engine holds, and powers down what it powered up when the panel goes.
- A second finger landing on the avatar during a drag no longer turns the first finger's release into a poke.

### Removed

- The `src/` folder is no longer part of the published package. Import from the documented entry points only.

## [0.1.0]

The first version, as committed before these changes.
