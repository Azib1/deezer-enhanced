import { Background, ThemeId } from '../../common/types/settings';
import { LOOKS } from './looks';

// Background of the page: a picture, or soft colours that can follow the cover.
// Placed right under <html>, so that it is there before Deezer's own page.

const SCENE_ID = 'dze-scene';

export type Backdrop =
  | { kind: 'neutre' | 'pochette' }
  | { kind: 'picture'; load: () => Promise<string | null>; forest: boolean };

type PictureSource = {
  getWallpaper: (theme: string) => Promise<string | null>;
  getBackground: (name: string) => Promise<string | null>;
};

/** Null: a simple theme with its own background, drawn by its stylesheet. */
export const backdropOf = (
  theme: ThemeId,
  background: Background,
  source: PictureSource
): Backdrop | null => {
  const look = LOOKS[theme];
  if (theme === 'deezer' || (look === undefined && background === 'auto')) {
    return null;
  }
  const chosen = background === 'auto' ? look!.background : background;
  if (chosen === 'neutre' || chosen === 'pochette') return { kind: chosen };
  return {
    kind: 'picture',
    forest: look !== undefined && chosen === 'foret-de-minuit',
    load: () =>
      background === 'auto'
        ? source.getWallpaper(theme)
        : source.getBackground(chosen),
  };
};

const flies = Array.from(
  { length: 11 },
  (_, i) =>
    `<s style="left:${52 + ((i * 37) % 45)}%;top:${48 + ((i * 23) % 42)}%;animation-delay:-${(i * 1.7).toFixed(1)}s"></s>`
).join('');

/** Without a picture: it is still being read. */
export const showScene = (backdrop: Backdrop | null, picture?: string | null) => {
  let scene = document.getElementById(SCENE_ID);
  if (backdrop === null) {
    scene?.remove();
    return;
  }
  if (scene === null) {
    scene = document.createElement('div');
    scene.id = SCENE_ID;
    scene.setAttribute('aria-hidden', 'true');
    scene.innerHTML = `<div class="dze-blobs"><b></b><b></b><b></b></div><div class="dze-picture"></div><div class="dze-veil"></div><div class="dze-flies">${flies}</div>`;
    document.documentElement.appendChild(scene);
  }
  // No picture after all (file removed): the soft colours instead.
  scene.dataset.kind =
    backdrop.kind === 'picture' && picture === null ? 'neutre' : backdrop.kind;
  scene.toggleAttribute(
    'data-forest',
    backdrop.kind === 'picture' && backdrop.forest
  );
  scene.querySelector<HTMLElement>('.dze-picture')!.style.backgroundImage =
    picture ? `url("${picture}")` : '';
};

export const sceneCss = `
html {
  background: var(--dze-base, var(--tempo-colors-background-neutral-primary-default)) !important;
}
body {
  background: transparent !important;
}
#dze-scene {
  position: fixed; inset: 0; z-index: -1; overflow: hidden; pointer-events: none;
}
#dze-scene > div { position: absolute; inset: 0; }
#dze-scene .dze-blobs { filter: blur(70px) saturate(1.1); opacity: 0.62; }
#dze-scene[data-kind='pochette'] .dze-blobs { opacity: 0.72; }
#dze-scene b { position: absolute; border-radius: 50%; transition: background 1s; }
#dze-scene b:nth-child(1) { width: 60vw; height: 60vw; left: -12vw; top: -22vw; background: #2c3a4b; }
#dze-scene b:nth-child(2) { width: 46vw; height: 46vw; right: -6vw; top: 2vw; background: #5b7288; }
#dze-scene b:nth-child(3) { width: 40vw; height: 34vw; left: 26vw; bottom: -22vw; background: #8b98a6; opacity: 0.55; }
#dze-scene[data-kind='pochette'] b:nth-child(1) { background: var(--dze-c2); }
#dze-scene[data-kind='pochette'] b:nth-child(2) { background: var(--dze-c1); }
#dze-scene[data-kind='pochette'] b:nth-child(3) { background: var(--dze-c3); }
#dze-scene .dze-veil { background: rgba(9, 11, 15, 0.44); }
#dze-scene[data-kind='picture'] .dze-veil {
  background: linear-gradient(90deg, color-mix(in srgb, var(--dze-base, #08080c) 55%, transparent), transparent 62%);
}
/* Flow is in the middle: so is the dark part. */
html[data-enhanced-flow] #dze-scene[data-kind='picture'] .dze-veil {
  background: radial-gradient(ellipse 48% 85% at 50% 55%, color-mix(in srgb, var(--dze-base, #08080c) 72%, transparent) 30%, transparent);
}
#dze-scene[data-kind='picture'] .dze-blobs { display: none; }
#dze-scene .dze-picture { background: center right / cover no-repeat; transition: filter 0.4s; }
#dze-scene:not([data-kind='picture']) .dze-picture { display: none; }
/* The picture steps back behind the text, except at the top of the home page. */
html[data-enhanced-reading]:not([data-enhanced-flow]) #dze-scene .dze-picture {
  filter: blur(16px) brightness(0.55);
  transform: scale(1.04);
}
#dze-scene .dze-flies { display: none; }
#dze-scene[data-forest] .dze-flies { display: block; }
#dze-scene s {
  position: absolute; width: 5px; height: 5px; border-radius: 50%;
  background: #e9f58c; box-shadow: 0 0 12px 4px rgba(220, 235, 126, 0.5);
  animation: dze-fly 9s ease-in-out infinite alternate;
}
@keyframes dze-fly {
  0% { opacity: 0; transform: none; }
  35% { opacity: 0.9; }
  70% { opacity: 0.15; }
  100% { opacity: 0.8; transform: translate(46px, -58px); }
}
html[data-enhanced-still] #dze-scene s { animation: none; opacity: 0.7; }
@media (prefers-reduced-motion: reduce) {
  #dze-scene s { animation: none; opacity: 0.7; }
}
`;
