/**
 * Registers every language's table at once — for the content script (whose build trims each table to the strings it
 * shows, see vite.config.ts) and for tests. The popup, side panel and studio load only the language in use
 * (`ui/langs.ts`).
 */
import { de } from '../i18n/de.ts';
import { es } from '../i18n/es.ts';
import { fr } from '../i18n/fr.ts';
import { hi } from '../i18n/hi.ts';
import { id } from '../i18n/id.ts';
import { it } from '../i18n/it.ts';
import { ja } from '../i18n/ja.ts';
import { ko } from '../i18n/ko.ts';
import { pl } from '../i18n/pl.ts';
import { ptBR } from '../i18n/pt-BR.ts';
import { ru } from '../i18n/ru.ts';
import { th } from '../i18n/th.ts';
import { tr } from '../i18n/tr.ts';
import { vi } from '../i18n/vi.ts';
import { zhCN } from '../i18n/zh-CN.ts';
import { zhTW } from '../i18n/zh-TW.ts';
import { registerLang } from './i18n.ts';

const ALL = {
  vi,
  es,
  'pt-BR': ptBR,
  fr,
  de,
  it,
  pl,
  tr,
  ru,
  hi,
  th,
  id,
  ja,
  ko,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
} as const;
for (const [lang, table] of Object.entries(ALL)) registerLang(lang as keyof typeof ALL, table);
