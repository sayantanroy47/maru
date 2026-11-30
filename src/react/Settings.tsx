import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { paletteNamed, paletteNames, personalityNames, type AvatarConfig, type TrailingName } from '../core/config';
import type { AvatarEngine } from '../core/engine';
import type { AvatarEvent, PastimeId } from '../core/events';
import { dayPart } from '../core/life';
import {
  FINE_CONTROLS,
  FINE_SECTIONS,
  effectiveConfig,
  fineChanges,
  fineValue,
  isFineSet,
  resetFine,
  sanitizeSettings,
  setFine,
  settingsToProps,
  withPalette,
  withOutfit,
  withPersonality,
  withWear,
  type AvatarSettings,
  type FineControl,
  type FineSectionName,
} from '../core/settings';
import { addedOutfit, addedPalette, addedPastime, addedPersonality, addedWearable, pastimeNames } from '../core/registry';
import type { SpriteKind } from '../core/shapes';
import { WEAR_SLOTS, outfitNames, outfitOf, wearChoices, type OutfitId, type WearSlot } from '../core/wardrobe';
import { Maru, MaruSprite, useAvatarEngine } from './Maru';

/** The body colour a swatch shows for a palette that does not set one. */
const DEFAULT_BODY = '#4f6ef7';
const TRAILING_OPTIONS: readonly { value: TrailingName; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'scarf', label: 'Scarf' },
  { value: 'cape', label: 'Cape' },
  { value: 'ribbon', label: 'Ribbon' },
];

/** What the panel calls each place to wear something. */
const SLOT_OPTIONS: readonly { value: WearSlot; label: string }[] = [
  { value: 'head', label: 'Head' },
  { value: 'face', label: 'Face' },
  { value: 'body', label: 'Body' },
  { value: 'back', label: 'Back' },
];

export interface MaruSettingsProps {
  value: AvatarSettings;
  onChange: (next: AvatarSettings) => void;
  /**
   * The engine the preview mirrors. Leave it out and the panel keeps one of
   * its own, so trying things never touches the real avatar.
   */
  engine?: AvatarEngine;
  /** What it is called, in the header and labels. */
  name?: string;
  /** `auto` follows the system's light or dark setting. */
  theme?: 'auto' | 'light' | 'dark';
  /** A nonce for the injected stylesheet, if your Content Security Policy needs one. */
  styleNonce?: string;
  className?: string;
  style?: CSSProperties;
}

const SIZE_STOPS: readonly [number, string][] = [
  [32, 'S'],
  [44, 'M'],
  [60, 'L'],
  [80, 'XL'],
];

const WHEN = { morning: 'this morning', day: 'this afternoon', evening: 'this evening', night: 'tonight' } as const;

const titleCase = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1).replace(/([A-Z])/g, ' $1').toLowerCase();
/** What to call a wearable or pastime: a pack's own title, or one made from the name (a pack's prefix left off). */
const nameOf = (name: string, title: string | undefined): string => title ?? titleCase(name.slice(name.indexOf('.') + 1));

/** What each "try it" button sends, and what it sends to tidy up afterwards. */
const TRIALS: readonly { label: string; hint: string; start: AvatarEvent[]; after?: [number, AvatarEvent[]] }[] = [
  { label: 'Think', hint: 'The agent is reasoning', start: [{ type: 'thinking_start' }], after: [2_600, [{ type: 'turn_stopped' }]] },
  { label: 'Work', hint: 'A tool is running', start: [{ type: 'tool_start', id: 'try', kind: 'shell' }], after: [3_200, [{ type: 'tool_end', id: 'try' }, { type: 'turn_stopped' }]] },
  { label: 'Done', hint: 'A turn finished', start: [{ type: 'message_sent' }, { type: 'turn_done' }] },
  { label: 'Fail', hint: 'A turn failed', start: [{ type: 'message_sent' }, { type: 'turn_failed' }] },
  { label: 'Needs you', hint: 'Waiting for your approval', start: [{ type: 'needs_input', reason: 'approval' }], after: [3_600, [{ type: 'input_resolved' }]] },
  { label: 'Sleep', hint: 'Nothing has happened for a while', start: [{ type: 'sleep' }], after: [4_000, [{ type: 'wake' }]] },
];

/**
 * A settings panel for the avatar: every choice a person has, with a live
 * preview that shows what each one does as it is changed.
 *
 * It is controlled: give it `value` and `onChange`, and store the value
 * however you store settings. It carries its own styles, follows light and
 * dark, and takes its accent from the colour chosen for the avatar.
 */
