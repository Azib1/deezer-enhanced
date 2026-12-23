// Shared building blocks for the image-based built-in themes.
//
// A theme gives six colours; every Deezer `--tempo-colors-*` shade (hover,
// pressed, disabled...) is derived from them, so a palette stays consistent
// without hand-picking ~80 values.

export interface Palette {
  /** Page background, the darkest tone of the picture. */
  bg: string;
  /** Panels, menus, popovers. */
  bg2: string;
  /** Main text. */
  text: string;
  /** Subtitles, secondary icons. */
  text2: string;
  /** Buttons, selection, progress. */
  accent: string;
  /** Focus rings, secondary buttons. */
  accent2: string;
}

const channels = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

const toHex = (values: number[]) =>
  `#${values
    .map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16))
    .map((v) => v.padStart(2, '0'))
    .join('')
    .toUpperCase()}`;

/** `a` blended toward `b`, t = 0 gives a, t = 1 gives b. */
export const mix = (a: string, b: string, t: number) => {
  const ca = channels(a);
  const cb = channels(b);
  return toHex(ca.map((v, i) => v + (cb[i] - v) * t));
};

export const rgba = (hex: string, alpha: number) =>
  `rgba(${channels(hex).join(', ')}, ${alpha})`;

const WHITE = '#FFFFFF';
const BLACK = '#000000';

