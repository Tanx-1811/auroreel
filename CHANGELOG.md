# Changelog

## 1.2.0 — 2026-11-26

- Backdrop effects: snow, a starry sky, cherry blossoms, fireflies, bubbles or autumn leaves drifting behind the page
  on YouTube and Twitch with themes that have a backdrop (Decorations, and the popup's Layout tab), with amount and
  speed. One small canvas at ~30 frames a second; nothing drawn in full screen or in hidden tabs, a still frame when
  the system asks for less motion.
- Mirror and zoom: flip the picture left to right (dance and workout videos) and zoom in 110 / 125 / 133 % (133 % fills
  a 21:9 screen with a 16:9 video), cropped to the player so nothing spills over the page. In the Picture panel, the
  popup's quick actions and as shortcuts (Alt+M, Alt+Z); this tab only, gone with the next page load.
- Popup and side panel: "Pop out" (picture in picture) among the quick actions; with no video playing, a note says
  where the quick actions went instead of an empty space. The popup now knows which site the current tab is on, so
  "Player tools on every site" is offered there (new `activeTab` permission, no warning).
- Fixed: cinema mode could leave the whole page dark after leaving a video (YouTube home, a busy page that keeps
  loading); it now leaves by itself. Ambient light could paint the page black (the colour of the player box, not the
  page) and keep it after the video was gone. YouTube's side menu was nearly solid black under glass themes (two
  see-through layers stacked).
- Fixed: scrolling down to the comments dropped the video (its A–B loop, filters, cinema mode and "pause at the end of
  this video"); the A–B loop carried over to the next video and ads; hover previews on YouTube thumbnails took over the
  tools (and auto cinema dimmed the page on every hover); the toolbar was empty when the tools were turned on after the
  page loaded; switched-off tools came back when the popup asked for the video's state, and the volume boost stayed
  on; the filters panel stayed floating after leaving the video; volume boost could silence a video whose source came
  later, or report "unsupported" while its slider moved; the mouse wheel over the filters panel changed the volume;
  YouTube's default quality stayed locked after going back to Auto.
- Fixed on Twitch: a black slab behind a live channel's name, title and "About" under glass themes (a layer Twitch
  keeps behind the player, scaled ×2, used to be covered by the page background); a category's title in its dark
  header was dark on dark with light themes; the top bar and side bar were frosted twice (nearly solid); "Hide the
  chat leaderboard" works again with the 2026 top-gifters strip.
- Fixed on YouTube: "Hide Shorts" also hides the Shorts menu entry in every language (it matched English only), and
  "Hide Explore" hides Explore instead of "More from YouTube". The theme font now also reaches search boxes and text
  fields. The live chat frame keeps its own colour cache instead of overwriting the page's.
- Fixed: Chrome Sync no longer replaces a theme that has a picture with an older copy without it, keeps settings a
  computer on an older version doesn't know (side panel, update notices…), keeps the order of themes, and keeps
  syncing after an error. Deleting a theme (here or on another computer) also resets the day/night pair, per-site
  themes and favourites that pointed at it. Saving a theme that doesn't fit reports it instead of seeming to work
  (and themes with pictures no longer fill Chrome's 10 MB limit: new `unlimitedStorage` permission, no warning).
  "Theme maker" in the menu starts a new theme after one was saved; a theme file imported on the Backup page no longer
  replaces a theme with the same id.

## 1.1.0 — 2026-11-17

- 17 languages: English, Vietnamese, Spanish, Brazilian Portuguese, French, German, Italian, Polish, Turkish, Russian,
  Hindi, Thai, Indonesian, Japanese, Korean, Simplified and Traditional Chinese — the popup, side panel, studio, the
  toolbar on videos, built-in theme names, the extension's name in Chrome and the Store descriptions. "Automatic"
  follows Chrome's language (pt-PT → Portuguese, zh-HK → Traditional Chinese…); About → Language picks one. Dates
  follow the language; Polish and Turkish letters are in the bundled font, other scripts use the system's UI font.
  The content script carries only the strings it shows, so video pages don't load the whole studio in 17 languages.
- Side panel: the popup's controls in Chrome's side panel, kept open beside the video; they follow the tab you switch
  to and keep the video's state (speed, cinema, loop, timer) current. Open it from the popup's header, or have the
  toolbar icon (and its shortcut) open it instead of the popup (About → Side panel).
- New versions: a mark on the toolbar icon and a note in the popup, side panel and studio when Chrome has a new version
  ready, with "Update now"; "Check for updates" on the About page (copies loaded from source look up the newest
  version tag on GitHub, only when asked); after an update, "What's new" with the release highlights and the full
  changelog. The notices can be turned off.
- Theme audit (all 24 themes on YouTube, Twitch and the streaming sites, both looks of each site): links in YouTube
  descriptions and comments keep the theme's link colour; secondary text and links reach 4.5:1 on cards, chips and
  hover tones, not only on the page; accent-coloured labels (Twitch's active tab) stay readable on light themes;
  Twitch's chat, right column and side bar no longer stay white in its light look, floating chat cards (hype train)
  and drop-down menus are solid, the streamer's own channel colour no longer shows behind the channel info, chatters'
  name colours and the live viewer count stay readable when the theme's mode differs from Twitch's, and callouts,
  highlighted messages and mentions follow the theme; brand-coloured icons stay readable with a pale accent; the
  chapters bar under YouTube search results keeps the theme's colours; theme fonts leave icon fonts alone (VieON's
  icons turned into bars); chat widgets and other embedded frames no longer get a white box behind them.

## 1.0.0 — 2026-11-12

First release, as **Auroreel** (working name Reelskin).

- 24 built-in themes (15 dark, 9 light) with aurora, gradient or picture backdrops, glass bars, rounded corners and
  optional Vietnamese-ready fonts.
- Theme maker with live preview, contrast check, "from one colour", "from a picture" (palette extraction, picture
  backdrop) and "Surprise me"; theme export/import.
- Recolouring engine that maps a site's own colour tokens onto the theme (YouTube, Twitch; basic sites when they
  expose light/dark tokens), cached per site and mode.