export function MaruSettings({ value, onChange, engine: given, name = 'Maru', theme = 'auto', styleNonce, className, style }: MaruSettingsProps) {
  const own = useAvatarEngine();
  const engine = given ?? own;
  const snapshot = useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getSnapshot);
  const uid = useId();
  const [poweredHere, setPowered] = useState(false);
  // On a host's engine the form is the engine's to say: the host's own avatar
  // may be told its form too, and two avatars told different things would
  // send the engine back and forth. So there the chip sends the change and
  // shows what the engine holds; only the panel's own engine follows the chip.
  const powered = given === undefined ? poweredHere : snapshot.powered;
  // The host's engine this panel powered up, to put back when the panel goes.
  const lit = useRef<AvatarEngine | null>(null);
  const [openFine, setOpenFine] = useState<FineSectionName | null>(null);
  const timers = useRef<number[]>([]);
  // The trial the panel started and has not ended yet: its closing events, and the engine they belong to.
  const running = useRef<{ engine: AvatarEngine; end: readonly AvatarEvent[] } | null>(null);
  const [trialing, setTrialing] = useState(false);
  // Which place of the wardrobe the grid is showing.
  const [slot, setSlot] = useState<WearSlot>('head');
  const set = <K extends keyof AvatarSettings>(key: K, next: AvatarSettings[K]) => onChange({ ...value, [key]: next });

  /** Sends the closing events of the running trial, if there is one, and forgets it. */
  const endTrial = useCallback(() => {
    const open = running.current;
    running.current = null;
    setTrialing(false);
    if (open) for (const event of open.end) open.engine.send(event);
  }, []);

  useEffect(
    () => () => {
      for (const timer of timers.current) window.clearTimeout(timer);
      timers.current = [];
      // Nothing the panel started is left open on the engine once it is gone.
      endTrial();
      lit.current?.send({ type: 'power_down' });
      lit.current = null;
    },
    [endTrial],
  );

  /**
   * A trial may start on the panel's own engine, over a trial of its own, or
   * when nothing real is open. On a host's engine a real turn is left alone.
   */
  const trialMayStart = (): boolean => {
    if (given === undefined || running.current !== null) return true;
    const d = engine.explain();
    return d.turnOpenForMs === null && d.runningTools.length === 0 && d.runningSubagents.length === 0 && d.pendingRequests.length === 0;
  };

  /** Show something on the preview, then put it back the way it was. */
  const show = (start: readonly AvatarEvent[], after?: readonly [number, readonly AvatarEvent[]]) => {
    if (!trialMayStart()) return;
    for (const timer of timers.current) window.clearTimeout(timer);
    timers.current = [];
    // The trial this one replaces ends now, so nothing it started outlives it.
    endTrial();
    // Only the panel's own engine is wiped: a host's engine may be holding a real turn.
    if (given === undefined) engine.send({ type: 'reset' });
    for (const event of start) engine.send(event);
    if (after) {
      // Keep it lively while it is shown.
      const beat = window.setInterval(() => engine.send({ type: 'activity' }), 300);
      running.current = { engine, end: after[1] };
      setTrialing(true);
      timers.current.push(
        beat,
        window.setTimeout(() => {
          window.clearInterval(beat);
          endTrial();
        }, after[0]),
      );
    }
  };

  const accent = value.fine.colors.body ?? paletteNamed(value.palette)?.body ?? DEFAULT_BODY;
  const preview = useMemo(() => settingsToProps(value), [value]);
  const effective = useMemo(() => effectiveConfig(value), [value]);
  const fineChanged = fineChanges(value);
  const mood = snapshot.mood === 'content' ? 'content' : snapshot.mood;
  // Known only once mounted: the server's hour is not the reader's, and text that
  // differs between the two makes React throw the server's page away.
  const [part, setPart] = useState<keyof typeof WHEN | null>(null);
  useEffect(() => {
    setPart(dayPart(new Date().getHours()));
  });
  const off = new Set(value.pastimesOff);
  const dimmed = !value.enabled;
  const quiet = value.calm;
  // A host's engine with a real turn open: the buttons that show something wait for it. The click itself checks again.
  const realBusy =
    snapshot.toolCount > 0 ||
    snapshot.subagentCount > 0 ||
    snapshot.needsReason !== null ||
    ['thinking', 'streaming', 'working', 'compacting', 'needs_input'].includes(snapshot.state);
  const busy = given !== undefined && !trialing && realBusy;
  const busyTitle = 'Busy with a real turn';
  // Each radio group takes one Tab stop: its checked option, or the first when none is checked.
  // The built-in palettes, temperaments and outfits, then any that packs registered.
  const palettes = paletteNames();
  const personalities = personalityNames();
  const outfits = outfitNames();
  const colourStop = Math.max(0, palettes.indexOf(value.palette));
  // The built-in things for the slot being dressed, and the built-in pastimes, then any that packs registered.
  const wearables = wearChoices(slot);
  const pastimeList = pastimeNames();
  const wearStop = Math.max(0, wearables.indexOf(value.wear[slot]));
  // The ready-made outfit it is wearing, slot for slot; none when the slots are a mix of its own.
  const outfit = outfitOf(value.wear, value.trailing);
  const bare = value.trailing === 'none' && WEAR_SLOTS.every((each) => value.wear[each] === 'none');
  const outfitStop = outfit ? outfits.indexOf(outfit) + 1 : 0;

  const togglePastime = (pastime: PastimeId) => {
    const next = new Set(off);
    if (next.has(pastime)) {
      next.delete(pastime);
      show([{ type: 'pastime', name: pastime }]);
    } else {
      next.add(pastime);
    }
    // In list order; a pack's pastime switched off in a session without that pack stays off.
    set('pastimesOff', [...pastimeList.filter((entry) => next.has(entry)), ...[...next].filter((entry) => !pastimeList.includes(entry))]);
  };

  return (
    <section
      className={className ? `maru-s-panel ${className}` : 'maru-s-panel'}
      data-theme={theme}
      style={{ ['--mr-s-accent' as string]: accent, ...style }}
      aria-label={`${name} settings`}
    >
      <style nonce={styleNonce}>{PANEL_CSS}</style>

      {/* ── the stage: what you are choosing, live ───────────────────────── */}
      <header className="maru-s-stage" data-off={dimmed || undefined}>
        <div className="maru-s-stage-top">
          <div>
            <h2 className="maru-s-title">{name}</h2>
            <p className="maru-s-sub">{dimmed ? 'Hidden' : part ? `Feeling ${mood} ${WHEN[part]}` : `Feeling ${mood}`}</p>
          </div>
          <Switch label={`Show ${name}`} checked={value.enabled} onChange={(next) => set('enabled', next)} />
        </div>
        <div className="maru-s-floor">
          <div className="maru-s-avatar" style={{ height: Math.max(84, value.size + 58) }}>
            {/* The preview shows what a state looks like; reading the try-it states out would be noise. */}
            <Maru engine={engine} {...preview} announce={false} powered={given === undefined ? powered && value.powerUp : undefined} label={name} styleNonce={styleNonce} />
          </div>
          <div className="maru-s-ledge" aria-hidden="true">
            <span />
          </div>
        </div>
        <div className="maru-s-trials" role="group" aria-label="Try it">
          {TRIALS.map((trial) => (
            <button
              key={trial.label}
              type="button"
              className="maru-s-chip"
              title={busy ? busyTitle : trial.hint}
              onClick={() => show(trial.start, trial.after)}
              disabled={dimmed || busy}
            >
              {trial.label}
            </button>
          ))}
          <button
            type="button"
            className="maru-s-chip"
            title={busy ? busyTitle : 'One of its pastimes'}
            onClick={() => show([{ type: 'pastime' }])}
            disabled={dimmed || quiet || busy}
          >
            Pastime
          </button>
          <button
            type="button"
            className="maru-s-chip"
            title={busy ? busyTitle : 'A special move, a different one each time'}
            onClick={() => show([{ type: 'superpower' }])}
            disabled={dimmed || quiet || !value.superpowers || busy}
          >
            Superpower
          </button>
          <button
            type="button"
            className="maru-s-chip"
            title={busy ? busyTitle : 'The form for a max-effort mode'}
            aria-pressed={powered}
            onClick={() => {
              // The chip changes the avatar's form on the engine too, so it waits like a trial does.
              if (!trialMayStart()) return;
              if (given === undefined) setPowered(!powered);
              else {
                engine.send({ type: powered ? 'power_down' : 'power_up' });
                lit.current = powered ? null : engine;
              }
              // Something to be powered up for.
              if (!powered) show([{ type: 'thinking_start' }], [3_200, [{ type: 'turn_stopped' }]]);
            }}
            disabled={dimmed || !value.powerUp || busy}
          >
            Power
          </button>
          <button
            type="button"
            className="maru-s-chip"
            title={busy ? busyTitle : 'A short message over its head'}
            onClick={() => show([{ type: 'say', text: 'Tests passed' }], [3_000, [{ type: 'hush' }]])}
            disabled={dimmed || !value.speech || busy}
          >
            Say
          </button>
        </div>
      </header>

      <div className="maru-s-body" data-off={dimmed || undefined}>
        {/* ── presence ───────────────────────────────────────────────────── */}
        <Group title="Presence">
          <Row label="Size" hint={`${value.size} px`} htmlFor={`${uid}-size`}>
            <Slider id={`${uid}-size`} min={28} max={96} step={1} value={value.size} onChange={(next) => set('size', next)} stops={SIZE_STOPS} />
          </Row>
          <Row label="Calm mode" hint="Status only: no play, no pastimes, quiet">
            <Switch label="Calm mode" checked={value.calm} onChange={(next) => set('calm', next)} />
          </Row>
          <Row label="Wanders" hint="Strolls along the composer when idle" disabled={quiet}>
            <Switch label="Wanders" checked={value.wander} onChange={(next) => set('wander', next)} disabled={quiet} />
          </Row>
          <Row label="Announces to screen readers" hint="Reads out when it needs you, a turn ends or fails, or it goes offline">
            <Switch label="Announces to screen readers" checked={value.announce} onChange={(next) => set('announce', next)} />
          </Row>
          <Row label="Shows messages" hint="What your app tells it to say appears over its head">
            <Switch label="Shows messages" checked={value.speech} onChange={(next) => set('speech', next)} />
          </Row>
        </Group>

        {/* ── character ──────────────────────────────────────────────────── */}
        <Group title="Character">
          <Row label="Temperament" stacked disabled={quiet}>
            <Segmented
              label="Temperament"
              value={value.personality}
              options={personalities.map((entry) => ({ value: entry, label: nameOf(entry, addedPersonality(entry)?.title) }))}
              onChange={(next) => onChange(withPersonality(value, next))}
              disabled={quiet}
            />
          </Row>
          <Row label="Colour" stacked>
            <div className="maru-s-swatches" role="radiogroup" aria-label="Colour" onKeyDown={onRadioKey}>
              {palettes.map((entry, at) => (
                <button
                  key={entry}
                  type="button"
                  role="radio"
                  aria-checked={value.palette === entry}
                  tabIndex={at === colourStop ? 0 : -1}
                  aria-label={nameOf(entry, addedPalette(entry)?.title)}
                  title={nameOf(entry, addedPalette(entry)?.title)}
                  className="maru-s-swatch"
                  style={{ ['--mr-s-swatch' as string]: paletteNamed(entry)?.body ?? DEFAULT_BODY }}
                  onClick={() => onChange(withPalette(value, entry))}
                />
              ))}
            </div>
          </Row>
          <Row label="Eyes" stacked>
            <Segmented
              label="Eyes"
              value={value.eyeStyle}
              options={[
                { value: 'anime', label: 'Glossy' },
                { value: 'glow', label: 'Glowing' },
              ]}
              onChange={(next) => set('eyeStyle', next)}
            />
          </Row>
          <Row label="Shading" stacked>
            <Segmented
              label="Shading"
              value={value.shading}
              options={[
                { value: 'cel', label: 'Two-tone' },
                { value: 'flat', label: 'Flat' },
                { value: 'soft', label: 'Soft' },
              ]}
              onChange={(next) => set('shading', next)}
            />
          </Row>
          <Row label="Outfit" hint="Dresses every slot at once; change single pieces below" stacked>
            <div className="maru-s-cloud" role="radiogroup" aria-label="Outfit" onKeyDown={onRadioKey}>
              {(['none', ...outfits] as const).map((name, at) => {
                const on = name === 'none' ? bare : outfit === name;
                return (
                  <button
                    key={name}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    tabIndex={at === outfitStop ? 0 : -1}
                    className="maru-s-chip"
                    data-on={on || undefined}
                    onClick={() => onChange(withOutfit(value, name as OutfitId | 'none'))}
                  >
                    {name === 'none' ? 'None' : name === 'dj' ? 'DJ' : nameOf(name, addedOutfit(name)?.title)}
                  </button>
                );
              })}
            </div>
          </Row>
          <Row label="Wearing" hint="One thing in each place" stacked>
            <Segmented label="Place" value={slot} options={SLOT_OPTIONS} onChange={setSlot} />
            <div className="maru-s-wardrobe" role="radiogroup" aria-label={`Wearing: ${SLOT_OPTIONS.find((option) => option.value === slot)?.label ?? slot}`} onKeyDown={onRadioKey}>
              {wearables.map((entry, at) => (
                <button
                  key={entry}
                  type="button"
                  role="radio"
                  aria-checked={value.wear[slot] === entry}
                  tabIndex={at === wearStop ? 0 : -1}
                  aria-label={entry === 'none' ? 'Nothing' : nameOf(entry, addedWearable(entry)?.title)}
                  title={entry === 'none' ? 'Nothing' : nameOf(entry, addedWearable(entry)?.title)}
                  className="maru-s-wear"
                  onClick={() => onChange(withWear(value, slot, entry))}
                >
                  {entry === 'none' ? (
                    <span className="maru-s-none" aria-hidden="true" />
                  ) : (
                    <MaruSprite kind={entry as SpriteKind} size={38} slot={slot} palette={value.palette} colors={value.fine.colors} styleNonce={styleNonce} />
                  )}
                </button>
              ))}
            </div>
          </Row>
          <Row label="Trailing" hint="Cloth that swings as it moves" stacked>
            <Segmented label="Trailing" value={value.trailing} options={TRAILING_OPTIONS} onChange={(next) => set('trailing', next)} />
          </Row>
        </Group>

        {/* ── a life of its own ──────────────────────────────────────────── */}
        <Group title="A life of its own" disabled={quiet} note={quiet ? 'Off in calm mode' : undefined}>
          <Row label="Pastimes" hint="Sips coffee, juggles, reads manga… when nothing needs it" disabled={quiet}>
            <Switch label="Pastimes" checked={value.pastimes} onChange={(next) => set('pastimes', next)} disabled={quiet} />
          </Row>
          <Row label="How often" hint={`About every ${value.pastimeEveryMin} min`} htmlFor={`${uid}-every`} disabled={quiet || !value.pastimes}>
            <Slider
              id={`${uid}-every`}
              min={5}
              max={60}
              step={1}
              value={value.pastimeEveryMin}
              onChange={(next) => set('pastimeEveryMin', next)}
              disabled={quiet || !value.pastimes}
              ends={['Often', 'Rarely']}
            />
          </Row>
          <Row label="Stories" hint="Each pastime can go well or badly, and it feels it" disabled={quiet || !value.pastimes}>
            <Switch label="Stories" checked={value.stories} onChange={(next) => set('stories', next)} disabled={quiet || !value.pastimes} />
          </Row>
          <Row label="Moods" hint="Pleased after good turns, frazzled after failures, tired after long work" disabled={quiet}>
            <Switch label="Moods" checked={value.life} onChange={(next) => set('life', next)} disabled={quiet} />
          </Row>
          <Row label="Day and night" hint="Coffee in the morning, stars at night, a hello each day" disabled={quiet}>
            <Switch label="Day and night" checked={value.dayNight} onChange={(next) => set('dayNight', next)} disabled={quiet} />
          </Row>
          <Row label="Which pastimes" hint="Tap one to switch it off; switching one on plays it" stacked disabled={quiet || !value.pastimes}>
            <div className="maru-s-cloud">
              {pastimeList.map((pastime) => (
                <button
                  key={pastime}
                  type="button"
                  className="maru-s-chip"
                  aria-pressed={!off.has(pastime)}
                  onClick={() => togglePastime(pastime)}
                  disabled={quiet || !value.pastimes}
                >
                  {nameOf(pastime, addedPastime(pastime)?.title)}
                </button>
              ))}
            </div>
          </Row>
        </Group>

        {/* ── expression ─────────────────────────────────────────────────── */}
        <Group title="Expression">
          <Row label="When it needs you" hint={value.loudness < 0.7 ? 'Quiet' : value.loudness > 1.25 ? 'Theatrical' : 'Loud'} htmlFor={`${uid}-loud`}>
            <Slider
              id={`${uid}-loud`}
              min={0.4}
              max={1.5}
              step={0.05}
              value={value.loudness}
              onChange={(next) => set('loudness', next)}
              onCommit={() => show([{ type: 'needs_input', reason: 'approval' }], [3_000, [{ type: 'input_resolved' }]])}
              ends={['Quiet', 'Theatrical']}
            />
          </Row>
          <Row label="Movement" hint={value.motion < 0.7 ? 'Subtle' : value.motion > 1.15 ? 'Lively' : 'Natural'} htmlFor={`${uid}-motion`}>
            <Slider id={`${uid}-motion`} min={0.4} max={1.4} step={0.05} value={value.motion} onChange={(next) => set('motion', next)} ends={['Subtle', 'Lively']} />
          </Row>
          <Row label="Sound-effect lettering" hint="ドンッ, やったー, and the rest" disabled={quiet}>
            <Switch label="Sound-effect lettering" checked={value.lettering} onChange={(next) => set('lettering', next)} disabled={quiet} />
          </Row>
          <Row label="Manga marks" hint="Sweat drops, anger veins, the big ! and ?" disabled={quiet}>
            <Switch label="Manga marks" checked={value.marks} onChange={(next) => set('marks', next)} disabled={quiet} />
          </Row>
          <Row label="Power-up form" hint="Blazes while a max-effort mode is working">
            <Switch label="Power-up form" checked={value.powerUp} onChange={(next) => set('powerUp', next)} />
          </Row>
          <Row label="Superpowers" hint="Right-click or Alt+click it for a special move, a different one each time" disabled={quiet}>
            <Switch
              label="Superpowers"
              checked={value.superpowers}
              onChange={(next) => {
                set('superpowers', next);
                // Show one straight away, so it is clear what was switched on.
                if (next) timers.current.push(window.setTimeout(() => show([{ type: 'superpower' }]), 60));
              }}
              disabled={quiet}
            />
          </Row>
        </Group>

        {/* ── fine tuning: every other dial, folded away ─────────────────── */}
        <Group
          title="Fine tuning"
          note={
            fineChanged > 0 ? (
              <button type="button" className="maru-s-link" onClick={() => onChange(resetFine(value))}>
                Reset {fineChanged} changed
              </button>
            ) : (
              'Every other dial'
            )
          }
        >
          {FINE_SECTIONS.map((section) => (
            <Fold
              key={section.name}
              uid={uid}
              section={section}
              value={value}
              effective={effective}
              open={openFine === section.name}
              onToggle={() => setOpenFine(openFine === section.name ? null : section.name)}
              onChange={onChange}
            />
          ))}
        </Group>
      </div>

      <footer className="maru-s-foot">
        <button type="button" className="maru-s-reset" onClick={() => onChange(sanitizeSettings({ align: value.align }))}>
          Reset to defaults
        </button>
      </footer>
    </section>
  );
}

