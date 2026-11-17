import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { chromeLocale, isLang, LANG_NAMES, LANGS, matchLang, PAGE_KEY_PREFIXES } from '../../src/core/langs';
import { defaultSettings, parseSettings } from '../../src/core/settings';
import { newerVersion } from '../../src/core/version';
import { en } from '../../src/i18n/en';
import { translate, type MessageKey } from '../../src/shared/i18n';
import { parseUpdateState } from '../../src/shared/updates';

// Vitest runs from the repository root.
const root = process.cwd();
const tables = import.meta.glob<Record<string, Record<string, string>>>('../../src/i18n/*.ts', { eager: true });
const tableFor = (lang: string) => {
  const mod = tables[`../../src/i18n/${lang}.ts`];
  return mod ? Object.values(mod).find((v) => v && typeof v === 'object') : undefined;
};
const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const localesDir = join(root, 'public/_locales');
const readLocale = (dir: string) =>
  JSON.parse(readFileSync(join(localesDir, dir, 'messages.json'), 'utf8')) as Record<string, { message: string }>;

describe('languages', () => {
  it('each has a string table and a Chrome locale, and nothing extra exists', () => {
    const files = Object.keys(tables).map((p) => p.replace(/^.*\/(.+)\.ts$/, '$1'));
    expect(files.sort()).toEqual([...LANGS].sort());
    expect(readdirSync(localesDir).sort()).toEqual(LANGS.map(chromeLocale).sort());
    for (const lang of LANGS) expect(LANG_NAMES[lang]).toBeTruthy();
  });

  it.each(LANGS.filter((l) => l !== 'en'))('%s translates every string, keeping the placeholders', (lang) => {
    const table = tableFor(lang)!;
    for (const key of Object.keys(en) as MessageKey[]) {
      expect(table[key]?.trim(), `${lang}: ${key}`).toBeTruthy();
      expect(holes(table[key]!), `${lang}: ${key}`).toEqual(holes(en[key]));
    }
    expect(Object.keys(table).filter((k) => !(k in en))).toEqual([]);
  });

  it.each(LANGS)('%s names the extension within the store limits', (lang) => {
    const base = readLocale('en');
    const msgs = readLocale(chromeLocale(lang));
    expect(Object.keys(msgs).sort()).toEqual(Object.keys(base).sort());
    expect([...msgs.extName!.message].length).toBeLessThanOrEqual(75);
    expect([...msgs.extDescription!.message].length).toBeLessThanOrEqual(132);
    expect(msgs.extName!.message.startsWith('Auroreel — ')).toBe(true);
    expect(msgs.extDescription!.message).toContain('YouTube™');
  });

  it('follows the browser language to the closest one', () => {
    expect(matchLang('vi-VN')).toBe('vi');
    expect(matchLang('pt-PT')).toBe('pt-BR');
    expect(matchLang('pt_BR')).toBe('pt-BR');
    expect(matchLang('es-419')).toBe('es');
    expect(matchLang('zh-HK')).toBe('zh-TW');
    expect(matchLang('zh-Hant-TW')).toBe('zh-TW');
    expect(matchLang('zh')).toBe('zh-CN');
    expect(matchLang('in')).toBe('id');
    expect(matchLang('ja-JP')).toBe('ja');
    expect(matchLang('nl')).toBe('en');
    expect(matchLang(undefined)).toBe('en');
    expect(isLang('ko')).toBe(true);
    expect(isLang('xx')).toBe(false);
  });

  it('falls back to English, then to the key', () => {
    expect(translate('ja', 'common.close')).not.toBe('');
    expect(translate('vi', 'about.version', { v: '1.2.3' })).toContain('1.2.3');
    expect(translate('de', 'nope' as MessageKey)).toBe('nope');
  });

  it('keeps the chosen language in the settings, and drops unknown ones', () => {
    expect(parseSettings({ language: 'zh-TW' }).language).toBe('zh-TW');
    expect(parseSettings({ language: 'klingon' }).language).toBe('auto');
    const d = defaultSettings();
    expect(d.updateNotices).toBe(true);
    expect(d.panelOnClick).toBe(false);
    expect(parseSettings({ updateNotices: false, panelOnClick: true })).toMatchObject({
      updateNotices: false,
      panelOnClick: true,
    });
  });

  // The content script's build keeps only these keys (vite.config.ts): anything else would show as a raw key.
  it('the content script asks only for strings its build keeps', () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (e.isDirectory()) walk(join(dir, e.name));
        else if (e.name.endsWith('.ts')) files.push(join(dir, e.name));
      }
    };
    walk(join(root, 'src/content'));
    const used = new Set<string>();
    for (const f of files) {
      const code = readFileSync(f, 'utf8');
      for (const m of code.matchAll(/'([a-z][\w]*\.[\w.-]+)'/g)) if (m[1]! in en) used.add(m[1]!);
      for (const m of code.matchAll(/`([a-z][\w]*\.)\$\{/g)) used.add(m[1]!);
    }
    expect(used.size).toBeGreaterThan(20);
    for (const key of used)
      expect(
        PAGE_KEY_PREFIXES.some((p) => key.startsWith(p)),
        key,
      ).toBe(true);
  });
});

describe('versions', () => {
  it('compares versions part by part', () => {
    expect(newerVersion('1.10.0', '1.9.9')).toBe(true);
    expect(newerVersion('1.0.0', '1.0.0')).toBe(false);
    expect(newerVersion('1.0', '1.0.1')).toBe(false);
    expect(newerVersion('2.0.0', '1.99.99')).toBe(true);
  });

  it('reads the stored update state defensively', () => {
    expect(parseUpdateState(null)).toEqual({});
    expect(parseUpdateState({ ready: '1.2.0', updated: { from: '1.0.0', to: '1.1.0' } })).toEqual({
      ready: '1.2.0',
      updated: { from: '1.0.0', to: '1.1.0' },
    });
    expect(parseUpdateState({ ready: '<script>', updated: { from: 1 } })).toEqual({});
  });
});
