/**
 * Content script (document_start on supported sites; registered at run time
 * for every other site when the user allows it). Builds the page's stylesheet
 * from the settings and the active theme, runs the recolouring engine and the
 * player tools, and follows storage changes live.
 */
// Every language's page strings, registered before anything shows text.
import '../shared/allStrings.ts';
import { formatColor, toHex } from '../core/color.ts';
import { buildPageCss, sitePalette } from '../core/css/index.ts';
import { progressCss, scrollbarCss } from '../core/css/decor.ts';
import { subtitleCss } from '../core/css/subtitles.ts';
import { hasBackdrop } from '../core/css/common.ts';
import { GENERIC, PLATFORMS, platformForHost, type Platform } from '../core/platforms.ts';
import { activeThemeId, msUntilNextSwitch } from '../core/schedule.ts';
import type { Settings } from '../core/settings.ts';
import { adapterFor } from '../core/sites/index.ts';
import { findTheme, type Theme } from '../core/themes.ts';
import { resolveLang, translate } from '../shared/i18n.ts';
import type { PageStatus, ToPage } from '../shared/messages.ts';
import { loadState, SETTINGS_KEY, THEMES_KEY } from '../shared/storage.ts';
import { Engine } from './engine.ts';
import { PageFx } from './fx.ts';
import { PlayerTools } from './player/index.ts';
import { Styles } from './styles.ts';

declare const __RS_E2E__: boolean;

declare global {
  interface Window {
    __auroreel?: boolean;
  }
}

/** The e2e build maps local test pages to a platform with ?rs-platform=… */
function detectPlatform(): Platform {
  if (__RS_E2E__ && (location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
    const id = new URLSearchParams(location.search).get('rs-platform');
    return PLATFORMS.find((p) => p.id === id) ?? GENERIC;
  }
  return platformForHost(location.hostname) ?? GENERIC;
}

function main() {
  // Registered scripts and the manifest's can both match after an update; run once.
  if (window.__auroreel) return;
  window.__auroreel = true;

  const platform = detectPlatform();
  const base = adapterFor(platform.id);
  // In a frame (YouTube's live chat): flat colours — the page around it already shows the backdrop.
  const adapter = window.top !== window && base.backdrop ? { ...base, backdrop: false } : base;
  const styles = new Styles();
  const player = new PlayerTools();
  const fx = new PageFx();
  const engine = adapter.engine ? new Engine(adapter.engine, styles, platform.id, window.top !== window) : null;
  const darkQuery = matchMedia('(prefers-color-scheme: dark)');
  let settings: Settings | null = null;
  let themes: Theme[] = [];
  let skinPaused = false;
  let engineStarted = false;
  let scheduleTimer = 0;

  player.onToggleSkin = () => {
    skinPaused = !skinPaused;
    apply();
  };
  player.skinPaused = () => skinPaused;

  function currentTheme(s: Settings): Theme | null {
    if (platform.tier === 'player') return null;
    return findTheme(activeThemeId(s, platform.id, new Date(), darkQuery.matches), themes);
  }

  function apply() {
    const s = settings;
    if (!s) return;
    const site = s.sites[platform.id];
    const on = s.enabled && site.enabled;
    const lang = resolveLang(s.language);
    const theme = on && !skinPaused ? currentTheme(s) : null;
    const palette = theme ? sitePalette(adapter, theme) : null;

    const subtitles = on && site.player ? subtitleCss(s.subtitles) : '';
    if (on && !skinPaused && platform.tier !== 'player') {
      const accent = palette ? formatColor(palette.accent) : null;
      styles.setMain(
        subtitles +
          buildPageCss({
            adapter,
            theme,
            layout: site.layout,
            assetUrl: (p) => chrome.runtime.getURL(p),
            strings: { homeHidden: translate(lang, 'page.homeHidden') },
          }) +
          (adapter.progressBar ? progressCss(adapter.progressBar, s.progress, accent) : '') +
          scrollbarCss(s.scrollbar, !!palette),
      );
    } else {
      styles.clear();
      if (subtitles) styles.setMain(subtitles);
    }

    // Backdrop effects show only where the page is see-through over the theme's backdrop.
    fx.set(
      theme && palette && adapter.backdrop && hasBackdrop(theme)
        ? { effect: s.effects, mode: palette.mode, accent: toHex(palette.accent) }
        : null,
    );

    if (engine) {
      if (theme && palette) {
        const engineTheme = { palette, glass: adapter.backdrop && hasBackdrop(theme) ? theme.glass : null };
        if (!engineStarted) {
          engineStarted = true;
          void engine.start(engineTheme);
        } else engine.setTheme(engineTheme);
      } else engine.setTheme(null);
    }

    player.configure({
      settings: s.player,
      shortcuts: s.shortcuts,
      shortcutsOn: s.shortcutsOn,
      on: s.enabled && site.enabled && site.player,
      accent: palette ? formatColor(palette.accent) : platform.tier === 'player' ? '#8b5cf6' : platform.brand,
      accentText: palette ? formatColor(palette.accentText) : '#ffffff',
      lang,
      platform: platform.id,
      progress: s.progress,
      progressBar: on && !skinPaused ? adapter.progressBar : undefined,
      hideIn: adapter.toolbarHideIn,
      ignoreIn: adapter.ignoreVideosIn,
    });

    // YouTube's default quality is applied by youtube-main.js (page world), which reads this attribute.
    if (platform.id === 'youtube') {
      const q = on ? String(site.layout.quality ?? 'auto') : 'auto';
      if (q === 'auto') delete document.documentElement.dataset.rsQuality;
      else document.documentElement.dataset.rsQuality = q;
    }

    // Re-evaluate at the next day/night boundary.
    clearTimeout(scheduleTimer);
    if (on && s.schedule.mode === 'time' && !site.themeId) {
      scheduleTimer = window.setTimeout(
        apply,
        msUntilNextSwitch(s.schedule.dayStart, s.schedule.nightStart, new Date()),
      );
    }
  }

  void loadState().then((state) => {
    settings = state.settings;
    themes = state.themes;
    apply();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || (!changes[SETTINGS_KEY] && !changes[THEMES_KEY])) return;
    void loadState().then((state) => {
      settings = state.settings;
      themes = state.themes;
      apply();
    });
  });

  darkQuery.addEventListener('change', () => {
    if (settings?.schedule.mode === 'system') apply();
  });

  chrome.runtime.onMessage.addListener((msg: ToPage, _sender, reply) => {
    // Only the top frame answers (frames like YouTube's live chat have no player). Embedded players (a video site
    // inside another page's frame) still take the sleep timer, silently: the top frame's answer is the one shown.
    if (window.top !== window) {
      if (msg?.type === 'rs:sleep') player.setSleep(msg.sleep, true);
      return false;
    }
    const status = (): PageStatus => ({ platform: platform.id, skinPaused, ...player.status(), note: player.lastNote });
    if (msg?.type === 'rs:status') {
      reply(status());
    } else if (msg?.type === 'rs:action') {
      void player.run(msg.action).then(() => reply(status()));
      return true;
    } else if (msg?.type === 'rs:sleep') {
      player.setSleep(msg.sleep);
      reply(status());
    }
    return false;
  });
}

main();
