/**
 * Twitch (www.twitch.tv). Palette tokens: `--color-*`, scoped to
 * .tw-root--theme-dark / .tw-root--theme-light (2026-11).
 */
import { hasBackdrop, hide, rule, type CssContext } from '../css/common.ts';
import type { SiteAdapter } from './types.ts';

const ROOTS = [':root', '.tw-root--theme-dark', '.tw-root--theme-light'];

function themeCss({ theme, palette }: CssContext): string {
  const glass = hasBackdrop(theme);
  const light = palette.mode === 'light';
  const v: Record<string, string> = {
    'background-body': 'var(--rs-page)',
    // Solid: cards that float over the chat (hype train, pinned messages) use it too. The bars get their
    // frosted glass from the rules below.
    'background-base': 'var(--rs-bg)',
    'background-alt': 'var(--rs-surface)',
    // Drop-down menus and pop-overs: solid, or the page shows through them over a backdrop.
    'background-float': 'var(--rs-surface)',
    'background-alt-2': 'var(--rs-surface-2)',
    'text-base': 'var(--rs-text)',
    'text-alt': 'var(--rs-muted)',
    'text-alt-2': 'var(--rs-muted)',
    'text-link': 'var(--rs-link)',
    'text-link-hover': 'var(--rs-link)',
    accent: 'var(--rs-accent)',
    'background-accent': 'var(--rs-accent)',
    'background-brand': 'var(--rs-accent)',
    // Callouts ("you can turn off animated emotes") put the page's text on it: a tint, not the accent itself.
    'background-accent-alt': 'color-mix(in oklab,var(--rs-accent) 35%,var(--rs-surface))',
    'background-button-primary-default': 'var(--rs-accent)',
    'background-button-primary-hover': 'color-mix(in oklab,var(--rs-accent) 85%,var(--rs-text))',
    'text-button-primary': 'var(--rs-accent-text)',
    // Text buttons ("Show more") read like links; Twitch's light-look purple would be dark on a dark theme.
    'text-button-text': 'var(--rs-link)',
    'text-button-text-hover': 'var(--rs-text)',
    // The live viewer count, its icon and error text: Twitch's pale red for its dark look would fade on a light
    // theme (and its deep red for the light look on a dark one).
    'text-live': light ? '#c40300' : '#ff8280',
    'text-accessible-red': light ? '#c40300' : '#ff8280',
    'text-error': light ? '#c40300' : '#ff8280',
    'border-base': 'var(--rs-border)',
  };
  let css = rule(
    ROOTS,
    Object.entries(v)
      .map(([k, val]) => `--color-${k}:${val}!important`)
      .join(';'),
  );
  // A channel page is painted in the streamer's own colour underneath; Twitch covers it with the page
  // background, which a theme makes see-through — the colour (often bright yellow or pink) showed behind the text.
  css += rule('.channel-root', 'background-color:transparent!important');
  if (glass) {
    css += rule(['#root', '.twilight-main', '.root-scrollable', 'main'], 'background:transparent!important');
    css += rule(
      ['nav[data-a-target="top-nav-container"]', '.top-nav__menu'],
      'background:var(--rs-glass-bg)!important;backdrop-filter:blur(20px) saturate(1.4)',
    );
    css += rule(
      ['.side-nav', '[data-a-target="side-nav-bar"]', '.side-bar-contents'],
      'background:var(--rs-glass-bg)!important;backdrop-filter:blur(20px)',
    );
    // The inner layers sit inside the outer ones: frosted twice (79 % over 79 %), the bars came out ~96 % solid.
    css += rule(
      ['nav[data-a-target="top-nav-container"] .top-nav__menu', '.side-nav .side-bar-contents'],
      'background:transparent!important;backdrop-filter:none!important',
    );
    // Behind a live channel's player Twitch keeps a black layer scaled ×2 (inline style), which reaches far below
    // the player; the page background used to cover it. See-through, it was a black slab behind the channel name,
    // title and "About" (unreadable on light themes).
    css += rule(
      '.channel-root__player div[style*="scale(2)"][style*="background-color"]',
      'background-color:transparent!important',
    );
  }
  css += rule(
    ['.tw-image', '.preview-card-image-link img', 'article img.tw-image', '[class*="ScCoreLink"] .tw-aspect img'],
    'border-radius:var(--rs-radius)!important',
  );
  // Components that hard-code a colour per look (`.tw-root--theme-light .chat-room{background:#fff}`), not tokens:
  // in Twitch's light look they stayed white under the theme's light text.
  css += rule(['.chat-room', '.channel-root__right-column'], 'background-color:var(--rs-bg)!important');
  if (!glass) css += rule('.side-nav', 'background-color:var(--rs-bg)!important');
  css += rule(
    ['.side-nav-card__link:hover', '.side-nav-card__link:focus-visible', '.recent-raids-item:hover'],
    'background:var(--rs-surface-2)!important',
  );
  css += rule(
    [
      '.goal_widget',
      '.gifting-option__overlay',
      '.multi-month__selected',
      '.offline-embeds--schedule',
      '.whispers-list-item__archive',
      '.creator-chat-base-list-item .creator-chat-activity-detail--selected',
    ],
    'background-color:var(--rs-surface)!important',
  );
  css += rule(
    [
      '.offline-embeds--schedule-segment',
      '.first-paid-gift-offer-color-promo__container',
      '.whispers-list-item--selected',
      '.whispers-list-item:hover',
      '.recent-raids-item__hover-content',
    ],
    'background-color:var(--rs-surface-2)!important',
  );
  css += rule(
    ['.modal__content', '.container--default', '.mention-fragment--sender', '.recent-raids-item:hover *'],
    'color:var(--rs-text)!important',
  );
  // "Highlight my message" (channel points): a hard-coded purple behind white text.
  css += rule(
    '.chat-line__message-body--highlighted',
    'background-color:var(--rs-accent)!important;color:var(--rs-accent-text)!important',
  );
  // Chatters' name colours: Twitch adjusts each for its own look (brighter in dark, darker in light). On a theme of
  // the other mode they turn unreadable (spring green on a light theme), so shift them back: darker on a light
  // theme over Twitch's dark look; lightness flipped with the hue kept on a dark theme over its light look.
  css += rule(
    [
      `.tw-root--theme-${light ? 'dark' : 'light'} .chat-author__display-name`,
      `.tw-root--theme-${light ? 'dark' : 'light'} .chat-author__intl-login`,
    ],
    `filter:${light ? 'brightness(.55)' : 'invert(1) hue-rotate(180deg)'}`,
  );
  // A mention of you: Twitch shows it inverted (dark chip in its light look).
  css += rule('.mention-fragment--recipient', 'background-color:var(--rs-text)!important;color:var(--rs-bg)!important');
  // Twitch's light look hard-codes these (not tokens): near-black nav text, white carousel panels.
  css += rule('.navigation-link', 'color:var(--rs-text)!important');
  css += rule(['.navigation-link.active', '.navigation-link:hover'], 'color:var(--rs-accent-ink)!important');
  css += rule(
    ['.carousel-metadata', '.carousel-player-nav-arrow__container'],
    'background:var(--rs-surface)!important;color:var(--rs-text)!important',
  );
  css += rule(
    '.carousel-metadata--fadeout',
    'background:linear-gradient(transparent,color-mix(in oklab,var(--rs-surface) 90%,transparent) 75%,var(--rs-surface) 80%)!important',
  );
  // The signed-out "join the community" bar at the bottom: brand-coloured, so its text follows the accent.
  css += rule('#twilight-sticky-footer-root article', 'background:var(--rs-accent)!important');
  css += rule(
    ['#twilight-sticky-footer-root article', '#twilight-sticky-footer-root article :is(p, strong, span):not(button *)'],
    'color:var(--rs-accent-text)!important',
  );
  // A category's header keeps Twitch's dark gradient over the box art (hard-coded): its text stays light, whatever
  // the theme (dark brown on near-black with a light theme).
  css += rule(
    '.directory-header-new__banner-cover',
    // The title inherits its colour (already computed above the banner), so the colour is set here too.
    'color:#efeff1!important;--color-text-base:#efeff1!important;--color-text-alt:#dedee3!important;--color-text-alt-2:#adadb8!important',
  );
  // Category tiles sit on the accent: their text follows the accent's own text colour.
  css += rule(['.vertical-selector', '.vertical-selector *'], 'color:var(--rs-accent-text)!important');
  css += rule(
    ['[data-a-target="player-seekbar"] [data-test-selector="seekbar-segment__segment"]', '.seekbar-bar > div'],
    'background:var(--rs-accent)!important',
  );
  return css;
}

