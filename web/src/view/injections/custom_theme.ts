import { Settings, ThemeId } from '../../common/types/settings';
import { completeLayout } from '../complete/layout';
import { LOOKS, tokensCss } from '../complete/looks';
import { Backdrop, backdropOf, sceneCss, showScene } from '../complete/scene';
import { buildCss } from './theme_switcher';
import { auroreBoreale } from './themes/aurore_boreale';
import { foretDeMinuit } from './themes/foret_de_minuit';
import { baseTheme } from './themes/palette';
import { studio1974 } from './themes/studio_1974';
import { viceCity } from './themes/vice_city';

// Built-in themes, injected into the Deezer page.
//
// Deezer colours everything through `--tempo-colors-*` custom properties,
// declared on :root but also re-declared on any element carrying a
// `data-theme` attribute, hence the selector below. The navbar of the app
// reads a few of them back (see buildCss), so it follows automatically.
//
// Layout hooks (stable ids, not the hashed `css-xxxx` classes):
//   #page_topbar            top bar (search, profile)
//   #page_topbar + div > *  left sidebar
//   #page_player > div      player bar

export const STYLE_ID = 'deezer-enhanced-theme';

const NAVY = '#0B0C14';
const INDIGO = '#1F1C3D';
const LAVENDER = '#B9B3F5';
const ORANGE = '#F5A65B';
const STEEL = '#7FB3E0';

