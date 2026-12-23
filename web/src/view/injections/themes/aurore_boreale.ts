import { Palette, baseTheme, grain, rgba } from './palette';

// Aurore boréale: snowy peaks under mint and violet northern lights.
// Colours sampled from assets/themes/aurore-boreale.webp.
const P: Palette = {
  bg: '#020A17',
  bg2: '#0E2240', // glacier blue
  text: '#E8F4FF', // snow
  text2: '#9DB8D6', // frost
  accent: '#5EE6C0', // mint aurora
  accent2: '#9A6CF0', // violet aurora
};

export const auroreBoreale = (wallpaper: string | null) => `
${baseTheme(P, wallpaper)}

/* Player bar: frosted glass, with the aurora running along its top edge. */
#page_player > div {
  background:
    linear-gradient(90deg, transparent 3%, ${rgba(P.accent, 0.55)} 35%, ${rgba(P.accent2, 0.55)} 70%, transparent 97%) top / 100% 1px no-repeat,
    radial-gradient(ellipse 40% 120% at 30% 0%, ${rgba(P.accent, 0.08)}, transparent 70%),
    radial-gradient(ellipse 40% 120% at 75% 0%, ${rgba(P.accent2, 0.08)}, transparent 70%),
    ${grain(0.35)},
    linear-gradient(180deg, ${rgba(P.bg2, 0.5)}, ${rgba(P.bg, 0.85)}) !important;
  backdrop-filter: blur(26px) saturate(160%);
  box-shadow: 0 -18px 48px ${rgba(P.bg, 0.6)};
}

/* Progress: mint to violet. The gradient is pinned to the window, so the
   tip of the bar shifts from mint to violet as the track plays. */
.slider-track-default {
  background-color: ${rgba(P.text2, 0.16)} !important;
  border-radius: 999px;
}
.slider-track-active {
  background: linear-gradient(90deg, ${P.accent} 30%, ${P.accent2} 70%) fixed !important;
  border-radius: 999px;
  box-shadow: 0 0 10px ${rgba(P.accent, 0.4)};
}

/* Play / pause: a mint halo. */
#page_player [data-testid^='play_button'] {
  box-shadow: 0 0 0 1px ${rgba(P.accent, 0.4)}, 0 0 18px ${rgba(P.accent, 0.45)}, 0 0 34px ${rgba(P.accent2, 0.2)} !important;
  transition: box-shadow 0.2s, transform 0.15s;
}
#page_player [data-testid^='play_button']:hover {
  box-shadow: 0 0 0 1px ${rgba(P.accent, 0.6)}, 0 0 26px ${rgba(P.accent, 0.6)}, 0 0 44px ${rgba(P.accent2, 0.3)} !important;
  transform: scale(1.06);
}

#page_player [data-testid='item_cover'] {
  border-radius: 8px;
  box-shadow: 0 0 0 1px ${rgba(P.text, 0.15)}, 0 6px 18px rgba(0, 0, 0, 0.5);
  overflow: hidden;
}
`;
