import { ViewWindow } from '../types';
import { MOODS, startFlow } from './flow_start';
import { GLASS, HERO_ID } from './layout';
import { Look } from './looks';

// "Lance ton Flow", at the top of the home page. Not inside Deezer's own
// elements, which it draws again when it likes: the page only leaves room.

const COVER_URL = 'https://cdn-images.dzcdn.net/images/cover/';

const css = `
:host { all: initial; }
* { box-sizing: border-box; margin: 0; }
section {
  position: absolute; z-index: 1;
  left: calc(var(--dze-left) + 40px); top: calc(var(--dze-top) + var(--dze-search, 0px)); right: 40px;
  display: flex; align-items: center; gap: 32px;
  color: var(--dze-ink);
  font: 15px/1.4 'Segoe UI Variable Text', 'Segoe UI', system-ui, sans-serif;
}
section.glass { padding: 26px; border-radius: 36px; ${GLASS} }
section.open { max-width: 760px; min-height: 330px; padding: 34px 0 44px; }
.art { width: 200px; height: 200px; flex: none; border-radius: 22px; background: rgba(255, 255, 255, 0.08) center / cover; box-shadow: 0 10px 26px rgba(0, 0, 0, 0.35); }
h1 { font-family: var(--dze-title); font-weight: var(--dze-weight); letter-spacing: var(--dze-track); line-height: 1.08; text-wrap: balance; font-size: clamp(34px, 4vw, 54px); }
section[data-sleeve='record'] h1 { font-style: italic; font-stretch: 80%; font-size: clamp(44px, 5.6vw, 78px); }
section.open:not([data-sleeve='record']) h1 { font-size: clamp(40px, 4.8vw, 66px); }
p { max-width: 46ch; margin: 8px 0 20px; color: var(--dze-soft); }
.moods { display: flex; flex-wrap: wrap; gap: 8px; }
button {
  padding: 9px 16px; border: 0; border-radius: 999px; cursor: pointer;
  font: inherit; font-weight: 550; color: inherit;
  background: rgba(255, 255, 255, 0.1); box-shadow: inset 0 1px 0 var(--dze-low);
}
button:hover { background: rgba(255, 255, 255, 0.18); }
.go { display: flex; align-items: center; gap: 8px; background: var(--dze-accent); color: var(--dze-on); }
.go:hover { background: var(--dze-ink); }
svg { width: 20px; height: 20px; fill: currentColor; }
:focus-visible { outline: 2px solid var(--dze-accent); outline-offset: 3px; }
@media (max-width: 820px) { section { flex-direction: column; align-items: flex-start; } .art { width: 140px; height: 140px; } }
`;

const createHero = () => {
  const host = document.createElement('div');
  host.id = HERO_ID;
  const root = host.attachShadow({ mode: 'open' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  root.adoptedStyleSheets = [sheet];
  root.innerHTML = `<section aria-label="Flow">
    <div class="art"></div>
    <div>
      <h1>Lance ton Flow</h1>
      <p>Une suite de titres choisis pour toi, sans fin.</p>
      <div class="moods">${MOODS.map(({ id, label }) =>
        id === 'default'
          ? `<button class="go"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15l13-7.500z"/></svg>${label}</button>`
          : `<button>${label}</button>`
      ).join('')}</div>
    </div>
  </section>`;
  root.querySelectorAll('button').forEach((button, i) =>
    button.addEventListener('click', () => startFlow(MOODS[i].id))
  );
  document.body.appendChild(host);
  new ResizeObserver(([{ target }]) => {
    const height = (target as HTMLElement).offsetHeight;
    if (height > 0) {
      document.documentElement.style.setProperty(
        '--dze-hero-height',
        `${height}px`
      );
    }
  }).observe(root.querySelector('section')!);
  return host;
};

/** Shown with a look, removed with null. */
export const updateHero = (look: Look | null) => {
  const html = document.documentElement;
  let host = document.getElementById(HERO_ID);
  if (look === null) {
    if (host === null) return;
    host.remove();
    delete html.dataset.enhancedHero;
    html.style.removeProperty('--dze-hero-height');
    return;
  }
  host ??= createHero();
  const section = host.shadowRoot!.querySelector('section')!;
  const kind = look.glassHero ? 'glass' : 'open';
  if (html.dataset.enhancedHero !== kind) html.dataset.enhancedHero = kind;
  if (section.className !== kind) section.className = kind;
  if (section.dataset.sleeve !== look.sleeve) section.dataset.sleeve = look.sleeve;

  const song = (window as ViewWindow).dzPlayer?.getCurrentSong();
  const picture = song && 'ALB_PICTURE' in song ? song.ALB_PICTURE : '';
  const art = section.querySelector<HTMLElement>('.art')!;
  if (picture && art.dataset.picture !== picture) {
    art.dataset.picture = picture;
    art.style.backgroundImage = `url("${COVER_URL}${encodeURIComponent(picture)}/500x500.jpg")`;
  }
};
