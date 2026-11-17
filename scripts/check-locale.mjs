// Checks one translation against English before it lands:
//
//   src/i18n/<lang>.ts                every key, nothing extra, no empty string, the same {placeholders}
//   public/_locales/<lang_>/messages.json   the same keys; name ≤ 75 and summary ≤ 132 characters
//   docs/store/<lang>.md              the Store description: ≤ 16,000 characters, ≤ 5 sites named, none 5+ times,
//                                     "YouTube™" and Google's trademark line kept
//
//   node scripts/check-locale.mjs ja        (or several: es fr de …; no argument = every language)
//
// Exit code 1 on errors. Warnings (left in English, much longer than English) are for a human to look at.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const { en } = await import(pathToFileURL(join(root, 'src/i18n/en.ts')).href);
const langs = process.argv.slice(2).length
  ? process.argv.slice(2)
  : readdirSync(join(root, 'src/i18n'))
      .filter((f) => /^[a-z]{2}(-[A-Z]{2})?\.ts$/.test(f) && f !== 'en.ts')
      .map((f) => f.slice(0, -3));

const graphemes = (s) => [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].length;
const holes = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
// Words that stay the same in every language.
const SAME = /^(Auroreel|OLED|4K|HDR|PiP|A–B|[\d\s.,×%:+−-]+|\{\w+\}.*|.{1,3})$/u;
const BRANDS = ['YouTube', 'Twitch', 'Netflix', 'Prime Video', 'Disney+', 'Vimeo', 'FPT Play', 'VieON'];

let failed = false;
for (const lang of langs) {
  const errors = [];
  const warnings = [];

  // ---------- UI strings ----------
  const file = join(root, 'src/i18n', `${lang}.ts`);
  if (!existsSync(file)) errors.push(`${file} is missing`);
  else {
    const mod = await import(pathToFileURL(file).href);
    const table = Object.values(mod).find((v) => v && typeof v === 'object');
    if (!table) errors.push('no exported table');
    else {
      for (const key of Object.keys(en)) {
        const v = table[key];
        if (typeof v !== 'string' || !v.trim()) {
          errors.push(`missing or empty: ${key}`);
          continue;
        }
        if (holes(v).join() !== holes(en[key]).join())
          errors.push(`placeholders differ in ${key}: {${holes(en[key]).join('},{')}} → {${holes(v).join('},{')}}`);
        if (v === en[key] && !SAME.test(v) && !key.startsWith('theme.')) warnings.push(`still English: ${key} = ${v}`);
        if (graphemes(v) > Math.max(28, graphemes(en[key]) * 1.6))
          warnings.push(`long (${graphemes(v)} vs ${graphemes(en[key])}): ${key}`);
      }
      for (const key of Object.keys(table)) if (!(key in en)) errors.push(`extra key: ${key}`);
    }
  }

  // ---------- Manifest strings ----------
  const loc = (l) => join(root, 'public/_locales', l.replace('-', '_'), 'messages.json');
  if (!existsSync(loc(lang))) errors.push(`${loc(lang)} is missing`);
  else {
    const base = JSON.parse(readFileSync(loc('en'), 'utf8'));
    let msgs;
    try {
      msgs = JSON.parse(readFileSync(loc(lang), 'utf8'));
    } catch (e) {
      errors.push(`messages.json: ${e.message}`);
    }
    if (msgs) {
      for (const k of Object.keys(base)) if (!msgs[k]?.message?.trim()) errors.push(`messages.json: missing ${k}`);
      for (const k of Object.keys(msgs)) if (!(k in base)) errors.push(`messages.json: extra ${k}`);
      const name = msgs.extName?.message ?? '';
      const summary = msgs.extDescription?.message ?? '';
      if ([...name].length > 75) errors.push(`extName is ${[...name].length} characters (≤ 75)`);
      if ([...summary].length > 132) errors.push(`extDescription is ${[...summary].length} characters (≤ 132)`);
      if (!name.startsWith('Auroreel — ')) errors.push('extName must start with "Auroreel — "');
      if (!summary.includes('YouTube™')) errors.push('extDescription must keep "YouTube™"');
    }
  }

  // ---------- Store description ----------
  // English and Vietnamese live in docs/STORE_LISTING.md (npm run store checks them).
  const store = join(root, 'docs/store', `${lang}.md`);
  if (lang !== 'vi' && !existsSync(store)) errors.push(`${store} is missing`);
  else if (lang !== 'vi') {
    const d = readFileSync(store, 'utf8');
    if ([...d].length > 16_000) errors.push('store description > 16,000 characters');
    const named = BRANDS.filter((b) => d.includes(b));
    if (named.length > 5) errors.push(`store description names ${named.length} sites (${named.join(', ')}); keep 5`);
    for (const b of named) {
      const n = d.split(b).length - 1;
      if (n > 4) errors.push(`store description says "${b}" ${n} times; keep it to 4`);
    }
    if (!d.includes('YouTube™')) errors.push('store description must say "YouTube™" at the first mention');
    if (!d.includes('Google LLC')) errors.push("store description lost Google's trademark line (Google LLC)");
    if (/^#/m.test(d)) errors.push('store description: no Markdown headings (# …) — plain text like the English one');
  }

  failed ||= errors.length > 0;
  console.log(
    `\n${lang}: ${errors.length ? `${errors.length} error(s)` : 'OK'}${warnings.length ? `, ${warnings.length} warning(s)` : ''}`,
  );
  for (const e of errors) console.log(`  ✗ ${e}`);
  for (const w of warnings) console.log(`  ! ${w}`);
}
process.exit(failed ? 1 : 0);