export const paletteVars = (p: Palette) => {
  const accentHover = mix(p.accent, WHITE, 0.2);
  const accentPressed = mix(p.accent, BLACK, 0.12);
  const accentLight = mix(p.accent, WHITE, 0.35);
  const muted = mix(p.bg2, p.text2, 0.35);
  const border = mix(p.bg2, p.text2, 0.15);
  const borderStrong = mix(p.bg2, p.text2, 0.28);
  const divider = mix(p.bg, p.bg2, 0.7);
  const raised = (t: number) => mix(p.bg2, p.text2, t);

  return `
  color-scheme: dark;

  --tempo-colors-background-neutral-primary-default: ${p.bg} !important;
  --tempo-colors-background-neutral-primary-hovered: ${mix(p.bg, p.bg2, 0.4)} !important;
  --tempo-colors-background-neutral-primary-pressed: ${p.bg2} !important;
  --tempo-colors-background-neutral-primary-selected: ${raised(0.1)} !important;
  --tempo-colors-background-neutral-primary-disabled: ${mix(p.bg, p.bg2, 0.4)} !important;
  --tempo-colors-background-neutral-secondary-default: ${p.bg2} !important;
  --tempo-colors-background-neutral-secondary-hovered: ${raised(0.08)} !important;
  --tempo-colors-background-neutral-secondary-pressed: ${raised(0.14)} !important;
  --tempo-colors-background-neutral-secondary-selected: ${raised(0.2)} !important;
  --tempo-colors-background-neutral-secondary-disabled: ${mix(p.bg, p.bg2, 0.5)} !important;
  --tempo-colors-background-neutral-tertiary-default: ${raised(0.1)} !important;
  --tempo-colors-background-neutral-tertiary-hovered: ${raised(0.16)} !important;
  --tempo-colors-background-neutral-tertiary-pressed: ${raised(0.22)} !important;
  --tempo-colors-background-neutral-tertiary-selected: ${raised(0.28)} !important;
  --tempo-colors-background-neutral-tertiary-disabled: ${mix(p.bg, p.bg2, 0.7)} !important;
  --tempo-colors-background-neutral-inverse-default: ${p.text} !important;
  --tempo-colors-background-neutral-inverse-hovered: ${mix(p.text, WHITE, 0.4)} !important;
  --tempo-colors-background-neutral-inverse-pressed: ${mix(p.text, p.text2, 0.25)} !important;
  --tempo-colors-background-neutral-inverse-selected: ${mix(p.text, p.accent, 0.3)} !important;
  --tempo-colors-background-neutral-onDark-default: ${p.text} !important;
  --tempo-colors-background-neutral-onLight-default: ${p.bg} !important;

  --tempo-colors-background-accent-primary-default: ${p.accent} !important;
  --tempo-colors-background-accent-primary-hovered: ${accentHover} !important;
  --tempo-colors-background-accent-primary-pressed: ${accentPressed} !important;
  --tempo-colors-background-accent-primary-disabled: ${raised(0.25)} !important;
  --tempo-colors-background-accent-secondary-default: ${p.accent2} !important;
  --tempo-colors-background-accent-secondary-hovered: ${mix(p.accent2, WHITE, 0.2)} !important;
  --tempo-colors-background-accent-secondary-pressed: ${mix(p.accent2, BLACK, 0.12)} !important;
  --tempo-colors-background-accent-secondary-disabled: ${raised(0.25)} !important;

  --tempo-colors-text-neutral-primary-default: ${p.text} !important;
  --tempo-colors-text-neutral-primary-hovered: ${WHITE} !important;
  --tempo-colors-text-neutral-primary-pressed: ${mix(p.text, p.text2, 0.3)} !important;
  --tempo-colors-text-neutral-primary-selected: ${p.accent} !important;
  --tempo-colors-text-neutral-primary-disabled: ${muted} !important;
  --tempo-colors-text-neutral-secondary-default: ${p.text2} !important;
  --tempo-colors-text-neutral-secondary-hovered: ${mix(p.text2, p.text, 0.4)} !important;
  --tempo-colors-text-neutral-secondary-pressed: ${mix(p.text2, p.text, 0.55)} !important;
  --tempo-colors-text-neutral-secondary-selected: ${mix(p.text2, p.text, 0.4)} !important;
  --tempo-colors-text-neutral-secondary-disabled: ${mix(p.bg2, p.text2, 0.3)} !important;
  --tempo-colors-text-neutral-inverse-default: ${p.bg} !important;
  --tempo-colors-text-neutral-inverse-selected: ${mix(p.accent, BLACK, 0.3)} !important;
  --tempo-colors-text-accent-primary-default: ${p.accent} !important;
  --tempo-colors-text-accent-primary-hovered: ${accentHover} !important;
  --tempo-colors-text-accent-primary-pressed: ${accentLight} !important;
  --tempo-colors-text-accent-primary-disabled: ${muted} !important;
  --tempo-colors-text-accent-onAccent-default: ${p.bg} !important;
  --tempo-colors-text-accent-onAccent-hovered: ${p.bg} !important;
  --tempo-colors-text-accent-onAccent-pressed: ${p.bg} !important;
  --tempo-colors-text-accent-onAccent-selected: ${p.bg} !important;
  --tempo-colors-text-accent-onDark-selected: ${p.accent} !important;
  --tempo-colors-text-accent-onLight-selected: ${mix(p.accent, BLACK, 0.3)} !important;
  --tempo-colors-icon-accent-onAccent-default: ${p.bg} !important;
  --tempo-colors-icon-accent-onAccent-hovered: ${p.bg} !important;
  --tempo-colors-icon-accent-onAccent-pressed: ${p.bg} !important;

  --tempo-colors-icon-neutral-primary-default: ${p.text} !important;
  --tempo-colors-icon-neutral-primary-hovered: ${WHITE} !important;
  --tempo-colors-icon-neutral-primary-pressed: ${mix(p.text, p.text2, 0.3)} !important;
  --tempo-colors-icon-neutral-primary-selected: ${p.accent} !important;
  --tempo-colors-icon-neutral-primary-disabled: ${muted} !important;
  --tempo-colors-icon-neutral-secondary-default: ${p.text2} !important;
  --tempo-colors-icon-neutral-secondary-hovered: ${mix(p.text2, p.text, 0.4)} !important;
  --tempo-colors-icon-neutral-secondary-selected: ${p.accent} !important;
  --tempo-colors-icon-neutral-tertiary-default: ${mix(p.bg2, p.text2, 0.55)} !important;
  --tempo-colors-icon-neutral-tertiary-hovered: ${mix(p.bg2, p.text2, 0.7)} !important;
  --tempo-colors-icon-neutral-tertiary-selected: ${p.accent} !important;
  --tempo-colors-icon-neutral-inverse-default: ${p.bg} !important;

  --tempo-colors-border-neutral-primary-default: ${border} !important;
  --tempo-colors-border-neutral-primary-hovered: ${borderStrong} !important;
  --tempo-colors-border-neutral-primary-pressed: ${mix(p.bg2, p.text2, 0.4)} !important;
  --tempo-colors-border-neutral-primary-focused: ${p.accent2} !important;
  --tempo-colors-border-neutral-primary-disabled: ${divider} !important;
  --tempo-colors-divider-neutral-primary-default: ${divider} !important;
  --tempo-colors-divider-neutral-primary-hovered: ${mix(p.bg2, p.text2, 0.08)} !important;
  --tempo-colors-divider-neutral-primary-pressed: ${border} !important;
  --tempo-colors-divider-neutral-primary-disabled: ${mix(p.bg, p.bg2, 0.5)} !important;

  --color-accent: ${p.accent} !important;
  --color-accent-main: ${p.accent} !important;
  --color-accent-strong: ${accentPressed} !important;
  --color-accent-weak: ${accentHover} !important;
  --color-accent-light: ${accentLight} !important;
  --color-text-main: ${p.text} !important;
  --color-text-secondary: ${p.text2} !important;
  --color-text-disabled: ${muted} !important;
  --color-divider-main: ${border} !important;
  --color-border-neutral-primary: ${border} !important;`;
};

