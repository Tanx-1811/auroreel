import type { CssContext } from '../css/common.ts';
import type { PlatformId } from '../platforms.ts';
import type { HueFamily } from '../remap.ts';
import type { ThemeMode } from '../themes.ts';

/** How the recolouring engine treats a site's custom properties. */
export interface EngineConfig {
  /** Custom properties the engine may recolour. */
  accept: RegExp;
  /** Never recolour these (colours over video, ads, status colours). */
  exclude?: RegExp;
  /**
   * Properties to recolour even when they aren't detected as switching between
   * light and dark (sites that only load the active palette, or whose
   * stylesheets can't be read).
   */
  semantic?: RegExp;
  /** Selectors the overrides are written for (where the site defines its palette). */
  rootSelectors: string[];
  brand: HueFamily[];
  link?: HueFamily[];
  /** Custom properties holding the site's background, text, surface and secondary text. */
  anchors: { bg?: string; text?: string; surface?: string; muted?: string };
  /**
   * The site's own background/text/surface/secondary-text colours, for sites
   * without token anchors (used when `anchors` don't resolve).
   */
  anchorColors?: { bg: string; text: string; surface?: string; muted?: string };
  /**
   * Also rewrite literal colours in every rule (and custom properties declared
   * on any selector) — for sites that hard-code colours or keep design tokens on
   * component classes (Netflix, FPT Play, VieON…).
   */
  rewrite?: boolean;
  /** Fetch cross-origin stylesheets the page can't expose (CORS, or via the service worker). */
  fetchCss?: boolean;
}

/** A site's own progress bar, for the knob decorations (css/decor.ts) and the always-on mini bar. */
export interface ProgressBarConfig {
  /** The player element holding the video and its controls. */
  root: string;
  /** Inside root: the knob that follows playback. */
  knob: string;
  /** Inside root: the played part of the bar. */
  played: string;
  /** Inside root: the bar's track (its height). */
  track: string;
  /** Inside root: the site's own knob decorations, hidden while ours is shown. */
  extras?: string[];
  /** Added to root while the video plays (the knob moves only then). */
  playing: string;
  /** Added to root while the site hides its controls (the mini bar shows only then). */
  idle: string;
}

export interface LayoutStrings {
  /** Shown where the home feed was hidden. */
  homeHidden: string;
}

export interface SiteAdapter {
  id: PlatformId;
  engine?: EngineConfig;
  /** Draw the theme backdrop behind the site (needs see-through page containers). */
  backdrop: boolean;
  /**
   * The site's design is fixed in this mode (no light/dark switch): themes of the
   * other mode are shown as their counterpart in this mode (`adaptPalette`).
   */
  siteMode?: ThemeMode;
  /** Theme CSS beyond the shared tokens/backdrop/fonts. */
  themeCss?: (ctx: CssContext) => string;
  /** CSS for the layout options; applies with or without a theme. */
  layoutCss?: (layout: Record<string, boolean | string>, strings: LayoutStrings) => string;
  /** Elements whose font must not change (captions, icon fonts). */
  fontExclude?: string[];
  /** The site's progress bar, when it can be decorated. */
  progressBar?: ProgressBarConfig;
  /**
   * Where the floating toolbar steps aside for the site's own features (ads, short-form players, previews):
   * a video inside any of these never shows it. Shortcuts and the popup still work there.
   */
  toolbarHideIn?: string[];
  /** Videos inside these are never the one the player tools work on (hover previews on thumbnails). */
  ignoreVideosIn?: string[];
}