- YouTube: accent logo and glowing progress bar, videos per row, blurred/B&W thumbnails, fade watched, hide Shorts,
  home feed, related, comments, end cards, chips, merch, Explore. Twitch: hide recommended channels, carousel,
  leaderboard.
- Player tools on every video: floating toolbar, speed (start speed, remember per site), picture filters with 8
  presets, ambient light, cinema mode, loop, frame capture, picture in picture; remappable shortcuts; browser
  commands (Alt+Shift+C/T/N).
- Streaming sites recoloured in depth (Netflix, Prime Video, Disney+, YouTube Music, FPT Play, VieON): literal
  colours and component design tokens follow the theme in the site's dark style; light themes show as their dark
  counterpart. YouTube live chat follows the theme.
- Auto switch (by time or with the system), per-site themes and switches, player tools on every site (optional
  permission), optional Chrome Sync of settings and themes, backup/restore, Vietnamese and English.
- Player extras: A–B loop, sleep timer (minutes or end of video, holds the next autoplay), volume boost up to 300%,
  wheel volume, "theme from this video", subtitle styling, YouTube default quality (480p–4K).
- Studio overview page, theme search and favourites, studio look (auto/dark/light), redesigned popup with quick
  actions, sleep timer and the current theme at a glance.
- Decorations: the YouTube progress-bar knob as one of 16 original drawings (heart, star, flame, rocket, cat, duck,
  ghost, fish, popcorn, film reel, music, moon, planet, cherry blossom, lotus, paw), a dot, any emoji or your own
  picture, with size, motion (bounce, spin, pulse, wiggle — only while playing, never with reduced motion), played
  colour (accent, icon colour, rainbow, custom) and bar thickness; an always-on thin progress bar while YouTube hides
  its controls; scrollbar styles (theme colour, thin, hidden); choose the toolbar's buttons (new A–B loop button) and
  its size.
- Flat look throughout: solid accent buttons, no gradients or glows in the popup and studio, no coloured edge strips,
  no tinted tiles behind icons, a flat logo.
- The floating toolbar follows the video when the site moves its player (YouTube lays it out after load) and only
  shows when enough of the video is on screen.
- UI/UX pass on the studio and popup: settings that only matter while their feature is on (ambient light, picture
  filters, subtitles, the toolbar's options, day/night themes) stay visible but are dimmed and locked while it's off;
  page shortcuts grouped (speed, viewing, loop and capture, theme) and Chrome's own commands named in the studio's
  language; auto switch explains each mode; sync is one row like the other backup actions; the editor's quick start,
  the overview's grids and the toolbar-button chips are clearer; toolbar settings live on the Player page only;
  readable status colours in the light look; same width for every drop-down.
- The welcome page now opens on install (it pointed at a page that doesn't exist).
- Site fixes found with the new `scripts/contrast-scan.mjs`: YouTube's playing row in playlists/mixes, key-moments
  and chapter boxes (colours YouTube picks from each video) and the channel handle now follow the theme; Twitch's
  light look (nav links, featured-stream panel and its fade, carousel arrows, category tiles, primary buttons) is
  themed; white text on a recoloured brand button (Netflix "Join now") takes the accent's own text colour.
- The floating toolbar steps aside for the site's own features: never during YouTube ads, on Shorts or on Twitch's
  front-page preview, and never on a player narrower than itself (YouTube's miniplayer) — shortcuts and the popup
  still work there.
- YouTube home with a backdrop theme: the filter chips (All, Music…) slid 56px down behind the first row of videos —
  the frosted glass sat on an ancestor of YouTube's fixed chip bar. Only the chip bar is frosted now; YouTube's own
  frosted layer follows the theme. `contrast-scan` also flags fixed bars trapped this way.
- Final review fixes: a picture knob chosen on one synced computer no longer resets the knob on the others, and a
  device on an older version can't wipe the knob settings; white text only takes the accent's text colour on a
  background really recoloured to the accent; an empty toolbar never shows (the last button can't be unticked);
  the toolbar and mini bar measure the page less often; the Decorations preview uses the theme YouTube actually
  shows; the emoji box follows changes made elsewhere; Twitch's sign-up bar and text buttons follow the theme.
- Store kit: `npm run store` packages the extension, checks it against the Chrome Web Store's limits (picture sizes,
  screenshot count, text lengths, at most five sites and four "YouTube" per description) and gathers the package,
  pictures and every dashboard field to paste into `release/auroreel-<version>-store/`. Listing copy follows Google's
  trademark guidance (YouTube™ plus the attribution line); the third screenshot now shows the lively progress bar;
  test instructions for the reviewers.
