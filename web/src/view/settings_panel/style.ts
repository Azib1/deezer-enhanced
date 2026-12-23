import { ThemeId } from '../../common/types/settings';

type Colours = { base: string; ink: string; soft: string; accent: string; on: string };

// Same colours as the themes themselves (injections/themes).
const COLOURS: Record<ThemeId, Colours> = {
  deezer: { base: '#121216', ink: '#f7f5fa', soft: '#b9b4c4', accent: '#b45cff', on: '#14041f' },
  'nuit-urbaine': { base: '#0b0c14', ink: '#f3f1ff', soft: '#b9b3f5', accent: '#f5a65b', on: '#1d1004' },
  'foret-de-minuit': { base: '#06100d', ink: '#e9f1ea', soft: '#a9c4b7', accent: '#dceb7e', on: '#141b08' },
  'studio-1974': { base: '#160d08', ink: '#fbefe0', soft: '#d3b79b', accent: '#f0a245', on: '#1d1004' },
  'aurore-boreale': { base: '#070c1a', ink: '#eef6fb', soft: '#adc0d6', accent: '#5ee6c0', on: '#04190f' },
  'vice-city': { base: '#06040f', ink: '#f9effc', soft: '#c9b2d8', accent: '#ff4fa3', on: '#1b0413' },
  'vice-city-complet': { base: '#06040f', ink: '#f9effc', soft: '#c9b2d8', accent: '#ff4fa3', on: '#1b0413' },
  'verre-neutre': { base: '#15191f', ink: '#f3f5f8', soft: '#b4bcc8', accent: '#f3f5f8', on: '#10141a' },
  // Follows the cover, like the theme.
  'verre-teinte': { base: '#0e0d13', ink: '#f3f5f8', soft: '#c8ccd6', accent: 'var(--dze-accent, #f0dcc0)', on: '#10141a' },
  'foret-de-minuit-complet': { base: '#06100d', ink: '#e9f1ea', soft: '#a9c4b7', accent: '#dceb7e', on: '#141b08' },
};

export const colourVariables = (theme: ThemeId) =>
  Object.entries(COLOURS[theme] ?? COLOURS.deezer)
    .map(([name, value]) => `--${name}:${value}`)
    .join(';');

