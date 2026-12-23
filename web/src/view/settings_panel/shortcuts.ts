import { ShortcutAction, Shortcuts } from '../../common/types/settings';

// Shortcuts are saved as Electron accelerators ('Ctrl+Alt+Up'), like version 1,
// and shown in French.

export const SHORTCUTS: ReadonlyArray<[ShortcutAction, string]> = [
  ['playPause', 'Lecture ou pause'],
  ['next', 'Titre suivant'],
  ['previous', 'Titre précédent'],
  ['volumeUp', 'Monter le son'],
  ['volumeDown', 'Baisser le son'],
  ['mute', 'Couper le son'],
  ['favorite', 'Ajouter aux coups de cœur'],
  ['showHide', 'Afficher ou masquer la fenêtre'],
];

// event.code -> accelerator, for the keys that are the same on every layout.
const NAMED_KEYS: Readonly<Record<string, string>> = {
  ArrowUp: 'Up',
  ArrowDown: 'Down',
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
  Space: 'Space',
  Enter: 'Enter',
  NumpadEnter: 'Enter',
  Tab: 'Tab',
  Backspace: 'Backspace',
  Delete: 'Delete',
  Insert: 'Insert',
  Home: 'Home',
  End: 'End',
  PageUp: 'PageUp',
  PageDown: 'PageDown',
  MediaPlayPause: 'MediaPlayPause',
  MediaTrackNext: 'MediaNextTrack',
  MediaTrackPrevious: 'MediaPreviousTrack',
  MediaStop: 'MediaStop',
  AudioVolumeUp: 'VolumeUp',
  AudioVolumeDown: 'VolumeDown',
  AudioVolumeMute: 'VolumeMute',
};

const FRENCH: Readonly<Record<string, string>> = {
  Control: 'Ctrl',
  Shift: 'Maj',
  Super: 'Windows',
  Up: 'Haut',
  Down: 'Bas',
  Left: 'Gauche',
  Right: 'Droite',
  Space: 'Espace',
  Enter: 'Entrée',
  Backspace: 'Retour arrière',
  Delete: 'Suppr',
  Insert: 'Inser',
  Home: 'Début',
  End: 'Fin',
  PageUp: 'Page préc.',
  PageDown: 'Page suiv.',
  MediaPlayPause: 'Lecture / pause (touche média)',
  MediaNextTrack: 'Suivant (touche média)',
  MediaPreviousTrack: 'Précédent (touche média)',
  MediaStop: 'Arrêt (touche média)',
  VolumeUp: 'Volume + (touche média)',
  VolumeDown: 'Volume - (touche média)',
  VolumeMute: 'Muet (touche média)',
};

const MODIFIERS = ['Control', 'Alt', 'Shift', 'Meta', 'AltGraph'];

// Letters and digits come from keyCode, not from event.code: code is the place
// of the key on a US keyboard (the A of an AZERTY keyboard is 'KeyQ'), whereas
// on Windows keyCode is the virtual key, which follows the layout. Global
// shortcuts are registered with that same virtual key, so the letter printed
// on the key is the one shown, saved and listened to. event.key would not do:
// it is '&' for the 1 of an AZERTY keyboard, and '€' for Ctrl+Alt+E.
const readKey = ({ code, keyCode }: KeyboardEvent): string | undefined => {
  if ((keyCode >= 65 && keyCode <= 90) || (keyCode >= 48 && keyCode <= 57)) {
    return String.fromCharCode(keyCode);
  }
  if (keyCode >= 96 && keyCode <= 105) return `num${keyCode - 96}`;
  if (/^F([1-9]|1\d|2[0-4])$/.test(code)) return code;
  return NAMED_KEYS[code];
};

const canBeAlone = (key: string) => /^(F\d+|Media.+|Volume.+)$/.test(key);

type Reading = { accelerator: string } | { hint: string };

/** Reads a key press, or null while only modifiers are held down. */
export const readShortcut = (event: KeyboardEvent): Reading | null => {
  if (MODIFIERS.includes(event.key)) return null;

  // Windows sees AltGr as Ctrl+Alt.
  const altGr = event.getModifierState('AltGraph');
  const modifiers = [
    (event.ctrlKey || altGr) && 'Ctrl',
    (event.altKey || altGr) && 'Alt',
    event.shiftKey && 'Shift',
    event.metaKey && 'Super',
  ].filter(Boolean);

  const key = readKey(event);
  if (key === undefined) return { hint: 'Touche non prise en charge' };
  if (modifiers.length === 0 && !canBeAlone(key)) {
    return { hint: 'Ajoute Ctrl, Alt ou Maj' };
  }
  // Shift alone would take the capital letter away from every application.
  if (modifiers.join() === 'Shift' && !canBeAlone(key)) {
    return { hint: 'Ajoute Ctrl ou Alt' };
  }
  return { accelerator: [...modifiers, key].join('+') };
};

export const inFrench = (accelerator: string) =>
  accelerator
    .split('+')
    .map((part) => FRENCH[part] ?? part.replace(/^num(?=\d$)/, 'Pavé num. '))
    .join(' + ');

const normalize = (accelerator: string) =>
  accelerator.toLowerCase().replace('control', 'ctrl').split('+').sort().join('+');

export const isTaken = (
  shortcuts: Shortcuts,
  action: ShortcutAction,
  accelerator: string
) =>
  SHORTCUTS.some(
    ([other]) =>
      other !== action &&
      normalize(shortcuts[other] ?? '') === normalize(accelerator)
  );
