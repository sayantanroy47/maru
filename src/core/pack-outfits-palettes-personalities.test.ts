/**
 * Outfits, palettes and temperaments from packs: registered as any pack's
 * content is, found by name beside the built-in ones, kept in stored
 * settings even while their pack is not loaded, and turned away with a
 * warning when they cannot be used.
 */
import { describe, expect, it, vi } from 'vitest';
import { PALETTES, PERSONALITIES, paletteNamed, paletteNames, personalityNamed, personalityNames, resolveConfig } from './config';
import { registerOutfits, registerPack, registerPalettes, registerPersonalities } from './packs';
import { DEFAULT_SETTINGS, sanitizeSettings, withOutfit, withPalette, withPersonality } from './settings';
import { OUTFIT_NAMES, outfitNamed, outfitNames, outfitOf } from './wardrobe';

const DOT = [{ d: 'M-2 0A2 2 0 1 0 2 0A2 2 0 1 0 -2 0Z', fill: 'ink' as const }];

registerPack({
  name: 'acme',
  wearables: { 'acme.visor': { sprite: DOT, place: 'face' } },
  outfits: {
    // A pack's own piece beside built-in ones, registered in the same pack.
    'acme.racer': { head: 'racingHelmet', face: 'acme.visor', body: 'jersey', trailing: 'scarf', title: 'Racer' },
    'acme.cap': { head: 'peakedCap' },
  },
  palettes: { 'acme.dusk': { colors: { body: '#5b4b8a', blush: '#ff9eb5' }, title: 'Dusk' } },
  personalities: { 'acme.zen': { behavior: { motion: 0.5, fidgets: 0, emotes: { sfx: false } }, look: { shading: 'soft' }, title: 'Zen' } },
});

describe('outfits from packs', () => {
  it('are found by name, every slot filled in, after the built-in ones', () => {
    expect(outfitNamed('acme.racer')).toEqual({ head: 'racingHelmet', face: 'acme.visor', body: 'jersey', back: 'none', trailing: 'scarf' });
    expect(outfitNamed('acme.cap')).toEqual({ head: 'peakedCap', face: 'none', body: 'none', back: 'none', trailing: 'none' });
    expect(outfitNames()).toEqual([...OUTFIT_NAMES, 'acme.racer', 'acme.cap']);
    expect(outfitNames()).toBe(outfitNames());
  });

  it('dress the avatar as a built-in outfit does, and are recognised when worn', () => {
    const look = resolveConfig('balanced', { look: { outfit: 'acme.racer' } }).look;
    expect(look.outfit).toBe('acme.racer');
    expect(look.wear).toEqual({ head: 'racingHelmet', face: 'acme.visor', body: 'jersey', back: 'none' });
    expect(look.trailing).toBe('scarf');
    expect(outfitOf(look.wear, look.trailing)).toBe('acme.racer');
    const dressed = withOutfit(DEFAULT_SETTINGS, 'acme.racer');
    expect(dressed.wear.face).toBe('acme.visor');
    expect(dressed.trailing).toBe('scarf');
  });

  it('are turned away when a piece is not worn in its slot, the cloth is unknown, or nothing is worn', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    registerOutfits({
      'acme.wrong': { head: 'jersey' },
      'acme.cloth': { head: 'peakedCap', trailing: 'veil' as never },
      'acme.bare': {},
      'acme.missing': { face: 'acme.nothing' },
    });
    for (const name of ['acme.wrong', 'acme.cloth', 'acme.bare', 'acme.missing']) expect(outfitNamed(name), name).toBeNull();
    expect(String(warn.mock.calls[0]?.[0])).toMatch(/acme\.wrong.*head.*acme\.cloth.*trailing.*acme\.bare.*at least one.*acme\.missing.*face/);
    warn.mockRestore();
  });
});

describe('palettes from packs', () => {
  it('are found by name after the built-in ones, and colour the avatar', () => {
    expect(paletteNamed('acme.dusk')).toEqual({ body: '#5b4b8a', blush: '#ff9eb5' });
    expect(paletteNamed('classic')).toBe(PALETTES.classic);
    expect(paletteNamed('nonsense')).toBeNull();
    expect(paletteNames()).toEqual([...Object.keys(PALETTES), 'acme.dusk']);
  });

  it('hand back single colours they set, as a built-in palette does', () => {
    const tuned = { ...DEFAULT_SETTINGS, fine: { ...DEFAULT_SETTINGS.fine, colors: { body: '#000000', blush: '#111111', eye: '#222222' } } };
    const next = withPalette(tuned, 'acme.dusk');
    expect(next.palette).toBe('acme.dusk');
    expect(next.fine.colors).toEqual({ eye: '#222222' });
  });

  it('are turned away with a colour that is not hex, or one it does not have', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    registerPalettes({
      'acme.css': { colors: { body: 'rebeccapurple' } },
      'acme.odd': { colors: { glitter: '#ffffff' } as never },
      'acme.none': { colors: {} },
    });
    for (const name of ['acme.css', 'acme.odd', 'acme.none']) expect(paletteNamed(name), name).toBeNull();
    expect(String(warn.mock.calls[0]?.[0])).toMatch(/acme\.css.*hex.*acme\.odd.*glitter.*acme\.none/);
    warn.mockRestore();
  });
});

describe('temperaments from packs', () => {
  it('are found by name after the built-in ones, and are where behaviour and look start from', () => {
    expect(personalityNames()).toEqual([...Object.keys(PERSONALITIES), 'acme.zen']);
    expect(personalityNamed('acme.zen')?.behavior?.motion).toBe(0.5);
    const config = resolveConfig('acme.zen', { behavior: { fidgets: 2 } });
    expect(config.behavior.motion).toBe(0.5);
    expect(config.behavior.emotes.sfx).toBe(false);
    expect(config.look.shading).toBe('soft');
    // What the host sets wins over the temperament.
    expect(config.behavior.fidgets).toBe(2);
    expect(withPersonality(DEFAULT_SETTINGS, 'acme.zen').motion).toBe(0.5);
  });

  it('fall back to balanced for a temperament nobody registered', () => {
    expect(resolveConfig('acme.unknown')).toEqual(resolveConfig('balanced'));
  });

  it('are turned away with a setting that does not exist or has the wrong kind of value', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    registerPersonalities({
      'acme.typo': { behavior: { moshun: 1 } as never },
      'acme.kind': { behavior: { motion: 'fast' } as never },
      'acme.extra': { customProps: {} } as never,
    });
    for (const name of ['acme.typo', 'acme.kind', 'acme.extra']) expect(personalityNamed(name), name).toBeNull();
    expect(String(warn.mock.calls[0]?.[0])).toMatch(/acme\.typo.*moshun.*acme\.kind.*motion.*acme\.extra.*customProps/);
    warn.mockRestore();
  });
});

describe('stored settings', () => {
  it("keep a pack's palette and temperament, even one not loaded, and drop junk", () => {
    const kept = sanitizeSettings({ ...DEFAULT_SETTINGS, palette: 'other.sea', personality: 'acme.zen' });
    expect(kept.palette).toBe('other.sea');
    expect(kept.personality).toBe('acme.zen');
    const junk = sanitizeSettings({ ...DEFAULT_SETTINGS, palette: 'sea', personality: 7 });
    expect(junk.palette).toBe(DEFAULT_SETTINGS.palette);
    expect(junk.personality).toBe(DEFAULT_SETTINGS.personality);
  });
});
