import { Palette, PLAYING, baseTheme, grain, mix, rgba } from './palette';

// Vice City: a Miami-style beach boulevard at night, palm silhouettes, a
// sunset that has almost faded, pink and cyan neon signs reflected on wet
// asphalt. Kept very dark: the neon is only a thin line and a glow, never a
// large bright surface. Background: assets/themes/vice-city.webp.
const P: Palette = {
  bg: '#0A0616', // night, almost black violet
  bg2: '#22103A', // dusk purple, panels and menus
  text: '#F6ECFF', // warm white, slightly pink
  text2: '#BFA3D6', // lavender
  accent: '#FF3D9A', // neon pink
  accent2: '#2CD9F0', // neon cyan
};
const SUNSET = '#FF8A3D';

// Grooves of a record (same as Studio 1974): rings where the cover is a bit
// see-through so the dark disc shows, and a spindle hole in the middle.
const GROOVES = `radial-gradient(circle,
  transparent 0 6%, #000 7% 30%,
  rgba(0, 0, 0, 0.8) 31%, #000 33% 42%,
  rgba(0, 0, 0, 0.82) 43%, #000 45% 56%,
  rgba(0, 0, 0, 0.85) 57%, #000 59% 70%,
  rgba(0, 0, 0, 0.85) 71%, #000 73%)`;

export const viceCity = (wallpaper: string | null) => `
${baseTheme(P, wallpaper)}

/* Light grain, so the flat dark panels look like a night photo. */
body::after {
  content: '';
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 2147483647;
  background-image: ${grain(0.5)};
  opacity: 0.045;
  mix-blend-mode: overlay;
}

/* Big titles: bold italic with a faint pink neon halo. */
h1 {
  font-style: italic;
  letter-spacing: -0.01em;
  text-shadow: 0 0 18px ${rgba(P.accent, 0.35)};
}

/* Player bar: dark glass under a neon tube going pink, sunset, cyan. */
#page_player > div {
  background:
    linear-gradient(90deg, transparent 2%, ${rgba(P.accent, 0.85)} 25%, ${rgba(SUNSET, 0.75)} 55%, ${rgba(P.accent2, 0.85)} 85%, transparent 98%) top / 100% 2px no-repeat,
    radial-gradient(ellipse 35% 140% at 25% 0%, ${rgba(P.accent, 0.1)}, transparent 70%),
    radial-gradient(ellipse 35% 140% at 80% 0%, ${rgba(P.accent2, 0.08)}, transparent 70%),
    linear-gradient(180deg, ${rgba(P.bg2, 0.6)}, ${rgba(P.bg, 0.92)}) !important;
  backdrop-filter: blur(22px) saturate(150%);
  box-shadow: 0 -2px 14px ${rgba(P.accent, 0.18)}, 0 -18px 48px rgba(0, 0, 0, 0.6);
}

/* Progress: a sunset, pink to orange to cyan, pinned to the window. */
.slider-track-default {
  background-color: ${rgba(P.text2, 0.16)} !important;
  border-radius: 999px;
}
.slider-track-active {
  background: linear-gradient(90deg, ${P.accent} 20%, ${SUNSET} 50%, ${P.accent2} 85%) fixed !important;
  border-radius: 999px;
  box-shadow: 0 0 10px ${rgba(P.accent, 0.45)};
}
#page_player .slider-thumb {
  background: ${P.text} !important;
  box-shadow: 0 0 0 2px ${P.accent}, 0 0 10px ${rgba(P.accent, 0.7)} !important;
}

/* Play / pause: a neon sign that flickers on, then hums while playing. */
@keyframes de-neon {
  0%, 100% { box-shadow: 0 0 0 1px ${rgba(P.accent, 0.55)}, 0 0 16px ${rgba(P.accent, 0.5)}, 0 0 32px ${rgba(P.accent2, 0.18)}; }
  50% { box-shadow: 0 0 0 1px ${rgba(P.accent, 0.7)}, 0 0 24px ${rgba(P.accent, 0.65)}, 0 0 42px ${rgba(P.accent2, 0.28)}; }
}
#page_player [data-testid^='play_button'] {
  box-shadow: 0 0 0 1px ${rgba(P.accent, 0.45)}, 0 0 16px ${rgba(P.accent, 0.4)} !important;
  transition: box-shadow 0.2s, transform 0.15s;
}
#page_player [data-testid^='play_button']:hover {
  transform: scale(1.06);
}
${PLAYING} #page_player [data-testid^='play_button'] {
  animation: de-neon 2.4s ease-in-out infinite;
}

/* The current cover becomes a record: round, grooved, with a neon ring
   (pink on one side, cyan on the other), spinning while the music plays. */
@keyframes de-spin {
  to { transform: rotate(360deg); }
}
#page_player [data-testid='item_cover'] {
  border-radius: 50% !important;
  overflow: hidden;
  background: #07040F;
  box-shadow:
    0 0 0 2px #07040F,
    0 0 0 3px ${rgba(mix(P.accent, P.accent2, 0.5), 0.5)},
    -4px 0 12px ${rgba(P.accent, 0.4)},
    4px 0 12px ${rgba(P.accent2, 0.35)};
  animation: de-spin 6s linear infinite;
  animation-play-state: paused;
}
#page_player [data-testid='item_cover'] img {
  -webkit-mask-image: ${GROOVES};
  mask-image: ${GROOVES};
}
${PLAYING} #page_player [data-testid='item_cover'] {
  animation-play-state: running;
}

@media (prefers-reduced-motion: reduce) {
  #page_player [data-testid='item_cover'],
  ${PLAYING} #page_player [data-testid='item_cover'],
  ${PLAYING} #page_player [data-testid^='play_button'] {
    animation: none;
  }
}
`;
