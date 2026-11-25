import { describe, expect, it } from 'vitest';
import {
  alphaOf,
  DEFAULT_EFFECTS,
  EFFECTS,
  effectColors,
  effectSpec,
  parseEffects,
  particleCount,
  seeded,
  spawn,
  step,
} from '../../src/core/effects';
import { defaultSettings, forgetThemes, parseSettings } from '../../src/core/settings';

describe('backdrop effects', () => {
  it('validates stored values', () => {
    expect(parseEffects(undefined)).toEqual(DEFAULT_EFFECTS);
    expect(parseEffects({ kind: 'snow', amount: 999, speed: 1 })).toEqual({ kind: 'snow', amount: 100, speed: 25 });
    expect(parseEffects({ kind: 'lasers', amount: 'x' })).toEqual(DEFAULT_EFFECTS);
    expect(parseSettings({ effects: { kind: 'sakura' } }).effects.kind).toBe('sakura');
    expect(defaultSettings().effects.kind).toBe('none');
  });

  it('has a look and colours for every effect, in both modes', () => {
    for (const id of EFFECTS) {
      if (id === 'none') {
        expect(effectSpec(id)).toBeNull();
        continue;
      }
      expect(effectSpec(id)).not.toBeNull();
      for (const mode of ['dark', 'light'] as const) {
        const colors = effectColors(id, mode, '#8b5cf6');
        expect(colors.length).toBeGreaterThan(0);
        for (const c of colors) expect(c).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  it('scales the count with the screen and the amount, within limits', () => {
    const spec = effectSpec('snow')!;
    const small = particleCount(spec, 50, 800, 600);
    const big = particleCount(spec, 50, 2560, 1440);
    expect(big).toBeGreaterThan(small);
    expect(particleCount(spec, 100, 1440, 900)).toBeGreaterThan(particleCount(spec, 20, 1440, 900));
    expect(particleCount(spec, 100, 10_000, 10_000)).toBe(220);
    expect(particleCount(spec, 10, 10, 10)).toBe(4);
  });

  it('falling particles leave at the bottom and come back from the top', () => {
    const spec = effectSpec('snow')!;
    const r = seeded(1);
    const p = spawn(spec, 1000, 800, r, false, 2);
    expect(p.y).toBeLessThan(0);
    let alive = true;
    for (let i = 0; i < 2000 && alive; i++) alive = step(p, spec, 0.1, 1000, 800, 100);
    expect(alive).toBe(false);
  });

  it('rising bubbles start below; stars and fireflies wrap around and never leave', () => {
    const r = seeded(2);
    const bubble = spawn(effectSpec('bubbles')!, 1000, 800, r, false, 2);
    expect(bubble.y).toBeGreaterThan(800);
    for (const id of ['stars', 'fireflies'] as const) {
      const spec = effectSpec(id)!;
      const p = spawn(spec, 400, 300, r, true, 2);
      for (let i = 0; i < 3000; i++) expect(step(p, spec, 0.1, 400, 300, 200)).toBe(true);
    }
  });

  it('keeps opacity between 0 and 1', () => {
    const r = seeded(3);
    for (const id of EFFECTS) {
      const spec = effectSpec(id);
      if (!spec) continue;
      for (let i = 0; i < 50; i++) {
        const p = spawn(spec, 500, 500, r, true, 3);
        p.phase = r() * 100;
        const a = alphaOf(p, spec);
        expect(a).toBeGreaterThanOrEqual(0);
        expect(a).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('forgetting deleted themes', () => {
  it('resets everything that pointed at them', () => {
    const s = defaultSettings();
    const before = {
      ...s,
      themeId: 'custom-a',
      schedule: { ...s.schedule, lightThemeId: 'custom-a', darkThemeId: 'custom-b' },
      sites: { ...s.sites, youtube: { ...s.sites.youtube, themeId: 'custom-b' } },
      favorites: ['custom-a', 'aurora'],
    };
    const after = forgetThemes(before, ['custom-a', 'custom-b']);
    expect(after.themeId).toBe(s.themeId);
    expect(after.schedule.lightThemeId).toBe(s.schedule.lightThemeId);
    expect(after.schedule.darkThemeId).toBe(s.schedule.darkThemeId);
    expect(after.sites.youtube.themeId).toBeNull();
    expect(after.favorites).toEqual(['aurora']);
    expect(forgetThemes(before, [])).toBe(before);
  });
});
