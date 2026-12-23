// Page of the complete themes: Deezer's own elements, moved and restyled. Only
// stable ids and test ids of Deezer, no generated class.
//
// Deezer's sidebar stays in the page, out of sight: the menu (menu.ts) presses
// its links, so navigation never reloads the page nor stops the music.

export const MENU_ID = 'dze-menu';
export const HERO_ID = 'dze-hero';

export const GLASS = `
  background: var(--dze-glass);
  backdrop-filter: var(--dze-lens, blur(22px) saturate(165%));
  box-shadow: inset 0 1px 0 var(--dze-edge), inset 0 0 0 1px var(--dze-low), inset 0 -10px 22px -16px var(--dze-edge), 0 18px 44px rgba(0, 0, 0, 0.34);`;

// The menu only replaces the sidebar once it is there: without it, or if
// Deezer changes its page, the sidebar stays.
const READY = 'html[data-enhanced-menu]';
const BAR = `#page_player > div:has([data-testid='progress_bar'])`;
const ROW = `${BAR} > div:has([data-testid='progress_bar'])`;
const CENTER = `${ROW} > div:has([data-testid='progress_bar'])`;
const LEFT = `${ROW} > div:has([data-testid='item_cover'])`;
const TIME = `${CENTER} > div:has([data-testid='progress_bar'])`;
const COVER = `[data-testid$='_thumbnail']:not([data-testid^='artist']) > div:first-child > div`;

