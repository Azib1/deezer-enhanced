import { Background, MenuLayout, ThemeId } from '../../common/types/settings';
import { Palette } from '../injections/themes/palette';

// What makes one complete theme different from the others. The structure is the
// same for all: layout.ts (page), menu.ts, hero.ts and flow_screen.ts.

export type Look = {
  palette: Palette;
  /** Custom properties, read by the page and by our own elements. */
  tokens: Record<string, string>;
  menu: Exclude<MenuLayout, 'auto'>;
  background: Exclude<Background, 'auto' | 'image'>;
  /** The hero of the home page is a sheet of glass, or lies on the picture. */
  glassHero: boolean;
  sleeve: 'framed' | 'plain' | 'record';
  css?: string;
};

const SANS = "'Segoe UI Variable Display', 'Segoe UI', sans-serif";

export const LOOKS: Partial<Record<ThemeId, Look>> = {
  'verre-neutre': {
    palette: { bg: '#15191F', bg2: '#262E38', text: '#F3F5F8', text2: '#B4BCC8', accent: '#F3F5F8', accent2: '#8B98A6' },
    tokens: {
      base: '#15191f', ink: '#f3f5f8', soft: '#b4bcc8', accent: '#f3f5f8', on: '#10141a',
      glass: 'rgba(255, 255, 255, 0.085)', edge: 'rgba(255, 255, 255, 0.34)', low: 'rgba(255, 255, 255, 0.07)',
      title: SANS, weight: '650', track: '-0.025em', art: '18px',
    },
    menu: 'column',
    background: 'neutre',
    glassHero: true,
    sleeve: 'framed',
  },
  'verre-teinte': {
    palette: { bg: '#0E0D13', bg2: '#25202C', text: '#F3F5F8', text2: '#C8CCD6', accent: '#F0DCC0', accent2: '#B9A9C9' },
    tokens: {
      base: '#0e0d13', ink: '#f3f5f8', on: '#10141a',
      soft: 'color-mix(in srgb, var(--dze-c3) 28%, #c8ccd6)',
      accent: 'color-mix(in srgb, var(--dze-c3) 55%, white)',
      glass: 'color-mix(in srgb, var(--dze-c1) 20%, rgba(255, 255, 255, 0.05))',
      edge: 'rgba(255, 255, 255, 0.34)', low: 'rgba(255, 255, 255, 0.07)',
      title: SANS, weight: '650', track: '-0.025em', art: '50%',
    },
    menu: 'center',
    background: 'pochette',
    glassHero: true,
    sleeve: 'plain',
    // Deezer's own accents follow the cover too.
    css: `
:root, [data-theme], .chakra-ui-dark {
  --tempo-colors-background-accent-primary-default: var(--dze-accent) !important;
  --tempo-colors-background-accent-primary-hovered: var(--dze-ink) !important;
  --tempo-colors-background-accent-primary-pressed: var(--dze-accent) !important;
  --tempo-colors-text-neutral-primary-selected: var(--dze-accent) !important;
  --tempo-colors-text-accent-primary-default: var(--dze-accent) !important;
  --tempo-colors-icon-neutral-primary-selected: var(--dze-accent) !important;
  --tempo-colors-icon-neutral-secondary-selected: var(--dze-accent) !important;
}`,
  },
  'vice-city-complet': {
    palette: { bg: '#06040F', bg2: '#22103A', text: '#F9EFFC', text2: '#C9B2D8', accent: '#FF4FA3', accent2: '#2CD9F0' },
    tokens: {
      base: '#06040f', ink: '#f9effc', soft: '#c9b2d8', accent: '#ff4fa3', on: '#1b0413',
      glass: 'rgba(38, 16, 60, 0.42)', edge: 'rgba(255, 170, 220, 0.34)', low: 'rgba(70, 210, 240, 0.16)',
      title: "Bahnschrift, 'Segoe UI Variable Display', sans-serif", weight: '600', track: '-0.015em', art: '50%',
      bar: 'inset 0 1.5px 0 #ff5cab, inset 0 0 0 1px var(--dze-low), 0 0 34px rgba(255, 61, 154, 0.16), 0 18px 44px rgba(0, 0, 0, 0.5)',
    },
    menu: 'left',
    background: 'vice-city',
    glassHero: false,
    sleeve: 'record',
    css: `
#page_content :is(h1, [data-testid='masthead'] h2) { font-style: italic; font-stretch: 80%; }`,
  },
  'foret-de-minuit-complet': {
    palette: { bg: '#06100D', bg2: '#1A2F29', text: '#E9F1EA', text2: '#A9C4B7', accent: '#DCEB7E', accent2: '#8FB8A8' },
    tokens: {
      base: '#06100d', ink: '#e9f1ea', soft: '#a9c4b7', accent: '#dceb7e', on: '#141b08',
      glass: 'rgba(28, 54, 46, 0.42)', edge: 'rgba(206, 226, 205, 0.3)', low: 'rgba(150, 190, 170, 0.1)',
      title: "'Sitka Display', 'Sitka Text', Constantia, serif", weight: '500', track: '-0.015em', art: '18px',
    },
    menu: 'rail',
    background: 'foret-de-minuit',
    glassHero: false,
    sleeve: 'plain',
    // The progress thumb is a firefly.
    css: `
#page_player .slider-track-active::after {
  width: 10px; height: 10px; top: -3px; right: -5px;
  background: var(--dze-accent);
  box-shadow: 0 0 14px 4px rgba(220, 235, 126, 0.55);
}`,
  },
};

export const tokensCss = ({ tokens }: Look) =>
  `:root {${Object.entries(tokens)
    .map(([name, value]) => `--dze-${name}:${value};`)
    .join('')}}`;
