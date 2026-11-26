import { describe, expect, it } from 'vitest';
import spec from '../../SETTINGS.md?raw';
import { COLOR_VARIABLES, DEFAULT_CONFIG, PALETTES, TRAILING, resolveConfig, type PaletteName } from './config';
import { AvatarEngine } from './engine';
import {
  DEFAULT_SETTINGS,
  FINE_CONTROLS,
  FINE_SECTIONS,
  effectiveConfig,
  fineChanges,
  fineValue,
  isFineSet,
  resetFine,
  SETTINGS_VERSION,
  sanitizeSettings,
  setFine,
  settingsToEngineOptions,
  settingsToProps,
  withPalette,
  withPersonality,
  type AvatarSettings,
  type FineControl,
} from './settings';

const fresh = (): AvatarSettings => sanitizeSettings(null);
const control = (id: string): FineControl => {
  const found = FINE_CONTROLS.find((entry) => entry.id === id);
  if (!found) throw new Error(`no control ${id}`);
  return found;
};

/** A value for a control that is valid and is not what it shows by default. */
function another(entry: FineControl, settings: AvatarSettings): string | number | boolean {
  const now = fineValue(settings, entry);
  switch (entry.kind) {
    case 'toggle':
      return now !== true;
    case 'range':
      return now === entry.min ? entry.max : entry.min;
    case 'choice':
      return entry.options.find((option) => option.value !== now)!.value;
    case 'color':
      return now === '#123456' ? '#654321' : '#123456';
  }
}

describe('the settings object', () => {
  it('has defaults that are already whole', () => {
    expect(fresh()).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings(JSON.parse(JSON.stringify(DEFAULT_SETTINGS)))).toEqual(DEFAULT_SETTINGS);
  });

  it('never hands out the shared defaults', () => {
    const a = fresh();
    a.fine.colors.body = '#000000';
    a.pastimesOff.push('coffee');
    expect(fresh()).toEqual(DEFAULT_SETTINGS);
    expect(DEFAULT_SETTINGS.fine.colors).toEqual({});
  });

  it('makes hostile input whole', () => {
    for (const junk of [undefined, null, 7, 'x', [], { size: '44', palette: 'neon', fine: 'no' }, { fine: { look: [], colors: null, behavior: 3 } }]) {
      expect(sanitizeSettings(junk)).toEqual(DEFAULT_SETTINGS);
    }
    const s = sanitizeSettings({
      size: 4000,
      loudness: -3,
      sleepAfterMin: Number.NaN,
      reducedMotion: 'sometimes',
      pastimesOff: ['coffee', 'skydiving', 4],
      fine: {
        colors: { body: 'red; background: url(x)', eye: '#ABC', nonsense: '#000000' },
        look: { eyeWidth: 900, shading: 'neon', highlight: 'yes', wearable: 'crown', kindProps: { other: 'x' } },
        behavior: { bounce: -1, boredAfterMs: 1, motion: 9 },
        emotes: { sleep: false, sfx: false },
        extra: { anything: true },
      },
    });
    expect(s.size).toBe(96);
    expect(s.loudness).toBe(0.4);
    expect(s.sleepAfterMin).toBe(DEFAULT_SETTINGS.sleepAfterMin);
    // The control moves in whole minutes, so a stored fraction is rounded as pastimeEveryMin is.
    expect(sanitizeSettings({ sleepAfterMin: 7.6 }).sleepAfterMin).toBe(8);
    expect(sanitizeSettings({ sleepAfterMin: 500 }).sleepAfterMin).toBe(120);
    expect(s.reducedMotion).toBe('auto');
    expect(s.pastimesOff).toEqual(['coffee']);
    // Colours are hex or nothing; numbers are clamped; anything unknown is gone.
    expect(s.fine).toEqual({
      colors: { eye: '#abc' },
      look: { eyeWidth: 10 },
      behavior: { bounce: 0, boredAfterMs: 30_000 },
      emotes: { sleep: false },
    });
  });
});

