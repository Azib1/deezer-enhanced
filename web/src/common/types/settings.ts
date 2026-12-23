export const THEMES = {
  deezer: 'Deezer (default)',
  'nuit-urbaine': 'Nuit urbaine',
  'foret-de-minuit': 'Forêt de minuit',
  'studio-1974': 'Studio 1974',
  'aurore-boreale': 'Aurore boréale',
  'vice-city': 'Vice City',
  'vice-city-complet': 'Vice City complet',
  'verre-neutre': 'Verre neutre',
  'verre-teinte': 'Verre teinté',
  'foret-de-minuit-complet': 'Forêt de minuit complet',
} as const;

export type ThemeId = keyof typeof THEMES;

// Place of the menu in the complete themes. 'auto': the one of the theme.
export type MenuLayout = 'auto' | 'column' | 'center' | 'left' | 'rail';

// 'auto': the one of the theme. 'neutre' and 'pochette' are soft colours,
// 'image' is the user's own picture, the others are pictures of the themes.
export type Background =
  | 'auto'
  | 'neutre'
  | 'pochette'
  | 'nuit-urbaine'
  | 'foret-de-minuit'
  | 'studio-1974'
  | 'aurore-boreale'
  | 'vice-city'
  | 'image';

// Global keyboard shortcuts, as Electron accelerators ('' = not set).
export const SHORTCUT_ACTIONS = {
  playPause: 'Play / Pause',
  next: 'Next track',
  previous: 'Previous track',
  volumeUp: 'Volume up',
  volumeDown: 'Volume down',
  mute: 'Mute',
  favorite: 'Favorite / Unfavorite',
  showHide: 'Show / Hide window',
} as const;

export type ShortcutAction = keyof typeof SHORTCUT_ACTIONS;
export type Shortcuts = Record<ShortcutAction, string>;
export type ShortcutStatus = 'ok' | 'failed' | 'none';

export const DEFAULT_SHORTCUTS: Shortcuts = {
  playPause: 'MediaPlayPause',
  next: 'MediaNextTrack',
  previous: 'MediaPreviousTrack',
  volumeUp: '',
  volumeDown: '',
  mute: '',
  favorite: '',
  showHide: '',
};

export interface Settings {
  enableTray: boolean;
  closeToTray: boolean;
  startInTray: boolean;
  enableNotifications: boolean;
  deemixIntegration: boolean;
  volumePower: number;
  discordRPC: boolean;
  adblock: boolean;
  theme: ThemeId;
  menuLayout: MenuLayout;
  background: Background;
  solidGlass: boolean;
  reduceMotion: boolean;
  shortcuts: Shortcuts;
}

export const DEFAULT_SETTINGS: Settings = {
  enableTray: false,
  closeToTray: false,
  startInTray: false,
  enableNotifications: false,
  deemixIntegration: false,
  volumePower: 4,
  discordRPC: false,
  adblock: false,
  theme: 'deezer',
  menuLayout: 'auto',
  background: 'auto',
  solidGlass: false,
  reduceMotion: false,
  shortcuts: DEFAULT_SHORTCUTS,
};

type Setter<T extends keyof Settings> = (newValue: Settings[T]) => void;

export type Setters = {
  [K in keyof Settings]: Setter<K>;
};