// ── controls ────────────────────────────────────────────────────────────────

function Group({ title, note, disabled, children }: { title: string; note?: ReactNode; disabled?: boolean; children: ReactNode }) {
  return (
    <div className="maru-s-group" data-disabled={disabled || undefined}>
      <h3 className="maru-s-heading">
        {title}
        {note && <span>{note}</span>}
      </h3>
      <div className="maru-s-card">{children}</div>
    </div>
  );
}

/** What a fine-tuning control cannot do right now, if anything. */
function blocked(control: FineControl, value: AvatarSettings): boolean {
  // Calm mode is the calm temperament and nothing else, so behaviour dials wait.
  if (value.calm && (control.group === 'behavior' || control.group === 'emotes')) return true;
  return control.id === 'fine.behavior.roam' && !value.wander;
}

const shownNumber = (control: FineControl & { kind: 'range' }, shown: number): string => {
  const digits = control.step < 0.1 ? 2 : control.step < 1 ? 1 : 0;
  return `${shown.toFixed(digits)}${control.unit === '°' || control.unit === '' ? control.unit : ` ${control.unit}`}`;
};

/** A native colour input needs six digits. */
const sixDigits = (colour: string | null): string => {
  if (colour === null) return '#888888';
  if (colour.length === 4) return `#${colour[1]}${colour[1]}${colour[2]}${colour[2]}${colour[3]}${colour[3]}`;
  return colour.slice(0, 7);
};

