import { ViewWindow } from '../types';

// Mirrors the player state on <html data-enhanced-playing="true|false">, so
// the themes can animate things only while music plays (spinning record,
// VU meter, pulsing play button) in plain CSS.
export const setPlayingFlag = (playing: boolean) => {
  document.documentElement.dataset.enhancedPlaying = String(playing);
};

export const initializePlayingState = () => {
  const viewWindow: ViewWindow = window as ViewWindow;
  const set = setPlayingFlag;

  const { Events } = viewWindow;
  if (typeof Events === 'undefined') return;

  set(viewWindow.dzPlayer.isPlaying());
  Events.subscribe(Events.player.playing, () =>
    set(viewWindow.dzPlayer.isPlaying())
  );
  Events.subscribe(Events.player.paused, () => set(false));
  Events.subscribe(Events.player.resume, () => set(true));
};