export const completeLayout = `
/* Place of the page and of the player, for each menu. */
${READY} {
  --dze-left: 4px;
  --dze-top: 96px;
  --dze-player-x: 50%;
  --dze-player-width: min(1080px, calc(100% - 48px));
}
${READY}[data-enhanced-menu='column'] {
  --dze-left: 228px;
  --dze-top: 32px;
  --dze-player-x: calc(50% + 114px);
  --dze-player-width: min(1080px, calc(100% - 288px));
}
${READY}[data-enhanced-menu='rail'] {
  --dze-left: 100px;
  --dze-top: 80px;
}
${READY}[data-enhanced-menu='rail'][data-enhanced-hero='open'] {
  --dze-top: 48px;
}
${READY}[data-enhanced-search] {
  --dze-search: 72px;
}
/* Deezer already leaves room above its results. */
${READY}[data-enhanced-search='page'] {
  --dze-search: 20px;
}
@media (max-width: 820px) {
  ${READY}[data-enhanced-menu='column'] {
    --dze-left: 72px;
    --dze-player-x: 50%;
    --dze-player-width: calc(100% - 32px);
  }
}
html[data-enhanced-solid] {
  --dze-glass: color-mix(in srgb, var(--dze-base) 88%, transparent);
  --dze-bar-glass: color-mix(in srgb, var(--dze-base) 92%, transparent);
}

/* Accents of Deezer that the palette leaves orange: hearts, tabs, mute. */
:root, [data-theme], .chakra-ui-dark {
  --tempo-colors-icon-accent-primary-default: var(--dze-accent) !important;
  --tempo-colors-icon-accent-primary-hovered: var(--dze-ink) !important;
  --tempo-colors-icon-accent-primary-pressed: var(--dze-accent) !important;
  --tempo-colors-border-accent-primary-default: var(--dze-accent) !important;
  --tempo-colors-border-accent-primary-hovered: var(--dze-ink) !important;
  --tempo-colors-border-accent-primary-pressed: var(--dze-accent) !important;
}

/* Page. */
${READY} #page_topbar + div > div {
  display: none !important;
}
${READY} #page_content {
  margin-left: var(--dze-left) !important;
  margin-top: calc(var(--dze-top) - 80px + var(--dze-hero-height, 0px) + var(--dze-search, 0px)) !important;
  width: calc(100% - var(--dze-left)) !important;
  padding-bottom: 60px;
}
${READY} #page_content > div {
  width: 100% !important;
}
#page_content h1,
#page_content [data-testid='masthead'] h2,
#page_content [data-testid='section_title'] {
  font-family: var(--dze-title) !important;
  font-stretch: 100%;
  font-weight: var(--dze-weight) !important;
  letter-spacing: var(--dze-track) !important;
}
#page_content [data-testid='section_title'] {
  font-size: 23px !important;
}
${COVER},
${COVER} img {
  border-radius: 18px !important;
}

/* What is left of the top bar: history, notifications, profile. */
${READY} #page_topbar {
  left: auto !important;
  right: 32px !important;
  width: auto !important;
  min-width: 0 !important;
  height: 56px !important;
  top: 20px !important;
  padding: 0 !important;
  gap: 6px;
  background: none !important;
  backdrop-filter: none !important;
  border: 0 !important;
}
${READY} #page_topbar > * {
  margin: 0 !important;
}
${READY} #dze-settings {
  display: none !important;
}
${READY}[data-enhanced-menu='column'] #page_topbar {
  left: 34px !important;
  right: auto !important;
  top: auto !important;
  bottom: 86px !important;
  width: 180px !important;
  height: 40px !important;
  justify-content: space-between !important;
  z-index: 211 !important;
}
@media (max-width: 820px) {
  ${READY}[data-enhanced-menu='column'] #page_topbar { display: none !important; }
}
/* The search field comes with the button of the menu. */
${READY} #page_topbar > div:has([data-testid='search_container']) {
  display: none !important;
}
${READY}[data-enhanced-search] #page_topbar > div:has([data-testid='search_container']) {
  display: block !important;
  position: fixed !important;
  left: calc(var(--dze-left) + 40px) !important;
  top: 92px !important;
  width: min(620px, calc(100% - var(--dze-left) - 80px)) !important;
  max-width: none !important;
}
${READY}[data-enhanced-search]:is([data-enhanced-menu='column'], [data-enhanced-menu='rail']) #page_topbar > div:has([data-testid='search_container']) {
  top: 24px !important;
}
#page_topbar [data-testid='search_container'] {
  border-radius: 24px !important;
}

/* Player: a floating pill, everything on one line. */
${BAR} {
  left: var(--dze-player-x, 50%) !important;
  right: auto !important;
  bottom: 22px !important;
  width: var(--dze-player-width, calc(100% - 48px)) !important;
  min-width: 0 !important;
  container: dze-player / inline-size;
  height: 78px !important;
  transform: translateX(-50%);
  border: 0 !important;
  border-radius: 39px !important;
  background: var(--dze-bar-glass, color-mix(in srgb, var(--dze-base) 66%, transparent)) !important;
  backdrop-filter: var(--dze-lens, blur(22px) saturate(165%));
  box-shadow: var(--dze-bar, inset 0 1px 0 var(--dze-edge), inset 0 0 0 1px var(--dze-low), inset 0 -10px 22px -16px var(--dze-edge), 0 18px 44px rgba(0, 0, 0, 0.34)) !important;
}
${BAR}::before,
${BAR}::after {
  display: none !important;
}
${ROW} {
  width: 100% !important;
  height: 78px !important;
  margin: 0 !important;
  padding: 0 20px 0 12px !important;
  gap: 14px !important;
}
${ROW} > div {
  width: auto !important;
  min-width: 0 !important;
  max-width: none !important;
  margin: 0 !important;
  padding: 0 !important;
  flex: none !important;
}
${LEFT} {
  height: 54px !important;
  align-items: center !important;
}
#page_player [data-testid='item_cover'],
#page_player [data-testid='item_cover'] > div,
#page_player [data-testid='item_cover'] img {
  width: 54px !important;
  height: 54px !important;
  border: 0 !important;
  border-radius: var(--dze-art) !important;
}
#page_player [data-testid='item_cover'] {
  cursor: pointer;
}
${LEFT} > [data-testid='item_cover'] + div {
  width: 170px !important;
  margin-left: 4px !important;
}
${LEFT} > div:last-child {
  margin-left: 4px !important;
}
${CENTER} {
  flex: 1 1 0 !important;
  display: flex !important;
  flex-direction: row !important;
  align-items: center !important;
  gap: 16px !important;
}
${CENTER} > div:has([data-testid^='play_button']) {
  flex: none !important;
  width: auto !important;
  margin: 0 !important;
}
${CENTER} > div:has([data-testid^='play_button']) > div {
  align-items: center !important;
}
${TIME} {
  flex: 1 !important;
  width: auto !important;
  min-width: 0 !important;
  margin: 0 !important;
}
/* Deezer hides it in a small window: here it depends on the room left. */
${TIME} > .slider {
  display: block !important;
}
@container dze-player (max-width: 860px) {
  ${LEFT} > [data-testid='item_cover'] + div { width: 120px !important; }
}
@container dze-player (max-width: 760px) {
  ${TIME} { display: none !important; }
  ${CENTER} { justify-content: center !important; }
}
@container dze-player (max-width: 620px) {
  ${LEFT} > [data-testid='item_cover'] + div { width: 70px !important; }
  #page_player :is([data-testid^='shuffle_'], [data-testid^='repeat_'], [data-testid='add_to_playlist_button']) { display: none !important; }
}
#page_player [data-testid^='play_button'] {
  width: 42px !important;
  height: 42px !important;
  border-radius: 50% !important;
  background: var(--dze-accent) !important;
  color: var(--dze-on) !important;
}
#page_player [data-testid^='play_button'] svg {
  color: var(--dze-on) !important;
  fill: currentColor;
}
/* In the Flow screen instead: they would not fit. */
#page_player [data-testid='listening_context_label'],
#page_player [data-testid='tune_flow_button'] {
  display: none !important;
}
.slider-track-default {
  background-color: rgba(255, 255, 255, 0.2) !important;
  border-radius: 4px;
}
.slider-track-active {
  background: var(--dze-accent) !important;
  border-radius: 4px;
}
#page_player .slider-track,
#page_player .slider:hover .slider-track {
  height: 4px !important;
}
#page_player .slider-track-active {
  overflow: visible !important;
}
#page_player .slider-track-active::after {
  content: '';
  position: absolute; right: -7px; top: -5px;
  width: 14px; height: 14px; border-radius: 50%;
  background: var(--dze-ink); box-shadow: 0 1px 6px rgba(0, 0, 0, 0.4);
}
@media (max-width: 1000px) {
  ${TIME} { display: none !important; }
  ${CENTER} > div { justify-content: center !important; }
}
@media (max-width: 760px) {
  ${LEFT} > div:last-child { display: none !important; }
  ${LEFT} > [data-testid='item_cover'] + div { width: 110px !important; }
}

/* The queue is a second panel, behind the pill. */
#page_player > div:not(:has([data-testid='progress_bar'])) {
  bottom: 0 !important;
  height: auto !important;
  padding-bottom: 110px !important;
  background: color-mix(in srgb, var(--dze-base) 95%, transparent) !important;
}

/* The Flow screen shares the background: the page makes room for it. */
html[data-enhanced-flow] :is(#page_content, #page_player, #page_topbar, #${HERO_ID}),
html[data-enhanced-flow] :is(#page_content, #page_player, #page_topbar) * {
  visibility: hidden !important;
}
html[data-enhanced-flow] {
  overflow: hidden !important;
}

@media (prefers-reduced-transparency: reduce) {
  html {
    --dze-glass: var(--dze-base) !important;
    --dze-bar-glass: var(--dze-base) !important;
  }
}
`;