/**
 * Colours, picture background and the parts every image theme shares:
 * glass top bar and sidebar, opaque menus, selection and focus.
 * The player bar and the sliders are left to each theme.
 */
export const baseTheme = (p: Palette, wallpaper: string | null) => `
:root, [data-theme], .chakra-ui-dark {${paletteVars(p)}
}

html {
  scrollbar-color: ${mix(p.bg2, p.text2, 0.2)} transparent;
}

body {
  background-color: ${p.bg} !important;
  background-image: ${
    wallpaper
      ? `linear-gradient(90deg, ${rgba(p.bg, 0.78)} 0, ${rgba(p.bg, 0.45)} 45%, ${rgba(p.bg, 0.12)} 100%),
    url("${wallpaper}")`
      : `radial-gradient(ellipse 80% 60% at 80% 20%, ${rgba(p.accent2, 0.12)}, transparent 70%),
    linear-gradient(180deg, ${p.bg} 0%, ${p.bg2} 100%)`
  } !important;
  background-size: auto, cover !important;
  background-position: 0 0, center right !important;
  background-repeat: no-repeat !important;
  background-attachment: fixed !important;
}

#page_topbar {
  background-color: ${rgba(p.bg, 0.5)} !important;
  backdrop-filter: blur(14px) saturate(140%);
  border-bottom: 1px solid ${rgba(p.text2, 0.08)};
}

#page_topbar + div > div {
  --tempo-colors-background-neutral-secondary-default: transparent !important;
  background-color: ${rgba(p.bg, 0.6)} !important;
  backdrop-filter: blur(18px) saturate(140%);
  border-right: 1px solid ${rgba(p.text2, 0.08)};
}

#page_player > div {
  --tempo-colors-background-neutral-secondary-default: transparent !important;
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

#page_player [data-testid='elapsed_time'],
#page_player [data-testid='remaining_time'] {
  color: ${p.text2} !important;
  font-variant-numeric: tabular-nums;
}

.chakra-popover__content,
.chakra-modal__content {
  background-color: ${p.bg2} !important;
  border: 1px solid ${rgba(p.text2, 0.14)};
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.55) !important;
}

::selection {
  background: ${rgba(p.accent, 0.35)};
}

a:focus-visible,
button:focus-visible {
  outline-color: ${p.accent2} !important;
}
`;

/** Fine noise texture, as a CSS url(). */
export const grain = (opacity: number) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 ${opacity} 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`)}")`;

/** Selector matching the play button while music is playing. */
export const PLAYING = "html[data-enhanced-playing='true']";