export const css = `
:host { all: initial; }
* { box-sizing: border-box; margin: 0; }
.scrim {
  position: fixed; inset: 0; z-index: 2147483000;
  display: grid; place-items: center; padding: 24px;
  background: rgba(0, 0, 0, 0.4);
  color: var(--ink);
  font: 15px/1.4 'Segoe UI Variable Text', 'Segoe UI', system-ui, sans-serif;
}
button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; flex: none; }
.panel {
  position: relative;
  width: min(920px, 100%); height: min(640px, 100%);
  display: grid; grid-template-columns: 206px 1fr;
  border-radius: 32px; overflow: hidden;
  background: color-mix(in srgb, var(--base) 82%, transparent);
  backdrop-filter: blur(30px) saturate(150%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.34), inset 0 0 0 1px rgba(255, 255, 255, 0.08), 0 18px 60px rgba(0, 0, 0, 0.5);
}
.tabs { padding: 22px 14px; display: flex; flex-direction: column; gap: 4px; background: rgba(255, 255, 255, 0.035); }
.tabs h2 { margin: 0 12px 14px; font-size: 24px; font-weight: 650; letter-spacing: -0.02em; }
.tabs button { display: flex; gap: 12px; align-items: center; padding: 11px 12px; border-radius: 14px; color: var(--soft); font-weight: 550; text-align: left; }
.tabs button:hover { color: var(--ink); }
.tabs button[aria-selected='true'] { background: rgba(255, 255, 255, 0.12); color: var(--ink); }
.pane { overflow-y: auto; padding: 24px 28px 28px; scrollbar-width: thin; scrollbar-color: rgba(255, 255, 255, 0.25) transparent; }
.pane h3 { font-size: 17px; font-weight: 620; margin: 4px 0; padding-right: 44px; }
.sub { color: var(--soft); font-size: 14px; margin-bottom: 14px; max-width: 62ch; }
.close { position: absolute; right: 16px; top: 16px; z-index: 2; width: 40px; height: 40px; display: grid; place-items: center; border-radius: 50%; }
.close:hover { background: rgba(255, 255, 255, 0.12); }
.gallery { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
.gallery.small { grid-template-columns: repeat(3, 1fr); }
.gallery + h3 { margin-top: 26px; }
.gallery button { text-align: left; font-weight: 570; border-radius: 18px; padding: 6px 6px 10px; }
.gallery button:hover { background: rgba(255, 255, 255, 0.07); }
.gallery button[aria-checked='true'] { background: rgba(255, 255, 255, 0.12); box-shadow: 0 0 0 2px var(--accent); }
.picture { display: block; aspect-ratio: 16 / 9; border-radius: 13px; background: #1b1b21 center / cover; }
.picture { position: relative; overflow: hidden; }
.picture i { position: absolute; border-radius: 9px; background: rgba(255, 255, 255, 0.17); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.4); }
.picture .cover { height: 46%; aspect-ratio: 1; background: linear-gradient(#f3b562 55%, #d8573f 55%); }
.picture .player { left: 20%; right: 20%; bottom: 7%; height: 13%; }
.picture .column { left: 4%; top: 7%; bottom: 7%; width: 17%; }
.picture .column ~ .cover { left: 46%; top: 20%; }
.picture .column ~ .player { left: 32%; right: 12%; }
.picture .center { left: 24%; right: 24%; top: 7%; height: 11%; }
.picture .center ~ .cover { left: 37%; top: 25%; }
.picture .left { left: 4%; width: 46%; top: 7%; height: 11%; }
.picture .left ~ .cover { left: 37%; top: 25%; }
.picture .rail { left: 4%; width: 7%; top: 26%; bottom: 26%; }
.picture .rail ~ .cover { left: 37%; top: 22%; }
.layouts .picture .cover { background: rgba(255, 255, 255, 0.28); }
.picture.auto { display: grid; place-items: center; color: var(--soft); }
.picture.neutre { background: radial-gradient(circle at 85% 30%, #46586a, transparent 55%), radial-gradient(circle at 10% 0, #33475c, transparent 55%), #14181d; }
.picture.pochette { background: radial-gradient(circle at 85% 35%, #a8432f, transparent 55%), radial-gradient(circle at 10% 0, #4a2a63, transparent 60%), #0e0d13; }
.gallery button:disabled { opacity: 0.45; cursor: not-allowed; }
.gallery + .reset { margin-top: 14px; }
.name { display: flex; align-items: center; padding: 8px 8px 0; }
.tick { margin-left: auto; width: 20px; height: 20px; border-radius: 50%; background: var(--accent); color: var(--on); display: none; place-items: center; }
.tick svg { width: 13px; height: 13px; stroke-width: 3; }
[aria-checked='true'] .tick { display: grid; }
.option { display: flex; align-items: center; gap: 20px; padding: 13px 0; border-bottom: 1px solid rgba(255, 255, 255, 0.08); }
.option:last-of-type { border: 0; }
.option > div:first-child { flex: 1; }
.option strong { display: block; font-weight: 560; }
.option small { display: block; color: var(--soft); font-size: 14px; }
.option.off { opacity: 0.5; }
.switch { width: 46px; height: 28px; padding: 0; border-radius: 14px; background: rgba(255, 255, 255, 0.2); position: relative; flex: none; transition: background 0.18s; }
.switch::after { content: ''; position: absolute; left: 3px; top: 3px; width: 22px; height: 22px; border-radius: 50%; background: #fff; transition: transform 0.18s; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4); }
.switch[aria-checked='true'] { background: var(--accent); }
.switch[aria-checked='true']::after { transform: translateX(18px); background: var(--on); }
.switch:disabled { cursor: not-allowed; }
.choices { display: flex; padding: 3px; border-radius: 14px; background: rgba(255, 255, 255, 0.09); }
.choices button { padding: 6px 13px; border-radius: 11px; color: var(--soft); }
.choices button[aria-checked='true'] { background: rgba(255, 255, 255, 0.18); color: var(--ink); }
.key { min-width: 190px; padding: 8px 14px; border-radius: 12px; background: rgba(255, 255, 255, 0.1); text-align: center; }
.key:hover { background: rgba(255, 255, 255, 0.16); }
.key.recording { box-shadow: 0 0 0 2px var(--accent); }
.key.none { color: var(--soft); }
.clear { width: 36px; height: 36px; margin-left: -12px; display: grid; place-items: center; flex: none; border-radius: 50%; }
.clear:hover { background: rgba(255, 255, 255, 0.12); }
.clear:disabled { visibility: hidden; }
.option small.failed { color: #ffb3b3; }
.failed:empty { display: none; }
.reset { margin-top: 22px; padding: 10px 16px; border-radius: 20px; background: rgba(255, 255, 255, 0.12); font-weight: 550; }
.reset:hover { background: rgba(255, 255, 255, 0.2); }
.about { margin-top: 22px; color: var(--soft); font-size: 14px; }
.error { margin-bottom: 14px; padding: 10px 14px; border-radius: 12px; background: rgba(255, 90, 90, 0.2); }
.error:empty { display: none; }
@media (max-width: 820px) {
  .panel { grid-template-columns: 62px 1fr; }
  .tabs { padding: 14px 8px; }
  .tabs h2, .tabs span { display: none; }
}
@media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
`;
