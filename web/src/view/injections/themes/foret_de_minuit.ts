import { Palette, PLAYING, baseTheme, rgba } from './palette';

// Forêt de minuit: fir trees in the mist, a veiled moon, fireflies.
// Colours sampled from assets/themes/foret-de-minuit.webp.
const P: Palette = {
  bg: '#08130F',
  bg2: '#1A2F29',
  text: '#E4EEE6',
  text2: '#A6C2B4',
  accent: '#DCEB7E', // firefly
  accent2: '#8FB8A8', // mist
};
const MOON = '#C9D4B0';

export const foretDeMinuit = (wallpaper: string | null) => `
${baseTheme(P, wallpaper)}

/* Player bar: the surface of a lake at night. Dark glass, the moon's
   reflection on the top edge and faint ripples. */
#page_player > div {
  background:
    linear-gradient(90deg, transparent 8%, ${rgba(MOON, 0.3)} 40%, ${rgba(MOON, 0.55)} 72%, ${rgba(MOON, 0.3)} 88%, transparent 98%) top / 100% 1px no-repeat,
    radial-gradient(ellipse 18% 140% at 78% 0%, ${rgba(MOON, 0.1)}, transparent 70%),
    repeating-linear-gradient(180deg, transparent 0 7px, ${rgba(P.text2, 0.025)} 7px 8px),
    linear-gradient(180deg, ${rgba(P.bg2, 0.55)}, ${rgba(P.bg, 0.9)}) !important;
  backdrop-filter: blur(22px) saturate(130%);
  box-shadow: 0 -18px 48px ${rgba(P.bg, 0.6)};
}

/* Progress: a thread of firefly light. */
.slider-track-default {
  background-color: ${rgba(P.text2, 0.16)} !important;
  border-radius: 999px;
}
.slider-track-active {
  background: linear-gradient(90deg, ${rgba(P.accent, 0.55)}, ${P.accent}) !important;
  border-radius: 999px;
  box-shadow: 0 0 8px ${rgba(P.accent, 0.7)}, 0 0 18px ${rgba(P.accent, 0.3)};
}

/* Play button: glows like a firefly, and breathes while music plays. */
@keyframes de-firefly {
  0%, 100% { box-shadow: 0 0 0 1px ${rgba(P.accent, 0.3)}, 0 0 10px ${rgba(P.accent, 0.25)}; }
  50% { box-shadow: 0 0 0 1px ${rgba(P.accent, 0.6)}, 0 0 26px ${rgba(P.accent, 0.6)}; }
}
#page_player [data-testid^='play_button'] {
  box-shadow: 0 0 0 1px ${rgba(P.accent, 0.35)}, 0 0 14px ${rgba(P.accent, 0.35)} !important;
  transition: transform 0.15s;
}
${PLAYING} #page_player [data-testid^='play_button'] {
  animation: de-firefly 3.2s ease-in-out infinite;
}
#page_player [data-testid^='play_button']:hover {
  transform: scale(1.06);
}

#page_player [data-testid='item_cover'] {
  border-radius: 8px;
  box-shadow: 0 0 0 1px ${rgba(P.text2, 0.18)}, 0 6px 18px rgba(0, 0, 0, 0.5);
  overflow: hidden;
}

@media (prefers-reduced-motion: reduce) {
  ${PLAYING} #page_player [data-testid^='play_button'] {
    animation: none;
  }
}
`;
