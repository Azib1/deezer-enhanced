import { Palette, PLAYING, baseTheme, grain, mix, rgba } from './palette';

// Studio 1974: wood panels, leather, a mixing console and a turntable under
// an amber lamp. Colours sampled from assets/themes/studio-1974.webp.
const P: Palette = {
  bg: '#0F0B08',
  bg2: '#2A170C', // dark wood
  text: '#F4E6CF', // cream
  text2: '#C9A882',
  accent: '#F59E1F', // VU meter amber
  accent2: '#E56F14', // record label orange
};
const WOOD = '#54230E';
const CREAM = P.text;

// Grooves of a record: rings where the cover is a bit see-through, so the
// dark disc behind shows, and a spindle hole in the middle.
const GROOVES = `radial-gradient(circle,
  transparent 0 6%, #000 7% 30%,
  rgba(0, 0, 0, 0.8) 31%, #000 33% 42%,
  rgba(0, 0, 0, 0.82) 43%, #000 45% 56%,
  rgba(0, 0, 0, 0.85) 57%, #000 59% 70%,
  rgba(0, 0, 0, 0.85) 71%, #000 73%)`;

export const studio1974 = (wallpaper: string | null) => `
${baseTheme(P, wallpaper)}

/* Stronger film grain, like the picture. Never catches clicks. */
body::after {
  content: '';
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 2147483647;
  background-image: ${grain(0.6)};
  opacity: 0.07;
  mix-blend-mode: overlay;
}

/* Seventies serif for the big titles (fonts that ship with Windows/Office,
   Georgia everywhere else). */
h1, h2 {
  font-family: 'Bookman Old Style', 'Rockwell', Georgia, serif !important;
  letter-spacing: -0.01em;
}

/* Player bar: a wood panel under the desk lamp, with a brass edge. */
#page_player > div {
  background:
    linear-gradient(90deg, transparent 4%, ${rgba(P.accent, 0.25)} 45%, ${rgba(P.accent, 0.55)} 82%, ${rgba(P.accent, 0.2)} 97%) top / 100% 1px no-repeat,
    radial-gradient(ellipse 35% 160% at 85% 0%, ${rgba(P.accent, 0.16)}, transparent 70%),
    repeating-linear-gradient(90deg, transparent 0 23px, rgba(0, 0, 0, 0.18) 23px 24px, transparent 24px 61px, ${rgba(WOOD, 0.25)} 61px 63px),
    linear-gradient(180deg, ${rgba(mix(P.bg2, WOOD, 0.3), 0.82)}, ${rgba(P.bg, 0.95)}) !important;
  backdrop-filter: blur(16px) saturate(120%);
  box-shadow: 0 -18px 48px rgba(0, 0, 0, 0.6);
}

/* Sliders: console faders. A carved track and a cream knob. */
.slider-track-default {
  background-color: rgba(0, 0, 0, 0.55) !important;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.8), 0 1px 0 ${rgba(CREAM, 0.08)};
  border-radius: 999px;
}
.slider-track-active {
  background: linear-gradient(90deg, ${P.accent2}, ${P.accent}) !important;
  border-radius: 999px;
  box-shadow: 0 0 8px ${rgba(P.accent, 0.45)};
}
#page_player .slider-thumb {
  background: radial-gradient(circle at 35% 30%, #FFF8EA, ${CREAM} 45%, ${P.text2}) !important;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.7) !important;
}

/* Play / pause: an amber console button. */
#page_player [data-testid^='play_button'] {
  box-shadow: 0 0 0 1px ${rgba(P.accent, 0.4)}, 0 0 16px ${rgba(P.accent, 0.35)} !important;
  transition: box-shadow 0.2s, transform 0.15s;
}
#page_player [data-testid^='play_button']:hover {
  box-shadow: 0 0 0 1px ${rgba(P.accent, 0.6)}, 0 0 24px ${rgba(P.accent, 0.55)} !important;
  transform: scale(1.06);
}

/* The current cover becomes a record: round, grooved, and spinning while
   the music plays. */
@keyframes de-spin {
  to { transform: rotate(360deg); }
}
#page_player [data-testid='item_cover'] {
  border-radius: 50% !important;
  overflow: hidden;
  background: #0D0907;
  box-shadow: 0 0 0 2px #0D0907, 0 0 0 3px ${rgba(P.accent, 0.3)}, 0 6px 18px rgba(0, 0, 0, 0.6);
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

/* Small VU meter in front of the elapsed time. Out of the flow: the time has
   a fixed width, an inline meter would push it under the progress bar. */
#page_player [data-testid='elapsed_time'] {
  position: relative;
  overflow: visible !important;
}
@keyframes de-vu {
  0% { background-size: 2px 35%, 2px 80%, 2px 55%, 2px 25%; }
  20% { background-size: 2px 70%, 2px 45%, 2px 95%, 2px 50%; }
  40% { background-size: 2px 50%, 2px 100%, 2px 40%, 2px 75%; }
  60% { background-size: 2px 90%, 2px 60%, 2px 70%, 2px 35%; }
  80% { background-size: 2px 40%, 2px 85%, 2px 50%, 2px 90%; }
  100% { background-size: 2px 35%, 2px 80%, 2px 55%, 2px 25%; }
}
#page_player [data-testid='elapsed_time']::before {
  content: '';
  position: absolute;
  right: calc(100% + 6px);
  top: 50%;
  margin-top: -5px;
  width: 14px;
  height: 10px;
  pointer-events: none;
  background-image:
    linear-gradient(0deg, ${P.accent} 55%, ${P.accent2}),
    linear-gradient(0deg, ${P.accent} 55%, ${P.accent2}),
    linear-gradient(0deg, ${P.accent} 55%, ${P.accent2}),
    linear-gradient(0deg, ${P.accent} 55%, ${P.accent2});
  background-position: 0 100%, 4px 100%, 8px 100%, 12px 100%;
  background-size: 2px 20%, 2px 20%, 2px 20%, 2px 20%;
  background-repeat: no-repeat;
  opacity: 0.85;
}
${PLAYING} #page_player [data-testid='elapsed_time']::before {
  animation: de-vu 0.9s steps(1) infinite;
}

@media (prefers-reduced-motion: reduce) {
  #page_player [data-testid='item_cover'],
  ${PLAYING} #page_player [data-testid='item_cover'],
  ${PLAYING} #page_player [data-testid='elapsed_time']::before {
    animation: none;
  }
}
`;