export const menuStyle = `
:host { all: initial; }
* { box-sizing: border-box; margin: 0; }
nav {
  position: fixed; z-index: 210; display: flex; gap: 4px; padding: 8px;
  color: var(--dze-soft);
  font: 550 15px/1.4 'Segoe UI Variable Text', 'Segoe UI', system-ui, sans-serif;
  ${GLASS}
}
button {
  display: flex; align-items: center; gap: 12px; padding: 10px 14px; white-space: nowrap;
  font: inherit; color: inherit; background: none; border: 0; border-radius: 16px; cursor: pointer;
}
button:hover { color: var(--dze-ink); }
button[aria-current='page'] { color: var(--dze-ink); background: rgba(255, 255, 255, 0.13); }
:focus-visible { outline: 2px solid var(--dze-accent); outline-offset: 2px; }
svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; flex: none; }
.settings { color: var(--dze-ink); }
.settings svg { width: 24px; height: 24px; fill: currentColor; stroke: none; }

nav[data-layout='column'] { left: 20px; top: 20px; bottom: 20px; width: 208px; flex-direction: column; padding: 14px; border-radius: 28px; overflow: hidden auto; scrollbar-width: none; }
nav[data-layout='column'] .settings { margin-top: auto; }
nav[data-layout='center'], nav[data-layout='left'] { top: 20px; border-radius: 26px; }
nav[data-layout='center'] { left: 50%; transform: translateX(-50%); }
nav[data-layout='left'] { left: 44px; }
nav:is([data-layout='center'], [data-layout='left']) .settings { padding: 8px 10px; background: rgba(255, 255, 255, 0.14); }
nav:is([data-layout='center'], [data-layout='left']) .settings span { display: none; }
nav[data-layout='rail'] { left: 20px; top: 50%; transform: translateY(-50%); flex-direction: column; border-radius: 30px; }
nav[data-layout='rail'] button { width: 76px; flex-direction: column; gap: 3px; padding: 10px 8px; font-size: 12px; white-space: normal; text-align: center; }

@media (max-width: 1100px) {
  nav:is([data-layout='center'], [data-layout='left']) button span { display: none; }
}
@media (max-width: 1240px) {
  nav[data-layout='center'] { left: 44px; transform: none; }
}
@media (max-width: 820px) {
  nav[data-layout='column'] { width: 72px; padding: 14px 8px; }
  nav[data-layout='column'] button span { display: none; }
}
@media (max-width: 700px) {
  nav:is([data-layout='center'], [data-layout='left']) { left: 12px; }
}
@media (max-height: 640px) {
  nav[data-layout='rail'] button { padding: 6px 8px; }
  nav[data-layout='rail'] button span { display: none; }
}
`;
