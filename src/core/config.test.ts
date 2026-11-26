import { describe, expect, it } from 'vitest';
import { resolveConfig, type PersonalityName } from './config';

describe('resolving a configuration', () => {
  it('falls back to balanced for a name that is not a personality', () => {
    const balanced = resolveConfig('balanced');
    for (const name of ['turbo', '', 'constructor', '__proto__', 'toString']) {
      expect(resolveConfig(name as PersonalityName), name).toEqual(balanced);
    }
    expect(resolveConfig(null as never)).toEqual(balanced);
  });

  it('treats null or non-object overrides as none', () => {
    const balanced = resolveConfig('balanced');
    expect(resolveConfig('balanced', null as never)).toEqual(balanced);
    expect(resolveConfig('balanced', 'nope' as never)).toEqual(balanced);
  });

  it('treats null sections of overrides as none', () => {
    const balanced = resolveConfig('balanced');
    expect(resolveConfig('balanced', { look: null } as never)).toEqual(balanced);
    expect(resolveConfig('balanced', { behavior: null } as never)).toEqual(balanced);
    expect(resolveConfig('balanced', { behavior: { emotes: null } } as never)).toEqual(balanced);
    expect(resolveConfig('balanced', { behavior: { pastimeKinds: null } } as never)).toEqual(balanced);
  });

  it('does not let an undefined override overwrite a preset value', () => {
    const playful = resolveConfig('playful');
    expect(resolveConfig('playful', { behavior: { motion: undefined } }).behavior.motion).toBe(playful.behavior.motion);
    expect(resolveConfig('playful', { behavior: { emotes: { thinking: undefined } } }).behavior.emotes.thinking).toBe(true);
  });
});