function layoutCss(l: Record<string, boolean | string>): string {
  const hidden: string[] = [];
  if (l.hideRecommended) {
    hidden.push(
      '.side-nav-section[aria-label*="ecommended"]',
      '.side-nav-section:has([data-test-selector="recommended-channel"])',
      '[data-a-target="side-nav-header-recommended"]',
    );
  }
  if (l.hideCarousel) hidden.push('.front-page-carousel', '[data-a-target="front-page-carousel"]');
  if (l.hideLeaderboard) {
    hidden.push(
      '.channel-leaderboard',
      '[data-test-selector="channel-leaderboard-container"]',
      // 2026: a marquee or rotating "top gifters" strip, inside one button at the top of the chat.
      'button:has([class*="bitsLeaderboard"])',
      'button:has([class*="channelLeaderboard"])',
    );
  }
  return hide(hidden);
}

export const twitch: SiteAdapter = {
  id: 'twitch',
  backdrop: true,
  engine: {
    accept: /^--color-/,
    exclude:
      /overlay|inverted|static|prime|bits|turbo|snackbar|success|error|warn|info|alert|destructive|live|status|hinted-grey|opac-|brand-accent|deprecated|tooltip|ftue|apple|google|facebook|twitter|button-primary|text-button-text/,
    semantic: /^--color-(background|text|border|fill|twitch-purple|accent)/,
    rootSelectors: ROOTS,
    brand: [{ color: '#9147ff', tolerance: 26 }],
    anchors: {
      bg: '--color-background-body',
      text: '--color-text-base',
      surface: '--color-background-alt',
      muted: '--color-text-alt-2',
    },
  },
  themeCss,
  layoutCss,
  // The front page's featured stream is a preview with its own labels; the toolbar shows on the stream page.
  toolbarHideIn: ['.front-page-carousel', '[data-a-target="front-page-carousel"]'],
  fontExclude: ['.chat-line__message .text-fragment', '[data-a-target="chat-message-text"]'],
};