const svgUrl = (svg: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

// Small deterministic PRNG, so the skyline is the same on every start.
const prng = (initialSeed: number) => {
  let seed = initialSeed;
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
};

const f = (n: number) => n.toFixed(0);

// Brutalist towers with a few lit windows, an elevated highway lit in sodium
// orange with a single car trail, and a lonely figure on a rooftop.
const buildSkyline = () => {
  const rand = prng(3);
  const W = 1600;
  const H = 420;
  let back = '';
  let front = '';
  let windows = '';

  let x = -10;
  while (x < W) {
    const w = 50 + rand() * 80;
    const h = 170 + rand() * 190;
    back += `<rect x="${f(x)}" y="${f(H - h)}" width="${f(w)}" height="${f(h)}"/>`;
    x += w + rand() * 26;
  }

  x = -20;
  while (x < W) {
    const w = 46 + rand() * 72;
    // Leave room for the rooftop figure's tower.
    const h = x > 1120 && x < 1260 ? 70 + rand() * 40 : 90 + rand() * 170;
    front += `<rect x="${f(x)}" y="${f(H - h)}" width="${f(w)}" height="${f(h)}"/>`;
    for (let wy = H - h + 12; wy < H - 14; wy += 15) {
      for (let wx = x + 7; wx < x + w - 9; wx += 12) {
        if (rand() < 0.03) {
          const colour = rand() < 0.75 ? ORANGE : LAVENDER;
          windows += `<rect x="${f(wx)}" y="${f(wy)}" width="5" height="7" fill="${colour}" opacity="${(0.45 + rand() * 0.5).toFixed(2)}"/>`;
        }
      }
    }
    x += w + 3 + rand() * 16;
  }

  const highway = 'M -60 330 C 380 230 760 400 1100 300 S 1500 250 1680 280';
  // Streetlights: round dots spaced along the highway.
  const lamps = `<path d="${highway}" stroke="#FFD7A8" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="0.1 64" fill="none" transform="translate(0 -7)"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">
  <defs>
    <filter id="glow" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
    <filter id="soft" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>
    <linearGradient id="fog" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${LAVENDER}" stop-opacity="0"/>
      <stop offset="0.65" stop-color="${LAVENDER}" stop-opacity="0.10"/>
      <stop offset="1" stop-color="${INDIGO}" stop-opacity="0.55"/>
    </linearGradient>
  </defs>
  <g fill="#14152C">${back}</g>
  <rect width="${W}" height="${H}" fill="url(#fog)"/>
  <g fill="#08090F">${front}</g>
  <g>${windows}</g>
  <rect x="1150" y="150" width="96" height="270" fill="#08090F"/>
  <rect x="1162" y="210" width="5" height="7" fill="${ORANGE}" opacity="0.8"/>
  <g fill="#04050A">
    <circle cx="1214" cy="133" r="4.2"/>
    <path d="M1209 137 q5 -2 9 0 l1 11 h-11 z"/>
    <path d="M1208 148 h12 l2 3 h-6 l-1 10 h-3 l1 -10 h-5 z"/>
  </g>
  <path d="${highway}" stroke="${ORANGE}" stroke-width="22" fill="none" opacity="0.35" filter="url(#glow)"/>
  <path d="${highway}" stroke="#05060B" stroke-width="9" fill="none"/>
  <path d="${highway}" stroke="${ORANGE}" stroke-width="2.2" fill="none" opacity="0.9"/>
  ${lamps}
  <path d="${highway}" stroke="#FFE9D0" stroke-width="2" fill="none" stroke-dasharray="160 6000" stroke-dashoffset="-1180" filter="url(#soft)"/>
  <path d="${highway}" stroke="#FF5A3C" stroke-width="1.4" fill="none" stroke-dasharray="70 6000" stroke-dashoffset="-1110" opacity="0.9"/>
  <rect y="${H - 40}" width="${W}" height="40" fill="${ORANGE}" opacity="0.05" filter="url(#glow)"/>
</svg>`;
};

const GRAIN = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220">
  <filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.55 0"/></filter>
  <rect width="100%" height="100%" filter="url(#n)"/>
</svg>`);

const paintedScene = (skyline: string) => `
  repeating-linear-gradient(103deg, transparent 0 9px, rgba(127, 179, 224, 0.035) 9px 10px),
  linear-gradient(to top, rgba(185, 179, 245, 0.08), transparent 38vh),
  ${skyline},
  radial-gradient(ellipse 75% 32% at 55% 100%, rgba(245, 166, 91, 0.22), transparent 70%),
  radial-gradient(ellipse 15vmax 2.6vmax at 75% 30%, rgba(24, 22, 48, 0.95), transparent 72%),
  radial-gradient(ellipse 24vmax 3.6vmax at 88% 24.5%, rgba(31, 28, 61, 0.75), transparent 72%),
  radial-gradient(circle at 80% 26%, #E2DEFF 0, ${LAVENDER} 5.4vmin, rgba(185, 179, 245, 0.5) 5.9vmin, transparent 6.4vmin),
  radial-gradient(circle at 80% 26%, rgba(185, 179, 245, 0.2) 0, rgba(185, 179, 245, 0.07) 16vmin, transparent 42vmin),
  linear-gradient(180deg, ${NAVY} 0%, #10112A 55%, ${INDIGO} 100%)`;

const SCENE_SIZES =
  'auto, auto, 100% 46vh, auto, auto, auto, auto, auto, auto';
const SCENE_POSITIONS =
  '0 0, 0 0, center bottom, 0 0, 0 0, 0 0, 0 0, 0 0, 0 0';

const wallpaperScene = (wallpaper: string) => `
  linear-gradient(90deg, rgba(11, 12, 20, 0.75) 0, rgba(11, 12, 20, 0.45) 45%, rgba(11, 12, 20, 0.2) 100%),
  url("${wallpaper}")`;

const nuitUrbaine = (wallpaper: string | null) => `
:root, [data-theme], .chakra-ui-dark {
  color-scheme: dark;

  --tempo-colors-background-neutral-primary-default: ${NAVY} !important;
  --tempo-colors-background-neutral-primary-hovered: #15172A !important;
  --tempo-colors-background-neutral-primary-pressed: ${INDIGO} !important;
  --tempo-colors-background-neutral-primary-selected: #2A2552 !important;
  --tempo-colors-background-neutral-primary-disabled: #15172A !important;
  --tempo-colors-background-neutral-secondary-default: ${INDIGO} !important;
  --tempo-colors-background-neutral-secondary-hovered: #29254F !important;
  --tempo-colors-background-neutral-secondary-pressed: #332E60 !important;
  --tempo-colors-background-neutral-secondary-selected: #3A3470 !important;
  --tempo-colors-background-neutral-secondary-disabled: #1A1830 !important;
  --tempo-colors-background-neutral-tertiary-default: #2A2650 !important;
  --tempo-colors-background-neutral-tertiary-hovered: #34305F !important;
  --tempo-colors-background-neutral-tertiary-pressed: #3E3970 !important;
  --tempo-colors-background-neutral-tertiary-selected: #48427F !important;
  --tempo-colors-background-neutral-tertiary-disabled: #24213F !important;
  --tempo-colors-background-neutral-inverse-default: #EDEBFF !important;
  --tempo-colors-background-neutral-inverse-hovered: #E2DEFF !important;
  --tempo-colors-background-neutral-inverse-pressed: #D4CFFA !important;
  --tempo-colors-background-neutral-inverse-selected: #FBE3CC !important;
  --tempo-colors-background-neutral-onDark-default: #EDEBFF !important;
  --tempo-colors-background-neutral-onLight-default: ${NAVY} !important;

  --tempo-colors-background-accent-primary-default: ${ORANGE} !important;
  --tempo-colors-background-accent-primary-hovered: #F8B677 !important;
  --tempo-colors-background-accent-primary-pressed: #E89443 !important;
  --tempo-colors-background-accent-primary-disabled: #3A3470 !important;
  --tempo-colors-background-accent-secondary-default: ${STEEL} !important;
  --tempo-colors-background-accent-secondary-hovered: #99C3E8 !important;
  --tempo-colors-background-accent-secondary-pressed: #6AA1D2 !important;
  --tempo-colors-background-accent-secondary-disabled: #3A3470 !important;

  --tempo-colors-text-neutral-primary-default: #ECEAFB !important;
  --tempo-colors-text-neutral-primary-hovered: #FFFFFF !important;
  --tempo-colors-text-neutral-primary-pressed: #DAD6FA !important;
  --tempo-colors-text-neutral-primary-selected: ${ORANGE} !important;
  --tempo-colors-text-neutral-primary-disabled: #5C5980 !important;
  --tempo-colors-text-neutral-secondary-default: ${LAVENDER} !important;
  --tempo-colors-text-neutral-secondary-hovered: #CFCBF8 !important;
  --tempo-colors-text-neutral-secondary-pressed: #DAD6FA !important;
  --tempo-colors-text-neutral-secondary-selected: #CFCBF8 !important;
  --tempo-colors-text-neutral-secondary-disabled: #57538A !important;
  --tempo-colors-text-neutral-inverse-default: ${NAVY} !important;
  --tempo-colors-text-neutral-inverse-selected: #C9782F !important;
  --tempo-colors-text-accent-primary-default: ${ORANGE} !important;
  --tempo-colors-text-accent-primary-hovered: #F8B677 !important;
  --tempo-colors-text-accent-primary-pressed: #FBC995 !important;
  --tempo-colors-text-accent-primary-disabled: #5C5980 !important;
  --tempo-colors-text-accent-onAccent-default: ${NAVY} !important;
  --tempo-colors-text-accent-onAccent-hovered: ${NAVY} !important;
  --tempo-colors-text-accent-onAccent-pressed: ${NAVY} !important;
  --tempo-colors-text-accent-onAccent-selected: ${NAVY} !important;
  --tempo-colors-text-accent-onDark-selected: ${ORANGE} !important;
  --tempo-colors-text-accent-onLight-selected: #C9782F !important;
  --tempo-colors-icon-accent-onAccent-default: ${NAVY} !important;
  --tempo-colors-icon-accent-onAccent-hovered: ${NAVY} !important;
  --tempo-colors-icon-accent-onAccent-pressed: ${NAVY} !important;

  --tempo-colors-icon-neutral-primary-default: #ECEAFB !important;
  --tempo-colors-icon-neutral-primary-hovered: #FFFFFF !important;
  --tempo-colors-icon-neutral-primary-pressed: #DAD6FA !important;
  --tempo-colors-icon-neutral-primary-selected: ${ORANGE} !important;
  --tempo-colors-icon-neutral-primary-disabled: #5C5980 !important;
  --tempo-colors-icon-neutral-secondary-default: ${LAVENDER} !important;
  --tempo-colors-icon-neutral-secondary-hovered: #CFCBF8 !important;
  --tempo-colors-icon-neutral-secondary-selected: ${ORANGE} !important;
  --tempo-colors-icon-neutral-tertiary-default: #6E69A8 !important;
  --tempo-colors-icon-neutral-tertiary-hovered: #8681BE !important;
  --tempo-colors-icon-neutral-tertiary-selected: ${ORANGE} !important;
  --tempo-colors-icon-neutral-inverse-default: ${NAVY} !important;

  --tempo-colors-border-neutral-primary-default: #34305F !important;
  --tempo-colors-border-neutral-primary-hovered: #48427F !important;
  --tempo-colors-border-neutral-primary-pressed: #5A54A0 !important;
  --tempo-colors-border-neutral-primary-focused: ${STEEL} !important;
  --tempo-colors-border-neutral-primary-disabled: #24213F !important;
  --tempo-colors-divider-neutral-primary-default: #24213F !important;
  --tempo-colors-divider-neutral-primary-hovered: #2E2A55 !important;
  --tempo-colors-divider-neutral-primary-pressed: #34305F !important;
  --tempo-colors-divider-neutral-primary-disabled: #1A1830 !important;

  --color-accent: ${ORANGE} !important;
  --color-accent-main: ${ORANGE} !important;
  --color-accent-strong: #E89443 !important;
  --color-accent-weak: #F8B677 !important;
  --color-accent-light: #FBC995 !important;
  --color-text-main: #ECEAFB !important;
  --color-text-secondary: ${LAVENDER} !important;
  --color-text-disabled: #5C5980 !important;
  --color-divider-main: #34305F !important;
  --color-border-neutral-primary: #34305F !important;
}

html {
  scrollbar-color: #34305F transparent;
}

body {
  background-color: ${NAVY} !important;
  background-image: ${wallpaper ? wallpaperScene(wallpaper) : paintedScene(svgUrl(buildSkyline()))} !important;
  background-size: ${wallpaper ? 'auto, cover' : SCENE_SIZES} !important;
  background-position: ${wallpaper ? '0 0, center right' : SCENE_POSITIONS} !important;
  background-repeat: no-repeat !important;
  background-attachment: fixed !important;
}

/* Subtle film grain over everything, never catches clicks. */
body::after {
  content: '';
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 2147483647;
  background-image: ${GRAIN};
  opacity: 0.05;
  mix-blend-mode: overlay;
}

/* Glass panels: the city shows through the chrome. Inner blocks that use the
   secondary colour become transparent too, so the glass is uniform. */
#page_topbar {
  background-color: rgba(11, 12, 20, 0.55) !important;
  backdrop-filter: blur(14px) saturate(140%);
  border-bottom: 1px solid rgba(185, 179, 245, 0.07);
}

#page_topbar + div > div {
  --tempo-colors-background-neutral-secondary-default: transparent !important;
  background-color: rgba(13, 13, 28, 0.6) !important;
  backdrop-filter: blur(18px) saturate(140%);
  border-right: 1px solid rgba(185, 179, 245, 0.07);
}

/* Player bar: wet asphalt at night. Dark glass, a thin moonlit edge on top
   and the streetlights' orange reflections stretching down into it. */
#page_player > div {
  --tempo-colors-background-neutral-secondary-default: transparent !important;
  background:
    linear-gradient(90deg, transparent 5%, rgba(185, 179, 245, 0.35) 35%, rgba(185, 179, 245, 0.5) 50%, rgba(185, 179, 245, 0.35) 65%, transparent 95%) top / 100% 1px no-repeat,
    radial-gradient(ellipse 1.6% 90% at 22% 0%, rgba(245, 166, 91, 0.30), transparent 100%),
    radial-gradient(ellipse 1.2% 70% at 38% 0%, rgba(245, 166, 91, 0.18), transparent 100%),
    radial-gradient(ellipse 2% 110% at 66% 0%, rgba(245, 166, 91, 0.32), transparent 100%),
    radial-gradient(ellipse 1.4% 80% at 88% 0%, rgba(245, 166, 91, 0.22), transparent 100%),
    radial-gradient(ellipse 30% 120% at 66% 0%, rgba(245, 166, 91, 0.07), transparent 70%),
    linear-gradient(180deg, rgba(20, 18, 40, 0.62), rgba(8, 9, 15, 0.88)) !important;
  backdrop-filter: blur(22px) saturate(150%);
  box-shadow: 0 -18px 48px rgba(8, 9, 15, 0.55);
}

/* Progress and volume sliders. */
.slider-track-default {
  background-color: rgba(185, 179, 245, 0.18) !important;
  border-radius: 999px;
}
.slider-track-active {
  background: linear-gradient(90deg, ${LAVENDER}, ${ORANGE}) !important;
  border-radius: 999px;
  box-shadow: 0 0 10px rgba(245, 166, 91, 0.55);
}
#page_player .slider-track {
  height: 3px !important;
  transition: height 0.15s;
}
#page_player .slider:hover .slider-track {
  height: 5px !important;
}
#page_player .slider-track > .slider-track-default,
#page_player .slider-track > .slider-track-active {
  height: 100% !important;
}

/* Play / pause: a little street-light halo. */
#page_player [data-testid^='play_button'] {
  box-shadow: 0 0 0 1px rgba(245, 166, 91, 0.35), 0 0 18px rgba(245, 166, 91, 0.45) !important;
  transition: box-shadow 0.2s, transform 0.15s;
}
#page_player [data-testid^='play_button']:hover {
  box-shadow: 0 0 0 1px rgba(245, 166, 91, 0.5), 0 0 26px rgba(245, 166, 91, 0.65) !important;
  transform: scale(1.06);
}

/* Cover art of the current track. */
#page_player [data-testid='item_cover'] {
  border-radius: 8px;
  box-shadow: 0 0 0 1px rgba(185, 179, 245, 0.15), 0 6px 18px rgba(0, 0, 0, 0.45);
  overflow: hidden;
}

/* Elapsed / remaining time. */
#page_player [data-testid='elapsed_time'],
#page_player [data-testid='remaining_time'] {
  color: ${LAVENDER} !important;
  font-variant-numeric: tabular-nums;
}

/* Menus and popovers stay opaque so they remain readable. */
.chakra-popover__content,
.chakra-modal__content {
  background-color: ${INDIGO} !important;
  border: 1px solid rgba(185, 179, 245, 0.12);
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.55) !important;
}

::selection {
  background: rgba(245, 166, 91, 0.35);
}

a:focus-visible,
button:focus-visible {
  outline-color: ${STEEL} !important;
}
`;

const getStyleElement = () => {
  let element = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (element === null) {
    element = document.createElement('style');
    element.id = STYLE_ID;
  }
  // The early theme (early_theme.ts) puts it outside <head>, ahead of Deezer's
  // stylesheets: move it after them, but before the user's style.css, so that
  // one can still override the theme.
  if (element.parentElement !== document.head) {
    document.head.insertBefore(
      element,
      document.getElementById('inject-styles')
    );
  }
  return element;
};

const BUILDERS: Partial<
  Record<ThemeId, (wallpaper: string | null) => string>
> = {
  'nuit-urbaine': nuitUrbaine,
  'foret-de-minuit': foretDeMinuit,
  'studio-1974': studio1974,
  'aurore-boreale': auroreBoreale,
  'vice-city': viceCity,
};

export type Appearance = Pick<
  Settings,
  'theme' | 'menuLayout' | 'background' | 'solidGlass' | 'reduceMotion'
>;

/** Stylesheet of a built-in theme, '' for Deezer's own look. */
export const buildTheme = (
  theme: ThemeId,
  backdrop: Backdrop | null,
  wallpaper: string | null
) => {
  const look = LOOKS[theme];
  if (look !== undefined) {
    return [
      baseTheme(look.palette, null),
      tokensCss(look),
      completeLayout,
      sceneCss,
      look.css ?? '',
    ].join('\n');
  }
  const css = BUILDERS[theme]?.(wallpaper) ?? '';
  // Another background than its own: drawn by the scene.
  return backdrop === null ? css : css + sceneCss;
};

/** Marks read by our stylesheets and by the menu. */
export const markRoot = (root: HTMLElement, appearance: Appearance) => {
  root.dataset.enhancedTheme = appearance.theme;
  root.dataset.enhancedLayout = appearance.menuLayout;
  root.toggleAttribute('data-enhanced-solid', appearance.solidGlass);
  root.toggleAttribute('data-enhanced-still', appearance.reduceMotion);
  root.dataset.theme = 'dark';
  root.style.colorScheme = 'dark';
};

export const pictureOf = (theme: ThemeId, backdrop: Backdrop | null) => {
  if (theme === 'deezer') return Promise.resolve(null);
  if (backdrop === null) return window.view.themesAPI.getWallpaper(theme);
  return backdrop.kind === 'picture' ? backdrop.load() : Promise.resolve(null);
};

let appearance: Appearance = {
  theme: 'deezer',
  menuLayout: 'auto',
  background: 'auto',
  solidGlass: false,
  reduceMotion: false,
};
let requestId = 0;

/** Applies what changed, over what was already chosen. */
export const setAppearance = async (change: Partial<Appearance>) => {
  appearance = { ...appearance, ...change };
  const { theme, background } = appearance;
  requestId += 1;
  const currentRequest = requestId;

  const backdrop = backdropOf(theme, background, window.view.themesAPI);
  const picture = await pictureOf(theme, backdrop);
  // A newer call won the race while the picture was loading.
  if (currentRequest !== requestId) return;

  getStyleElement().textContent = buildTheme(theme, backdrop, picture);
  showScene(backdrop, picture);

  // Built-in themes are dark: keep Deezer in dark mode while one is active
  // (theme_switcher checks this flag before following the system scheme).
  const root = document.documentElement;
  if (theme !== 'deezer') {
    markRoot(root, appearance);
  } else if (root.dataset.enhancedTheme) {
    // Back to following the system, like theme_switcher does.
    const scheme = window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
    root.dataset.theme = scheme;
    root.style.colorScheme = scheme;
    delete root.dataset.enhancedTheme;
  }

  // Push the resulting colours to the app's navbar.
  window.view.themesAPI.setStyle(buildCss());
};