describe('the version of the stored shape', () => {
  it('is stamped on every object, and a current object comes back unchanged', () => {
    expect(SETTINGS_VERSION).toBe(2);
    expect(DEFAULT_SETTINGS.version).toBe(SETTINGS_VERSION);
    const current = { ...fresh(), size: 50, shading: 'soft' as const };
    expect(sanitizeSettings(current)).toEqual(current);
    expect(sanitizeSettings(sanitizeSettings(current))).toEqual(sanitizeSettings(current));
  });

  it('moves an object with no version up to the current one, shading included', () => {
    expect(sanitizeSettings({ size: 50 })).toMatchObject({ version: 2, size: 50 });
    // Before versions, shading was a fine-tuning control: its value is kept.
    expect(sanitizeSettings({ fine: { look: { shading: 'flat' } } })).toMatchObject({ version: 2, shading: 'flat', fine: { look: {} } });
    // A top-level shading wins over the old place.
    expect(sanitizeSettings({ shading: 'soft', fine: { look: { shading: 'flat' } } }).shading).toBe('soft');
  });

  it('reads a version that is not a finite number as the oldest one', () => {
    for (const junk of ['2', Number.NaN, null]) {
      expect(sanitizeSettings({ version: junk, fine: { look: { shading: 'flat' } } }), String(junk)).toMatchObject({ version: 2, shading: 'flat' });
    }
  });

  it('keeps the known keys of a newer object and migrates nothing', () => {
    const s = sanitizeSettings({ version: 99, size: 50, eyeStyle: 'glow', fine: { look: { shading: 'flat' } }, extra: true });
    expect(s).toEqual({ ...DEFAULT_SETTINGS, size: 50, eyeStyle: 'glow' });
  });
});

describe('the screen reader announcements setting', () => {
  it('is on by default, keeps a switch-off, and falls back to the default for anything else', () => {
    expect(fresh().announce).toBe(true);
    expect(sanitizeSettings({ announce: false }).announce).toBe(false);
    expect(sanitizeSettings({ announce: 'no' }).announce).toBe(true);
    expect(sanitizeSettings({ announce: 0 }).announce).toBe(true);
  });

  it('reaches the component, in calm mode too', () => {
    expect(settingsToProps(fresh()).announce).toBe(true);
    expect(settingsToProps({ ...fresh(), announce: false }).announce).toBe(false);
    expect(settingsToProps({ ...fresh(), announce: false, calm: true }).announce).toBe(false);
    expect(settingsToProps({ ...fresh(), announce: true, calm: true }).announce).toBe(true);
  });
});

describe('the speech bubble setting', () => {
  it('is on by default, keeps a switch-off, and falls back to the default for anything else', () => {
    expect(fresh().speech).toBe(true);
    expect(sanitizeSettings({ speech: false }).speech).toBe(false);
    expect(sanitizeSettings({ speech: 'no' }).speech).toBe(true);
    expect(sanitizeSettings({ speech: 0 }).speech).toBe(true);
  });

  it('reaches the component, in calm mode too', () => {
    expect(settingsToProps(fresh()).speech).toBe(true);
    expect(settingsToProps({ ...fresh(), speech: false }).speech).toBe(false);
    expect(settingsToProps({ ...fresh(), speech: false, calm: true }).speech).toBe(false);
    expect(settingsToProps({ ...fresh(), speech: true, calm: true }).speech).toBe(true);
  });
});

