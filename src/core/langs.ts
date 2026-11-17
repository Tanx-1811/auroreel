/**
 * Languages of Auroreel's own UI. BCP 47 tags: they name `src/i18n/<tag>.ts`, go into `<html lang>` and
 * `toLocaleString()`. Chrome's `public/_locales` folders spell the same tags with `_` (pt_BR, zh_CN).
 */
export const LANGS = [
  'en',
  'vi',
  'es',
  'pt-BR',
  'fr',
  'de',
  'it',
  'pl',
  'tr',
  'ru',
  'hi',
  'th',
  'id',
  'ja',
  'ko',
  'zh-CN',
  'zh-TW',
] as const;

export type Lang = (typeof LANGS)[number];

/** Each language in its own words, for the picker. */
export const LANG_NAMES: Record<Lang, string> = {
  en: 'English',
  vi: 'Tiếng Việt',
  es: 'Español',
  'pt-BR': 'Português (Brasil)',
  fr: 'Français',
  de: 'Deutsch',
  it: 'Italiano',
  pl: 'Polski',
  tr: 'Türkçe',
  ru: 'Русский',
  hi: 'हिन्दी',
  th: 'ไทย',
  id: 'Bahasa Indonesia',
  ja: '日本語',
  ko: '한국어',
  'zh-CN': '简体中文',
  'zh-TW': '繁體中文',
};

/**
 * Strings the content script shows on video pages. Its build keeps only these keys of every table
 * (vite.config.ts), so seventeen languages don't weigh on every page; a unit test checks the content code asks for
 * nothing else.
 */
export const PAGE_KEY_PREFIXES = ['page.', 'common.', 'preset.', 'filter.'] as const;

/** Chrome's `_locales` folder name for a language. */
export const chromeLocale = (lang: Lang): string => lang.replace('-', '_');

/**
 * The supported language closest to a browser language ("pt-PT" → Brazilian Portuguese, "zh-HK" → Traditional
 * Chinese, "es-419" → Spanish); English when nothing is close.
 */
export function matchLang(tag: string | undefined): Lang {
  const t = (tag ?? '').trim().toLowerCase().replace(/_/g, '-');
  const exact = LANGS.find((l) => l.toLowerCase() === t);
  if (exact) return exact;
  const base = t.split('-')[0];
  if (base === 'zh') return /-(tw|hk|mo|hant)\b/.test(t) ? 'zh-TW' : 'zh-CN';
  if (base === 'in') return 'id'; // the old code for Indonesian
  return LANGS.find((l) => l.split('-')[0] === base) ?? 'en';
}

export function isLang(v: unknown): v is Lang {
  return typeof v === 'string' && (LANGS as readonly string[]).includes(v);
}
