import { useEffect, useState } from 'react';
import type { Messages } from '../i18n/en.ts';
import { isLangLoaded, registerLang, type Lang } from '../shared/i18n.ts';

/** One chunk per language: the popup, side panel and studio load only the one in use. */
const LOADERS: Record<Exclude<Lang, 'en'>, () => Promise<Messages>> = {
  vi: () => import('../i18n/vi.ts').then((m) => m.vi),
  es: () => import('../i18n/es.ts').then((m) => m.es),
  'pt-BR': () => import('../i18n/pt-BR.ts').then((m) => m.ptBR),
  fr: () => import('../i18n/fr.ts').then((m) => m.fr),
  de: () => import('../i18n/de.ts').then((m) => m.de),
  it: () => import('../i18n/it.ts').then((m) => m.it),
  pl: () => import('../i18n/pl.ts').then((m) => m.pl),
  tr: () => import('../i18n/tr.ts').then((m) => m.tr),
  ru: () => import('../i18n/ru.ts').then((m) => m.ru),
  hi: () => import('../i18n/hi.ts').then((m) => m.hi),
  th: () => import('../i18n/th.ts').then((m) => m.th),
  id: () => import('../i18n/id.ts').then((m) => m.id),
  ja: () => import('../i18n/ja.ts').then((m) => m.ja),
  ko: () => import('../i18n/ko.ts').then((m) => m.ko),
  'zh-CN': () => import('../i18n/zh-CN.ts').then((m) => m.zhCN),
  'zh-TW': () => import('../i18n/zh-TW.ts').then((m) => m.zhTW),
};

export async function loadLang(lang: Lang): Promise<void> {
  if (lang === 'en' || isLangLoaded(lang)) return;
  registerLang(lang, await LOADERS[lang]());
}

/**
 * The language to show: `wanted` once its strings are loaded. While another one loads, the previous stays on screen
 * (no blank flash); null only before the first one is ready.
 */
export function useLoadedLang(wanted: Lang | null): Lang | null {
  const [shown, setShown] = useState<Lang | null>(() => (wanted && isLangLoaded(wanted) ? wanted : null));
  useEffect(() => {
    if (!wanted) return;
    let live = true;
    loadLang(wanted)
      .then(() => live && setShown(wanted))
      // A missing chunk shouldn't leave the page blank: English is always there.
      .catch(() => live && setShown('en'));
    return () => {
      live = false;
    };
  }, [wanted]);
  return shown;
}
