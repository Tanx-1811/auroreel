import { matchLang, type Lang } from '../core/langs.ts';
import type { Theme } from '../core/themes.ts';
import { en, type MessageKey, type Messages } from '../i18n/en.ts';

export { LANGS, LANG_NAMES, PAGE_KEY_PREFIXES, type Lang } from '../core/langs.ts';
export type { MessageKey };
export type Vars = Record<string, string | number>;

/**
 * Loaded string tables. English is built in; the popup, side panel and studio load the chosen language on demand
 * (`ui/langs.ts`) so they don't parse seventeen of them; the content script registers its trimmed copies up front
 * (`shared/allStrings.ts`).
 */
const TABLES: Partial<Record<Lang, Partial<Messages>>> = { en };

export function registerLang(lang: Lang, table: Partial<Messages>): void {
  TABLES[lang] = table;
}

export function isLangLoaded(lang: Lang): boolean {
  return !!TABLES[lang];
}

export function resolveLang(pref: 'auto' | Lang): Lang {
  if (pref !== 'auto') return pref;
  let ui: string | undefined;
  try {
    ui = chrome.i18n?.getUILanguage?.() ?? navigator.language;
  } catch {
    ui = navigator.language;
  }
  return matchLang(ui);
}

export function translate(lang: Lang, key: MessageKey, vars?: Vars): string {
  let s: string = TABLES[lang]?.[key] ?? en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

/** A built-in theme's name in the UI language; the user's own themes keep the name they were given. */
export function themeName(theme: Pick<Theme, 'id' | 'name' | 'builtIn'>, lang: Lang): string {
  if (!theme.builtIn) return theme.name;
  const key = `theme.${theme.id}`;
  return key in en ? translate(lang, key as MessageKey) : theme.name;
}
