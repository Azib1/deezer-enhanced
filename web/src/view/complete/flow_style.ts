import { GLASS } from './layout';

export const css = `
:host { all: initial; }
* { box-sizing: border-box; margin: 0; }
button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; }
:focus-visible { outline: 2px solid var(--dze-accent); outline-offset: 4px; }
svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; flex: none; }
svg.full, .liked svg { fill: currentColor; }
.screen {
  position: fixed; inset: 0; z-index: 205;
  display: grid; place-items: center; overflow: hidden auto;
  padding: 88px 44px 20px; user-select: none;
  color: var(--dze-ink);
  font: 15px/1.4 'Segoe UI Variable Text', 'Segoe UI', system-ui, sans-serif;
}
:host-context(html[data-enhanced-menu='column']) .screen { padding: 20px 40px 20px 268px; }
:host-context(html[data-enhanced-menu='rail']) .screen { padding: 20px 140px; }
.stage { --cover: min(380px, 44vh); width: min(460px, 100%); display: flex; flex-direction: column; align-items: center; text-align: center; }
.deck { position: relative; width: var(--cover); height: var(--cover); touch-action: none; cursor: grab; border-radius: 30px; }
.deck:active { cursor: grabbing; }
.card, .behind { position: absolute; inset: 0; border-radius: 30px; }
.card { transition: transform 0.28s ease-out; }
.card.held { transition: none; }
.cover, .behind { background: rgba(255, 255, 255, 0.08) center / cover; box-shadow: 0 26px 60px rgba(0, 0, 0, 0.5); }
.cover { position: absolute; inset: 0; border-radius: inherit; }
.behind { transform: translateX(17%) scale(0.84); opacity: 0.45; }
.disc { display: none; }

[data-sleeve='framed'] .card {
  border-radius: 38px; background: var(--dze-glass); backdrop-filter: blur(14px);
  box-shadow: inset 0 1px 0 var(--dze-edge), inset 0 0 0 1px var(--dze-low);
}
[data-sleeve='framed'] .cover { inset: 12px; border-radius: 26px; }

/* The record sticks out on the right: sleeve and record are centred together. */
[data-sleeve='record'] .deck { left: calc(var(--cover) * -0.145); }
[data-sleeve='record'] :is(.deck, .card) { border-radius: 8px; }
[data-sleeve='record'] .behind { display: none; }
[data-sleeve='record'] .disc {
  display: block; position: absolute; inset: 3%; left: 35%; right: -29%; border-radius: 50%;
  background:
    radial-gradient(circle, #06040f 0 3%, var(--dze-c1) 3.5% 17%, #0b0812 17.5% 18%, transparent 18.5%),
    repeating-radial-gradient(circle, #0c0913 0 2px, #1b1524 2.5px 4px);
  box-shadow: 0 0 0 1.5px rgba(255, 79, 163, 0.75), 0 14px 40px rgba(0, 0, 0, 0.6);
  animation: spin 5s linear infinite paused;
}
[data-sleeve='record'] .disc::after {
  content: ''; position: absolute; inset: 0; border-radius: 50%;
  background: conic-gradient(transparent 8%, rgba(255, 255, 255, 0.16) 13%, transparent 19% 57%, rgba(255, 255, 255, 0.12) 63%, transparent 69%);
}
.playing .disc { animation-play-state: running; }
@keyframes spin { to { transform: rotate(1turn); } }

.hint { position: absolute; inset: 0; z-index: 2; display: grid; place-items: center; border-radius: inherit; font-size: 22px; font-weight: 650; background: rgba(0, 0, 0, 0.5); opacity: 0; pointer-events: none; }
.title {
  margin-top: 26px; max-width: 100%;
  font: var(--dze-weight) clamp(28px, 3vw, 42px) / 1.16 var(--dze-title); letter-spacing: var(--dze-track);
  text-wrap: balance; overflow-wrap: anywhere;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.title, .artist { position: relative; z-index: 1; }
.artist { margin-top: 4px; font-size: 17px; color: var(--dze-soft); }
.time { width: 100%; margin-top: 16px; display: flex; align-items: center; gap: 10px; color: var(--dze-soft); font-size: 13px; font-variant-numeric: tabular-nums; }
.bar { position: relative; flex: 1; height: 24px; cursor: not-allowed; }
.bar::before, .bar i { content: ''; position: absolute; left: 0; top: 10px; height: 4px; border-radius: 4px; }
.bar::before { right: 0; background: rgba(255, 255, 255, 0.2); }
.bar i { width: 0; background: var(--dze-accent); opacity: 0.75; }
.bar.open { cursor: pointer; }
.bar.open i { opacity: 1; }
.lock { margin-top: 2px; display: flex; align-items: center; gap: 8px; font-size: 14px; color: var(--dze-soft); }
.lock svg { width: 16px; height: 16px; }
[hidden] { display: none !important; }
.actions { margin-top: 18px; padding: 8px; display: flex; align-items: center; gap: 10px; border-radius: 36px; ${GLASS} }
.round { width: 50px; height: 50px; padding: 0; display: grid; place-items: center; border-radius: 50%; }
.round:hover { background: rgba(255, 255, 255, 0.12); }
.round.play { background: var(--dze-accent); color: var(--dze-on); }
.round.play:hover { background: var(--dze-ink); }
.liked { color: var(--dze-accent); }
.album { height: 46px; padding: 0 16px; border-radius: 999px; font-weight: 550; background: rgba(255, 255, 255, 0.1); box-shadow: inset 0 1px 0 var(--dze-low); }
.album:hover { background: rgba(255, 255, 255, 0.18); }
.corner { position: fixed; right: 24px; top: 24px; display: flex; gap: 6px; }
.corner .round { width: 42px; height: 42px; }
.message {
  position: fixed; z-index: 3; left: 50%; bottom: 28px; padding: 12px 20px; border-radius: 24px;
  transform: translate(-50%, 0); transition: opacity 0.25s; font-weight: 550; pointer-events: none;
  ${GLASS}
  background: color-mix(in srgb, var(--dze-base) 80%, transparent);
}
.message:empty { opacity: 0; }
@media (max-height: 700px) { .title { margin-top: 14px; } .time, .actions { margin-top: 10px; } .stage { --cover: 36vh; } }
:host-context(html[data-enhanced-still]) * { animation: none !important; }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
`;