/** One fine-tuning section: a row that opens to show its controls. */
function Fold({
  uid,
  section,
  value,
  effective,
  open,
  onToggle,
  onChange,
}: {
  uid: string;
  section: { name: FineSectionName; title: string; hint: string };
  value: AvatarSettings;
  effective: AvatarConfig;
  open: boolean;
  onToggle: () => void;
  onChange: (next: AvatarSettings) => void;
}) {
  const controls = FINE_CONTROLS.filter((control) => control.section === section.name);
  const changed = fineChanges(value, section.name);
  const bodyId = `${uid}-fine-${section.name}`;
  const undo = (control: FineControl) => (
    <button type="button" className="maru-s-undo" aria-label={`Reset ${control.label}`} title="Back to automatic" onClick={() => onChange(setFine(value, control, undefined))}>
      ↺
    </button>
  );
  const toggles = controls.filter((control) => control.kind === 'toggle');
  const colours = controls.filter((control) => control.kind === 'color');

  return (
    <div className="maru-s-fold" data-open={open || undefined}>
      <button type="button" className="maru-s-fold-head" aria-expanded={open} aria-controls={bodyId} onClick={onToggle}>
        <span className="maru-s-label">
          <span>{section.title}</span>
          <small>{section.hint}</small>
        </span>
        {changed > 0 && (
          <span className="maru-s-badge" aria-label={`${changed} changed`}>
            {changed}
          </span>
        )}
        <span className="maru-s-chevron" aria-hidden="true" />
      </button>
      {open && (
        <div id={bodyId} className="maru-s-fold-body">
          {controls.map((control) => {
            if (control.kind !== 'range' && control.kind !== 'choice') return null;
            const set = isFineSet(value, control);
            const off = blocked(control, value);
            const id = `${uid}-${control.id}`;
            const shown = fineValue(value, control, effective);
            return (
              <div key={control.id} className="maru-s-fine" data-set={set || undefined} data-disabled={off || undefined}>
                <div className="maru-s-fine-top">
                  {control.kind === 'range' ? <label htmlFor={id}>{control.label}</label> : <span>{control.label}</span>}
                  {control.kind === 'range' && <output htmlFor={id}>{shownNumber(control, shown as number)}</output>}
                  {set && !off && undo(control)}
                </div>
                {control.kind === 'range' ? (
                  <Slider id={id} min={control.min} max={control.max} step={control.step} value={shown as number} disabled={off} onChange={(next) => onChange(setFine(value, control, next))} />
                ) : (
                  <Segmented label={control.label} value={shown as string} options={control.options} disabled={off} onChange={(next) => onChange(setFine(value, control, next))} />
                )}
                {control.hint && <small>{control.hint}</small>}
              </div>
            );
          })}
          {toggles.length > 0 && (
            <div className="maru-s-cloud">
              {toggles.map((control) => {
                const on = fineValue(value, control, effective) === true;
                return (
                  <button
                    key={control.id}
                    type="button"
                    className="maru-s-chip"
                    aria-pressed={on}
                    data-set={isFineSet(value, control) || undefined}
                    title={control.hint}
                    disabled={blocked(control, value)}
                    onClick={() => onChange(setFine(value, control, !on))}
                  >
                    {control.label}
                  </button>
                );
              })}
            </div>
          )}
          {colours.length > 0 && (
            <div className="maru-s-colors">
              {colours.map((control) => {
                const set = isFineSet(value, control);
                const shown = fineValue(value, control, effective) as string | null;
                return (
                  <div key={control.id} className="maru-s-color" data-set={set || undefined} title={control.hint}>
                    <label className="maru-s-well" data-auto={shown === null || undefined} style={shown === null ? undefined : { background: shown }}>
                      <input type="color" aria-label={control.label} value={sixDigits(shown)} onChange={(event) => onChange(setFine(value, control, event.target.value))} />
                    </label>
                    <span className="maru-s-color-name">
                      {control.label}
                      {shown === null && <small> auto</small>}
                    </span>
                    {set && undo(control)}
                  </div>
                );
              })}
            </div>
          )}
          {changed > 0 && (
            <button type="button" className="maru-s-link" onClick={() => onChange(resetFine(value, section.name))}>
              Reset {section.title.toLowerCase()}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Row({
  label,
  hint,
  htmlFor,
  stacked,
  disabled,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  stacked?: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="maru-s-row" data-stacked={stacked || undefined} data-disabled={disabled || undefined}>
      <div className="maru-s-label">
        {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <span>{label}</span>}
        {hint && <small>{hint}</small>}
      </div>
      <div className="maru-s-control">{children}</div>
    </div>
  );
}

function Switch({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (next: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="maru-s-switch" disabled={disabled} onClick={() => onChange(!checked)}>
      <span />
    </button>
  );
}

/**
 * Arrow keys, Home and End for a `role="radiogroup"`, as a native radio group
 * has them: the neighbouring option that is not disabled is selected and takes
 * focus, wrapping at the ends. The move clicks the option, so it selects through
 * the same handler a mouse click does.
 */
function onRadioKey(event: ReactKeyboardEvent<HTMLElement>): void {
  const radios = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')).filter((radio) => !radio.disabled);
  const at = radios.indexOf(event.target as HTMLButtonElement);
  if (at < 0) return;
  const last = radios.length - 1;
  let next: number;
  switch (event.key) {
    case 'ArrowLeft':
    case 'ArrowUp':
      next = at === 0 ? last : at - 1;
      break;
    case 'ArrowRight':
    case 'ArrowDown':
      next = at === last ? 0 : at + 1;
      break;
    case 'Home':
      next = 0;
      break;
    case 'End':
      next = last;
      break;
    default:
      return;
  }
  event.preventDefault();
  const target = radios[next];
  if (!target || next === at) return;
  target.click();
  target.focus();
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (next: T) => void;
  disabled?: boolean;
}) {
  const index = Math.max(0, options.findIndex((option) => option.value === value));
  return (
    <div
      className="maru-s-seg"
      role="radiogroup"
      aria-label={label}
      style={{ ['--mr-s-count' as string]: options.length, ['--mr-s-index' as string]: index }}
      onKeyDown={onRadioKey}
    >
      <span className="maru-s-seg-thumb" aria-hidden="true" />
      {options.map((option, at) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          tabIndex={at === index ? 0 : -1}
          disabled={disabled}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function Slider({
  id,
  min,
  max,
  step,
  value,
  onChange,
  onCommit,
  disabled,
  stops,
  ends,
}: {
  id: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (next: number) => void;
  /** Called when the handle is let go. */
  onCommit?: () => void;
  disabled?: boolean;
  /** Named values along the track: tap one to jump to it. */
  stops?: readonly [number, string][];
  /** What the two ends mean. */
  ends?: readonly [string, string];
}) {
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <div className="maru-s-slider">
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        style={{ ['--mr-s-fill' as string]: `${fill}%` }}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
      />
      {stops && (
        <div className="maru-s-stops">
          {stops.map(([stop, text]) => (
            <button key={stop} type="button" disabled={disabled} aria-pressed={value === stop} onClick={() => onChange(stop)}>
              {text}
            </button>
          ))}
        </div>
      )}
      {ends && (
        <div className="maru-s-ends" aria-hidden="true">
          <span>{ends[0]}</span>
          <span>{ends[1]}</span>
        </div>
      )}
    </div>
  );
}

// ── styles ──────────────────────────────────────────────────────────────────

const PANEL_CSS = `
.maru-s-panel {
  --mr-s-bg: var(--maru-panel-bg, #ffffff);
  --mr-s-raised: var(--maru-panel-raised, #f5f6f9);
  --mr-s-fg: var(--maru-panel-fg, #14161d);
  --mr-s-muted: var(--maru-panel-muted, #6a7183);
  --mr-s-line: var(--maru-panel-line, rgb(20 22 29 / 0.09));
  --mr-s-track: var(--maru-panel-track, rgb(20 22 29 / 0.12));
  --mr-s-knob: #ffffff;
  --mr-s-stage-a: color-mix(in oklab, var(--mr-s-accent) 16%, var(--mr-s-bg));
  --mr-s-stage-b: color-mix(in oklab, var(--mr-s-accent) 4%, var(--mr-s-bg));
  --mr-s-radius: var(--maru-panel-radius, 16px);
  box-sizing: border-box;
  width: 100%;
  max-width: 420px;
  color: var(--mr-s-fg);
  background: var(--mr-s-bg);
  border: 1px solid var(--mr-s-line);
  border-radius: var(--mr-s-radius);
  font: 13px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif;
  overflow: hidden;
  container-type: inline-size;
}
@media (prefers-color-scheme: dark) {
  .maru-s-panel[data-theme="auto"] {
    --mr-s-bg: var(--maru-panel-bg, #16181f);
    --mr-s-raised: var(--maru-panel-raised, #1e212b);
    --mr-s-fg: var(--maru-panel-fg, #eef0f6);
    --mr-s-muted: var(--maru-panel-muted, #969db0);
    --mr-s-line: var(--maru-panel-line, rgb(255 255 255 / 0.09));
    --mr-s-track: var(--maru-panel-track, rgb(255 255 255 / 0.14));
  }
}
.maru-s-panel[data-theme="dark"] {
  --mr-s-bg: var(--maru-panel-bg, #16181f);
  --mr-s-raised: var(--maru-panel-raised, #1e212b);
  --mr-s-fg: var(--maru-panel-fg, #eef0f6);
  --mr-s-muted: var(--maru-panel-muted, #969db0);
  --mr-s-line: var(--maru-panel-line, rgb(255 255 255 / 0.09));
  --mr-s-track: var(--maru-panel-track, rgb(255 255 255 / 0.14));
}
.maru-s-panel *, .maru-s-panel *::before, .maru-s-panel *::after { box-sizing: border-box; }
.maru-s-panel button { font: inherit; color: inherit; }
.maru-s-panel :focus-visible { outline: 2px solid var(--mr-s-accent); outline-offset: 2px; }

/* The stage. */
.maru-s-stage {
  padding: 16px 16px 12px;
  background: radial-gradient(120% 90% at 50% 0%, var(--mr-s-stage-a), var(--mr-s-stage-b) 70%);
  border-bottom: 1px solid var(--mr-s-line);
  transition: background 240ms ease;
}
.maru-s-stage-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.maru-s-title { margin: 0; font-size: 17px; font-weight: 650; letter-spacing: -0.01em; }
.maru-s-sub { margin: 2px 0 0; color: var(--mr-s-muted); font-size: 12px; }
.maru-s-floor { position: relative; margin: 6px 0 10px; }
.maru-s-avatar { display: flex; align-items: flex-end; justify-content: center; padding-top: 34px; transition: height 180ms ease, opacity 200ms ease, filter 200ms ease; }
.maru-s-stage[data-off] .maru-s-avatar { opacity: 0.25; filter: grayscale(1); }
.maru-s-ledge { height: 14px; margin: -1px auto 0; max-width: 260px; border-radius: 9px; background: var(--mr-s-bg); border: 1px solid var(--mr-s-line); box-shadow: 0 8px 20px -12px rgb(0 0 0 / 0.35); display: flex; align-items: center; padding: 0 9px; }
.maru-s-ledge span { display: block; height: 3px; width: 38%; border-radius: 2px; background: var(--mr-s-track); }
.maru-s-trials, .maru-s-cloud { display: flex; flex-wrap: wrap; gap: 6px; }
.maru-s-trials { justify-content: center; }

/* Chips: the try-it buttons and the pastime toggles. */
.maru-s-chip {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--mr-s-line);
  background: var(--mr-s-bg);
  cursor: pointer;
  font-size: 12px;
  transition: background 140ms ease, border-color 140ms ease, color 140ms ease, transform 120ms ease;
}
.maru-s-chip:hover:not(:disabled) { border-color: color-mix(in oklab, var(--mr-s-accent) 55%, var(--mr-s-line)); }
.maru-s-chip:active:not(:disabled) { transform: scale(0.96); }
.maru-s-chip[aria-pressed="true"] { background: color-mix(in oklab, var(--mr-s-accent) 16%, var(--mr-s-bg)); border-color: color-mix(in oklab, var(--mr-s-accent) 50%, transparent); }
.maru-s-cloud .maru-s-chip[aria-pressed="false"] { color: var(--mr-s-muted); text-decoration: line-through; background: transparent; }
.maru-s-chip:disabled { opacity: 0.45; cursor: default; }
.maru-s-chip[data-on] { background: color-mix(in oklab, var(--mr-s-accent) 16%, var(--mr-s-bg)); border-color: color-mix(in oklab, var(--mr-s-accent) 50%, transparent); }
.maru-s-seg + .maru-s-wardrobe { margin-top: 8px; }

/* Groups and rows. */
.maru-s-body { padding: 4px 12px 8px; max-height: min(60vh, 560px); overflow: auto; transition: opacity 200ms ease; }
.maru-s-body[data-off] { opacity: 0.5; }
.maru-s-heading { margin: 14px 4px 6px; font-size: 11px; font-weight: 650; letter-spacing: 0.06em; text-transform: uppercase; color: var(--mr-s-muted); display: flex; justify-content: space-between; }
.maru-s-heading span { font-weight: 500; letter-spacing: 0; text-transform: none; }
.maru-s-card { background: var(--mr-s-raised); border-radius: 12px; border: 1px solid var(--mr-s-line); }
.maru-s-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 10px 12px; min-height: 44px; }
.maru-s-row + .maru-s-row { border-top: 1px solid var(--mr-s-line); }
.maru-s-row[data-stacked] { flex-direction: column; align-items: stretch; gap: 8px; }
.maru-s-row[data-disabled] .maru-s-label { opacity: 0.5; }
.maru-s-label { min-width: 0; display: flex; flex-direction: column; }
.maru-s-label label, .maru-s-label span { font-weight: 550; }
.maru-s-label small { color: var(--mr-s-muted); font-size: 11.5px; }
.maru-s-control { flex: none; display: flex; align-items: center; }
.maru-s-row[data-stacked] .maru-s-control { display: block; }
.maru-s-row:has(.maru-s-slider):not([data-stacked]) { flex-wrap: wrap; }
.maru-s-row:has(.maru-s-slider) .maru-s-control { flex: 1 1 160px; }

/* Switch. */
.maru-s-switch { position: relative; width: 38px; height: 22px; padding: 0; border: 0; border-radius: 999px; background: var(--mr-s-track); cursor: pointer; transition: background 160ms ease; flex: none; }
.maru-s-switch span { position: absolute; top: 2px; left: 2px; width: 18px; height: 18px; border-radius: 50%; background: var(--mr-s-knob); box-shadow: 0 1px 3px rgb(0 0 0 / 0.3); transition: transform 180ms cubic-bezier(0.3, 1.4, 0.5, 1); }
.maru-s-switch[aria-checked="true"] { background: var(--mr-s-accent); }
.maru-s-switch[aria-checked="true"] span { transform: translateX(16px); }
.maru-s-switch:disabled { opacity: 0.45; cursor: default; }

/* Segmented control with a sliding thumb. */
.maru-s-seg { position: relative; display: grid; grid-template-columns: repeat(var(--mr-s-count), 1fr); padding: 3px; border-radius: 10px; background: var(--mr-s-track); }
.maru-s-seg-thumb { position: absolute; top: 3px; bottom: 3px; left: 3px; width: calc((100% - 6px) / var(--mr-s-count)); border-radius: 7px; background: var(--mr-s-bg); box-shadow: 0 1px 3px rgb(0 0 0 / 0.22); transform: translateX(calc(var(--mr-s-index) * 100%)); transition: transform 200ms cubic-bezier(0.3, 1.2, 0.5, 1); }
.maru-s-seg button { position: relative; padding: 5px 8px; border: 0; background: none; border-radius: 7px; cursor: pointer; color: var(--mr-s-muted); transition: color 140ms ease; }
.maru-s-seg button[aria-checked="true"] { color: var(--mr-s-fg); font-weight: 600; }
.maru-s-seg button:disabled { cursor: default; opacity: 0.6; }

/* Slider. */
.maru-s-slider { width: 100%; }
.maru-s-slider input { -webkit-appearance: none; appearance: none; width: 100%; height: 22px; margin: 0; background: none; cursor: pointer; }
.maru-s-slider input::-webkit-slider-runnable-track { height: 6px; border-radius: 3px; background: linear-gradient(to right, var(--mr-s-accent) var(--mr-s-fill), var(--mr-s-track) var(--mr-s-fill)); }
.maru-s-slider input::-moz-range-track { height: 6px; border-radius: 3px; background: linear-gradient(to right, var(--mr-s-accent) var(--mr-s-fill), var(--mr-s-track) var(--mr-s-fill)); }
.maru-s-slider input::-webkit-slider-thumb { -webkit-appearance: none; width: 18px; height: 18px; margin-top: -6px; border-radius: 50%; background: var(--mr-s-knob); border: 1px solid rgb(0 0 0 / 0.12); box-shadow: 0 1px 4px rgb(0 0 0 / 0.3); transition: transform 120ms ease; }
.maru-s-slider input::-moz-range-thumb { width: 18px; height: 18px; border-radius: 50%; background: var(--mr-s-knob); border: 1px solid rgb(0 0 0 / 0.12); box-shadow: 0 1px 4px rgb(0 0 0 / 0.3); }
.maru-s-slider input:active::-webkit-slider-thumb { transform: scale(1.15); }
.maru-s-slider input:disabled { opacity: 0.45; cursor: default; }
.maru-s-stops, .maru-s-ends { display: flex; justify-content: space-between; margin-top: 2px; color: var(--mr-s-muted); font-size: 11px; }
.maru-s-stops button { padding: 1px 6px; border: 0; border-radius: 6px; background: none; cursor: pointer; color: var(--mr-s-muted); }
.maru-s-stops button[aria-pressed="true"] { color: var(--mr-s-fg); font-weight: 650; background: var(--mr-s-track); }

/* Colour swatches. */
.maru-s-swatches { display: flex; flex-wrap: wrap; gap: 10px; }
.maru-s-swatch { width: 26px; height: 26px; padding: 0; border-radius: 50%; border: 0; cursor: pointer; background: var(--mr-s-swatch); box-shadow: inset 0 -3px 0 rgb(0 0 0 / 0.16), 0 0 0 0 var(--mr-s-swatch); transition: box-shadow 160ms ease, transform 140ms ease; }
.maru-s-swatch:hover { transform: scale(1.08); }
.maru-s-swatch[aria-checked="true"] { box-shadow: inset 0 -3px 0 rgb(0 0 0 / 0.16), 0 0 0 2px var(--mr-s-raised), 0 0 0 4px var(--mr-s-swatch); }

/* Wardrobe. */
.maru-s-wardrobe { display: grid; grid-template-columns: repeat(auto-fill, minmax(52px, 1fr)); gap: 6px; }
.maru-s-wear { display: grid; place-items: center; height: 52px; padding: 0; border-radius: 10px; border: 1px solid transparent; background: var(--mr-s-bg); cursor: pointer; transition: border-color 140ms ease, transform 120ms ease, background 140ms ease; }
.maru-s-wear:hover { transform: translateY(-1px); border-color: var(--mr-s-line); }
.maru-s-wear[aria-checked="true"] { border-color: var(--mr-s-accent); background: color-mix(in oklab, var(--mr-s-accent) 12%, var(--mr-s-bg)); }
.maru-s-wear .maru-root { pointer-events: none; }
.maru-s-none { width: 22px; height: 22px; border-radius: 50%; border: 2px solid var(--mr-s-track); background: linear-gradient(to top right, transparent 44%, var(--mr-s-track) 44%, var(--mr-s-track) 56%, transparent 56%); }

/* Fine tuning: sections that fold open. */
.maru-s-fold + .maru-s-fold { border-top: 1px solid var(--mr-s-line); }
.maru-s-fold-head { width: 100%; display: flex; align-items: center; gap: 10px; padding: 10px 12px; min-height: 44px; border: 0; background: none; cursor: pointer; text-align: left; }
.maru-s-fold-head .maru-s-label { flex: 1; }
.maru-s-chevron { flex: none; width: 7px; height: 7px; margin-right: 4px; border-right: 1.5px solid var(--mr-s-muted); border-bottom: 1.5px solid var(--mr-s-muted); transform: rotate(-45deg); transition: transform 180ms ease; }
.maru-s-fold[data-open] .maru-s-chevron { transform: rotate(45deg); }
.maru-s-badge { flex: none; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; display: grid; place-items: center; font-size: 11px; font-weight: 650; background: color-mix(in oklab, var(--mr-s-accent) 24%, var(--mr-s-bg)); }
.maru-s-fold-body { display: flex; flex-direction: column; gap: 12px; padding: 2px 12px 12px; }
.maru-s-fine[data-disabled] { opacity: 0.5; }
.maru-s-fine-top { display: flex; align-items: baseline; gap: 8px; margin-bottom: 2px; }
.maru-s-fine-top label, .maru-s-fine-top > span { flex: 1; font-weight: 550; }
.maru-s-fine-top output { color: var(--mr-s-muted); font-size: 12px; font-variant-numeric: tabular-nums; }
.maru-s-fine[data-set] output { color: var(--mr-s-fg); font-weight: 600; }
.maru-s-fine small { display: block; margin-top: 2px; color: var(--mr-s-muted); font-size: 11.5px; }
.maru-s-undo { flex: none; padding: 0 4px; border: 0; border-radius: 6px; background: none; cursor: pointer; color: var(--mr-s-muted); font-size: 13px; line-height: 1.2; }
.maru-s-undo:hover { color: var(--mr-s-fg); }
.maru-s-link { align-self: flex-end; padding: 0; border: 0; background: none; cursor: pointer; color: var(--mr-s-muted); font-size: 11.5px; text-decoration: underline; text-underline-offset: 2px; }
.maru-s-link:hover { color: var(--mr-s-fg); }
.maru-s-chip[data-set]::after { content: ""; display: inline-block; width: 5px; height: 5px; margin-left: 6px; border-radius: 50%; background: var(--mr-s-accent); vertical-align: middle; }
.maru-s-colors { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 12px; }
.maru-s-color { display: flex; align-items: center; gap: 8px; min-width: 0; }
.maru-s-well { position: relative; flex: none; width: 24px; height: 24px; border-radius: 50%; border: 1px solid var(--mr-s-line); box-shadow: inset 0 0 0 2px var(--mr-s-raised); overflow: hidden; cursor: pointer; }
.maru-s-well[data-auto] { background: repeating-linear-gradient(45deg, var(--mr-s-track) 0 3px, transparent 3px 6px); }
.maru-s-well:focus-within { outline: 2px solid var(--mr-s-accent); outline-offset: 2px; }
.maru-s-well input { position: absolute; inset: -6px; width: calc(100% + 12px); height: calc(100% + 12px); padding: 0; border: 0; opacity: 0; cursor: pointer; }
.maru-s-color-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }
.maru-s-color-name small { color: var(--mr-s-muted); }
.maru-s-color[data-set] .maru-s-color-name { font-weight: 600; }

/* Footer. */
.maru-s-foot { padding: 8px 12px 12px; display: flex; justify-content: flex-end; border-top: 1px solid var(--mr-s-line); }
.maru-s-reset { padding: 6px 12px; border-radius: 9px; border: 1px solid var(--mr-s-line); background: none; cursor: pointer; color: var(--mr-s-muted); transition: color 140ms ease, border-color 140ms ease; }
.maru-s-reset:hover { color: var(--mr-s-fg); border-color: var(--mr-s-muted); }

@media (prefers-reduced-motion: reduce) {
  .maru-s-panel * { transition: none !important; }
}
`;