describe('the control table', () => {
  it('gives every control its own id, in a section that exists', () => {
    const ids = FINE_CONTROLS.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    const sections = new Set(FINE_SECTIONS.map((section) => section.name));
    for (const entry of FINE_CONTROLS) expect(sections.has(entry.section), entry.id).toBe(true);
    for (const section of FINE_SECTIONS) expect(FINE_CONTROLS.some((entry) => entry.section === section.name), section.name).toBe(true);
  });

  it('leaves nothing in the configuration without a control', () => {
    const has = (id: string) => FINE_CONTROLS.some((entry) => entry.id === id);
    // Chosen by the main controls, or wiring that belongs in code.
    const lookElsewhere = ['eyeStyle', 'shading', 'wear', 'outfit', 'wearable', 'trailing', 'kindProps'];
    for (const key of Object.keys(DEFAULT_CONFIG.look)) {
      if (!lookElsewhere.includes(key)) expect(has(`fine.look.${key}`), `look.${key}`).toBe(true);
    }
    const behaviorElsewhere = ['motion', 'attention', 'powerUp', 'emotes', 'pastimes', 'pastimeEveryMs', 'pastimeJitterMs', 'pastimeKinds', 'pastimeFeelings', 'life', 'dayNight', 'superpowers'];
    for (const key of Object.keys(DEFAULT_CONFIG.behavior)) {
      if (!behaviorElsewhere.includes(key)) expect(has(`fine.behavior.${key}`), `behavior.${key}`).toBe(true);
    }
    for (const key of Object.keys(DEFAULT_CONFIG.behavior.emotes)) {
      if (key !== 'sfx' && key !== 'manga') expect(has(`fine.emotes.${key}`), `emotes.${key}`).toBe(true);
    }
    for (const key of Object.keys(COLOR_VARIABLES)) expect(has(`fine.colors.${key}`), `colors.${key}`).toBe(true);
  });

  it('shows what is in effect, inside its own limits, before anything is changed', () => {
    for (const personality of ['calm', 'balanced', 'playful'] as const) {
      const settings = withPersonality(fresh(), personality);
      for (const entry of FINE_CONTROLS) {
        const shown = fineValue(settings, entry);
        expect(isFineSet(settings, entry), entry.id).toBe(false);
        if (entry.kind === 'range') {
          expect(shown, `${personality} ${entry.id}`).toBeGreaterThanOrEqual(entry.min);
          expect(shown, `${personality} ${entry.id}`).toBeLessThanOrEqual(entry.max);
        } else if (entry.kind === 'choice') {
          expect(entry.options.map((option) => option.value)).toContain(shown);
        } else if (entry.kind === 'toggle') {
          expect(typeof shown).toBe('boolean');
        } else {
          expect(shown === null || /^#[0-9a-f]{3,8}$/i.test(shown as string), entry.id).toBe(true);
        }
      }
    }
  });

  it('changes each control, shows it, applies it and hands it back', () => {
    for (const entry of FINE_CONTROLS) {
      const before = fresh();
      const next = another(entry, before);
      const after = setFine(before, entry, next);
      expect(isFineSet(after, entry), entry.id).toBe(true);
      expect(fineValue(after, entry), entry.id).toBe(next);
      expect(fineChanges(after)).toBe(1);
      expect(fineChanges(after, entry.section)).toBe(1);
      // It survives storage.
      expect(sanitizeSettings(JSON.parse(JSON.stringify(after))), entry.id).toEqual(after);

      // And it reaches the avatar.
      const props = settingsToProps(after);
      const stored = entry.kind === 'range' ? (next as number) * entry.scale : next;
      if (entry.group === 'look') expect((props.look as Record<string, unknown>)[entry.name], entry.id).toBe(stored);
      if (entry.group === 'behavior') expect((props.behavior as Record<string, unknown>)[entry.name], entry.id).toBe(stored);
      if (entry.group === 'emotes') expect((props.behavior.emotes as Record<string, unknown>)[entry.name], entry.id).toBe(stored);
      if (entry.group === 'colors') expect((props.colors as Record<string, unknown>)[entry.name], entry.id).toBe(stored);

      expect(setFine(after, entry, undefined), entry.id).toEqual(before);
      expect(resetFine(after), entry.id).toEqual(before);
      expect(resetFine(after, entry.section), entry.id).toEqual(before);
    }
  });

  it('keeps slider dust out of the stored value', () => {
    const s = setFine(fresh(), control('fine.behavior.bounce'), 0.1 + 0.2);
    expect(s.fine.behavior.bounce).toBe(0.3);
    const t = setFine(fresh(), control('fine.behavior.boredAfterMs'), 2.5);
    expect(t.fine.behavior.boredAfterMs).toBe(150_000);
    expect(fineValue(t, control('fine.behavior.boredAfterMs'))).toBe(2.5);
  });

  it('is written down, control by control, in SETTINGS.md', () => {
    for (const entry of FINE_CONTROLS) expect(spec.includes(`\`${entry.id}\``), entry.id).toBe(true);
    for (const key of Object.keys(DEFAULT_SETTINGS)) expect(spec.includes(`\`${key}\``), key).toBe(true);
  });
});

describe('applying settings', () => {
  it('sends the main controls and the fine tuning together', () => {
    let s = fresh();
    s = setFine(s, control('fine.look.eyeWidth'), 5);
    s = setFine(s, control('fine.behavior.bounce'), 1.5);
    s = setFine(s, control('fine.emotes.confetti'), false);
    s = setFine(s, control('fine.colors.blush'), '#ff0000');
    const wear = { ...s.wear, head: 'cap', body: 'robe' };
    const props = settingsToProps({ ...s, wear, loudness: 1.3, lettering: false });
    expect(props.look).toEqual({ eyeWidth: 5, eyeStyle: 'anime', shading: 'cel', wear, trailing: 'none' });
    expect(settingsToProps({ ...s, shading: 'soft' }).look.shading).toBe('soft');
    // Saved while shading was a fine-tuning control.
    expect(sanitizeSettings({ fine: { look: { shading: 'flat' } } })).toMatchObject({ shading: 'flat', fine: { look: {} } });
    expect(props.colors).toEqual({ blush: '#ff0000' });
    expect(props.behavior.bounce).toBe(1.5);
    expect(props.behavior.attention).toBe(1.3);
    expect(props.behavior.emotes).toEqual({ confetti: false, sfx: false, manga: true });
    const config = effectiveConfig({ ...s, lettering: false });
    expect(config.behavior.emotes.confetti).toBe(false);
    expect(config.behavior.emotes.sfx).toBe(false);
    expect(config.behavior.emotes.love).toBe(true);
  });

  it('maps the switches that live on the component', () => {
    expect(settingsToProps(fresh())).toMatchObject({ reducedMotion: 'auto', trackCursor: true, interactive: true });
    expect(settingsToProps({ ...fresh(), reducedMotion: 'on', followPointer: false, touchable: false })).toMatchObject({
      reducedMotion: true,
      trackCursor: false,
      interactive: false,
    });
    expect(settingsToProps({ ...fresh(), reducedMotion: 'off' }).reducedMotion).toBe(false);
  });

  it('lets the wander switch win over the wandering range', () => {
    const s = setFine(fresh(), control('fine.behavior.roam'), 2.5);
    expect(settingsToProps(s).behavior.roam).toBe(2.5);
    expect(settingsToProps({ ...s, wander: false }).behavior.roam).toBe(0);
  });

  it('is really calm in calm mode, and keeps the dials for afterwards', () => {
    let s = withPersonality(fresh(), 'playful');
    s = setFine(s, control('fine.behavior.fidgets'), 3);
    s = setFine(s, control('fine.emotes.confetti'), true);
    s = setFine(s, control('fine.look.eyeWidth'), 5);
    const calm: AvatarSettings = { ...s, calm: true };
    const props = settingsToProps(calm);
    expect(props.calm).toBe(true);
    expect(props.behavior).toEqual({ powerUp: true });
    // The look is not behaviour: it stays.
    expect(props.look.eyeWidth).toBe(5);
    expect(effectiveConfig(calm).behavior).toEqual({ ...resolveConfig('calm').behavior });
    expect(effectiveConfig(calm).behavior.pastimes).toBe(false);
    expect(effectiveConfig(calm).behavior.emotes.manga).toBe(false);
    // Switch it off and everything is back.
    expect(settingsToProps({ ...calm, calm: false })).toEqual(settingsToProps(s));
  });

  it('gives the engine its sleep delay, in a form the engine accepts', () => {
    expect(settingsToEngineOptions(fresh())).toEqual({ sleepAfterMs: 1_800_000 });
    let t = 0;
    const engine = new AvatarEngine({ now: () => t, wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' } });
    engine.setOptions(settingsToEngineOptions({ ...fresh(), sleepAfterMin: 0.5 }));
    engine.send({ type: 'user_active' });
    t += 20_000;
    engine.tick();
    expect(engine.getSnapshot().state).not.toBe('sleeping');
    t += 15_000;
    engine.tick();
    expect(engine.getSnapshot().state).toBe('sleeping');
  });
});

describe('presets', () => {
  it('moves the behaviour controls to the temperament and hands fine-tuned behaviour back', () => {
    let s = fresh();
    s = setFine(s, control('fine.behavior.bounce'), 0);
    s = setFine(s, control('fine.emotes.love'), false);
    s = setFine(s, control('fine.look.eyeWidth'), 5);
    s = setFine(s, control('fine.colors.blush'), '#ff0000');
    s = { ...s, pastimesOff: ['coffee'] };

    const playful = withPersonality(s, 'playful');
    expect(playful).toMatchObject({ personality: 'playful', loudness: 1.3, motion: 1.25, pastimeEveryMin: 8, pastimes: true, lettering: true });
    expect(playful.fine).toEqual({ colors: { blush: '#ff0000' }, look: { eyeWidth: 5 }, behavior: {}, emotes: {} });
    expect(playful.pastimesOff).toEqual(['coffee']);
    // What it shows is what the temperament is.
    expect(effectiveConfig(playful).behavior.bounce).toBe(resolveConfig('playful').behavior.bounce);
    expect(effectiveConfig(playful).behavior.motion).toBe(resolveConfig('playful').behavior.motion);

    const calm = withPersonality(s, 'calm');
    expect(calm).toMatchObject({ loudness: 0.4, motion: 0.6, wander: false, pastimes: false, life: false, dayNight: false, lettering: false, marks: false });
    const config = effectiveConfig(calm);
    expect(config.behavior.emotes.sfx).toBe(false);
    expect(config.behavior.pastimes).toBe(false);
    expect(config.behavior.roam).toBe(0);

    // And back again is the designed character.
    expect(withPersonality(withPersonality(fresh(), 'calm'), 'balanced')).toEqual(fresh());
  });

  it('lets a new palette show: colours that would hide it are handed back', () => {
    let s = fresh();
    s = setFine(s, control('fine.colors.body'), '#111111');
    s = setFine(s, control('fine.colors.blush'), '#222222');
    s = setFine(s, control('fine.colors.mouth'), '#333333');
    const rose = withPalette(s, 'rose');
    expect(rose.palette).toBe('rose');
    // Rose sets its own blush; nothing sets the mouth.
    expect(rose.fine.colors).toEqual({ mouth: '#333333' });
    expect(fineValue(rose, control('fine.colors.body'))).toBe(PALETTES.rose.body);
    expect(fineValue(rose, control('fine.colors.blush'))).toBe(PALETTES.rose.blush);
    expect(withPalette(s, 'nope' as PaletteName).palette).toBe('classic');
  });

  it('shows light eyes for the glowing style until a colour is picked', () => {
    const eye = control('fine.colors.eye');
    expect(fineValue(fresh(), eye)).toBe('#161a3a');
    expect(fineValue({ ...fresh(), eyeStyle: 'glow' }, eye)).toBe('#ffffff');
    expect(fineValue({ ...fresh(), eyeStyle: 'glow', palette: 'sun' }, eye)).toBe(PALETTES.sun.eye);
    expect(fineValue(fresh(), control('fine.colors.shade'))).toBeNull();
  });
});

describe('the trailing setting', () => {
  it('is nothing by default, keeps a choice, and falls back to nothing for anything else', () => {
    expect(fresh().trailing).toBe('none');
    for (const name of TRAILING) expect(sanitizeSettings({ trailing: name }).trailing, name).toBe(name);
    for (const junk of ['cloak', 'Scarf', 7, null, ['scarf']]) expect(sanitizeSettings({ trailing: junk }).trailing, String(junk)).toBe('none');
  });

  it('reaches the look in calm mode too, since it is a look and not play', () => {
    expect(settingsToProps({ ...fresh(), trailing: 'cape' }).look.trailing).toBe('cape');
    expect(settingsToProps({ ...fresh(), trailing: 'cape', calm: true }).look.trailing).toBe('cape');
    expect(settingsToProps(fresh()).look.trailing).toBe('none');
  });
});

describe('the softness setting', () => {
  it('follows the temperament until it is changed, and is clamped to its range', () => {
    const jelly = control('fine.behavior.jelly');
    expect(jelly.label).toBe('Softness');
    expect(fineValue(withPersonality(fresh(), 'calm'), jelly)).toBe(0.35);
    expect(fineValue(fresh(), jelly)).toBe(1);
    expect(fineValue(withPersonality(fresh(), 'playful'), jelly)).toBe(1.3);
    // Not sent until the person changes it, so the temperament's own value stands.
    expect(settingsToProps(fresh()).behavior.jelly).toBeUndefined();
    const soft = setFine(fresh(), jelly, 0);
    expect(settingsToProps(soft).behavior.jelly).toBe(0);
    expect(setFine(fresh(), jelly, 9).fine.behavior.jelly).toBe(1.5);
    expect(sanitizeSettings({ fine: { behavior: { jelly: -2 } } }).fine.behavior.jelly).toBe(0);
    expect(sanitizeSettings({ fine: { behavior: { jelly: 'soft' } } }).fine.behavior.jelly).toBeUndefined();
  });
});
