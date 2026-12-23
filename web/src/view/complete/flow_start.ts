// Starts Flow by pressing Deezer's own tiles on its home page.

const START_TIMEOUT = 8000;

export const MOODS = [
  { id: 'default', label: 'Écouter' },
  { id: 'happy', label: 'Good vibes' },
  { id: 'motivation', label: 'Motivation' },
  { id: 'party', label: 'Soirée' },
  { id: 'chill', label: 'Chill' },
  { id: 'focus', label: 'Focus' },
] as const;

export type Mood = (typeof MOODS)[number]['id'];

let wanted = false;
let request = 0;

/** True once after a start asked by the user: the screen must open. */
export const takeWanted = () => {
  const was = wanted;
  wanted = false;
  return was;
};

export const startFlow = (mood: Mood) => {
  request += 1;
  const mine = request;
  const since = Date.now();
  const press = () => {
    if (mine !== request) return;
    const tile = document.querySelector(`[data-testid="flow-config-${mood}"]`);
    const button = tile?.querySelector('button') ?? null;
    if (button !== null) {
      button.click();
      wanted = true;
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else if (Date.now() - since < START_TIMEOUT) {
      // Sections load as they come into view.
      if (tile === null) window.scrollBy({ top: window.innerHeight, behavior: 'instant' });
      setTimeout(press, 250);
    }
  };
  document.querySelector<HTMLAnchorElement>('#page_topbar + div a')?.click();
  press();
};
