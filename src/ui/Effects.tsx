/** Backdrop effects: the choice (chips), a live preview and the compact popup version. */
import { useEffect, useRef } from 'react';
import { formatColor, toHex } from '../core/color.ts';
import { backdropLayers, hasBackdrop } from '../core/css/common.ts';
import { EFFECTS, type EffectId, type EffectSettings } from '../core/effects.ts';
import { activeThemeId } from '../core/schedule.ts';
import type { Settings } from '../core/settings.ts';
import { findTheme, resolvePalette, type Theme } from '../core/themes.ts';
import type { PlatformId } from '../core/platforms.ts';
import type { MessageKey } from '../shared/i18n.ts';
import { FxRenderer } from '../shared/fx-renderer.ts';
import { useT } from './i18n.tsx';

/** The theme a site shows right now (its own theme, the schedule…). */
export function siteTheme(settings: Settings, themes: Theme[], platform: PlatformId): Theme | null {
  return findTheme(
    activeThemeId(settings, platform, new Date(), matchMedia('(prefers-color-scheme: dark)').matches),
    themes,
  );
}

export function FxChips({ value, onChange }: { value: EffectId; onChange: (v: EffectId) => void }) {
  const t = useT();
  return (
    <div className="chips fx-chips" role="group" aria-label={t('decor.fx')}>
      {EFFECTS.map((id) => (
        <button key={id} type="button" className="chip" aria-pressed={value === id} onClick={() => onChange(id)}>
          {t(`decor.fx.${id}` as MessageKey)}
        </button>
      ))}
    </div>
  );
}

/** The effect over the theme's backdrop, moving as it will on the page. */
export function FxPreview({ theme, effect }: { theme: Theme | null; effect: EffectSettings }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<FxRenderer | null>(null);
  const palette = theme ? resolvePalette(theme) : null;
  const mode = palette?.mode ?? 'dark';
  const accent = palette ? toHex(palette.accent) : '#8b5cf6';

  useEffect(() => {
    if (!canvas.current || !box.current) return;
    const r = new FxRenderer(canvas.current, 11, 3);
    renderer.current = r;
    const el = box.current;
    const ro = new ResizeObserver(() => r.resize(el.clientWidth, el.clientHeight));
    ro.observe(el);
    return () => {
      ro.disconnect();
      r.stop();
      renderer.current = null;
    };
  }, []);

  useEffect(() => {
    renderer.current?.set({ effect, mode, accent });
  }, [effect, mode, accent]);

  const layers = theme && palette ? backdropLayers(theme, palette) : null;
  return (
    <div
      ref={box}
      className="fx-preview"
      aria-hidden="true"
      style={{
        backgroundColor: palette ? formatColor(palette.bg) : '#0b0a12',
        backgroundImage: layers?.background ?? undefined,
      }}
    >
      <canvas ref={canvas} />
    </div>
  );
}

/** Popup / side panel: the effect for sites with a backdrop. */
export function FxQuick({
  settings,
  themes,
  platform,
  update,
}: {
  settings: Settings;
  themes: Theme[];
  platform: PlatformId;
  update: (fn: (s: Settings) => Settings) => unknown;
}) {
  const t = useT();
  const theme = siteTheme(settings, themes, platform);
  return (
    <>
      <FxChips
        value={settings.effects.kind}
        onChange={(kind) => update((s) => ({ ...s, effects: { ...s.effects, kind } }))}
      />
      {settings.effects.kind !== 'none' && theme && !hasBackdrop(theme) ? (
        <p className="muted small">{t('decor.fxNoBackdrop')}</p>
      ) : null}
    </>
  );
}
