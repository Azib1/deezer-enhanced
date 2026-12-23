import {
  Settings,
  ShortcutAction,
  ShortcutStatus,
} from './common/types/settings';

// Link between the injected code and the Rust shell. Same window.view API as
// the Electron version (preload_view.ts), so the injections did not change.
//
// Everything goes through one Rust command, `view_call`, which only accepts
// the channels it knows: Deezer's own scripts could call it too.

type TauriInternals = {
  invoke: (command: string, args?: unknown) => Promise<unknown>;
  transformCallback: (callback: (event: { payload: unknown[] }) => void) => number;
};

type Boot = { settings: Settings };

const internals = () =>
  // eslint-disable-next-line no-underscore-dangle
  (window as unknown as { __TAURI_INTERNALS__: TauriInternals })
    .__TAURI_INTERNALS__;

/** Settings written by Rust ahead of this script, so the first paint needs no round trip. */
export const boot = () =>
  // eslint-disable-next-line no-underscore-dangle
  (window as unknown as { __DE_BOOT__?: Boot }).__DE_BOOT__;

const ipcRenderer = {
  invoke: (channel: string, ...args: unknown[]) =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    internals().invoke('view_call', { channel, args }) as Promise<any>,
  send: (channel: string, ...args: unknown[]) => {
    internals()
      .invoke('view_call', { channel, args })
      // eslint-disable-next-line no-console
      .catch((e) => console.warn(`[Deezer Enhanced] ${channel}:`, e));
  },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  on: (channel: string, callback: (event: null, ...args: any[]) => void) => {
    internals().invoke('plugin:event|listen', {
      event: channel,
      target: { kind: 'Any' },
      handler: internals().transformCallback(({ payload }) =>
        callback(null, ...payload)
      ),
    });
  },
};
import { BACKGROUNDS_GET, BACKGROUNDS_SAVE } from './common/channels/backgrounds';
import { DEEMIX_DOWNLOAD } from './common/channels/deemix';
import { DISCORD_GET_STATUS } from './common/channels/discord';
import { HEALTH_REPORT } from './common/channels/health';
import {
  MPRIS_NEXT_SONG,
  MPRIS_PAUSE,
  MPRIS_PLAY,
  MPRIS_PREV_SONG,
  MPRIS_READ_POSITION,
  MPRIS_READ_REPEAT,
  MPRIS_READ_SHUFFLE,
  MPRIS_READ_SONG,
  MPRIS_READ_STATUS,
  MPRIS_READ_VOLUME,
  MPRIS_SET_REPEAT,
  MPRIS_SET_SEEK,
  MPRIS_SET_SHUFFLE,
  MPRIS_SET_VOLUME,
  MPRIS_STOP,
  MPRIS_TOGGLE_STATUS,
} from './common/channels/mpris';
import { Repeat, Song, Episode } from './common/types/deezer';
import {
  SETTINGS_GET,
  SETTINGS_RESET,
  SETTINGS_SET_PROPERTY,
} from './common/channels/settings';
import {
  SHORTCUTS_GET_STATUS,
  SHORTCUTS_SUSPEND,
} from './common/channels/shortcuts';
import { DiscordStatus } from './common/types/discord';
import { ZoomType } from './common/types/zoom';
import {
  TRAY_MUTE,
  TRAY_ADD_VOLUME,
  TRAY_FAVORITE,
  TRAY_READ_STATE,
  TRAY_SETTINGS,
} from './common/channels/tray';
import {
  THEMES_INITIALIZE_CUSTOM_STYLE,
  THEMES_INJECT_CUSTOM_STYLE,
  THEMES_SET_STYLE,
  THEMES_GET_WALLPAPER,
} from './common/channels/themes';
import { ZOOM_SET } from './common/channels/zoom';
export const settingsAPI = {
  getSettings: (): Promise<Settings> => ipcRenderer.invoke(SETTINGS_GET),
  onSetProperty: (
    callback: <K extends keyof Settings>(key: K, value: Settings[K]) => void
  ) => {
    ipcRenderer.on(SETTINGS_SET_PROPERTY, (_, key, value) =>
      callback(key, value)
    );
  },
  /** Saved and applied by the shell, which answers with all the settings. */
  setProperty: <K extends keyof Settings>(
    key: K,
    value: Settings[K]
  ): Promise<Settings> => ipcRenderer.invoke(SETTINGS_SET_PROPERTY, key, value),
  reset: (): Promise<Settings> => ipcRenderer.invoke(SETTINGS_RESET),
};

export const shortcutsAPI = {
  getStatus: (): Promise<Record<ShortcutAction, ShortcutStatus>> =>
    ipcRenderer.invoke(SHORTCUTS_GET_STATUS),
  /** Frees the global shortcuts while a new one is recorded. */
  suspend: (value: boolean): Promise<void> =>
    ipcRenderer.invoke(SHORTCUTS_SUSPEND, value),
};

export const discordAPI = {
  getStatus: (): Promise<DiscordStatus> =>
    ipcRenderer.invoke(DISCORD_GET_STATUS),
};

export const deemixAPI = {
  download: (url: string): Promise<unknown> =>
    ipcRenderer.invoke(DEEMIX_DOWNLOAD, url),
};

export const healthAPI = {
  report: (message: string) => ipcRenderer.send(HEALTH_REPORT, message),
};

export const mprisAPI = {
  sendPosition: (position: number) =>
    ipcRenderer.send(MPRIS_READ_POSITION, position),
  sendSong: (metadata: Song | Episode | null) =>
    ipcRenderer.send(MPRIS_READ_SONG, metadata),
  sendStatus: (playing: boolean) =>
    ipcRenderer.send(MPRIS_READ_STATUS, playing),
  sendVolume: (volume: number) => ipcRenderer.send(MPRIS_READ_VOLUME, volume),
  sendShuffle: (shuffle: boolean) =>
    ipcRenderer.send(MPRIS_READ_SHUFFLE, shuffle),
  sendRepeat: (repeat: Repeat) => ipcRenderer.send(MPRIS_READ_REPEAT, repeat),
  onPlay: (callback: () => void) => {
    ipcRenderer.on(MPRIS_PLAY, () => callback());
  },
  onPause: (callback: () => void) => {
    ipcRenderer.on(MPRIS_PAUSE, () => callback());
  },
  onStop: (callback: () => void) => {
    ipcRenderer.on(MPRIS_STOP, () => callback());
  },
  onToggleStatus: (callback: () => void) => {
    ipcRenderer.on(MPRIS_TOGGLE_STATUS, () => callback());
  },
  onNextSong: (callback: () => void) => {
    ipcRenderer.on(MPRIS_NEXT_SONG, () => callback());
  },
  onPrevSong: (callback: () => void) => {
    ipcRenderer.on(MPRIS_PREV_SONG, () => callback());
  },
  onSetVolume: (callback: (volume: number) => void) => {
    ipcRenderer.on(MPRIS_SET_VOLUME, (_, volume) => callback(volume));
  },
  onSetRepeat: (callback: (repeat: Repeat) => void) => {
    ipcRenderer.on(MPRIS_SET_REPEAT, (_, repeat) => callback(repeat));
  },
  onSetShuffle: (callback: (shuffle: boolean) => void) => {
    ipcRenderer.on(MPRIS_SET_SHUFFLE, (_, shuffle) => callback(shuffle));
  },
  onSetSeek: (callback: (position: number, move: boolean) => void) => {
    ipcRenderer.on(MPRIS_SET_SEEK, (_, position, move) =>
      callback(position, move)
    );
  },
};

export const trayAPI = {
  onMute: (callback: () => void) => {
    ipcRenderer.on(TRAY_MUTE, () => callback());
  },
  onAddVolume: (callback: (volume: number) => void) => {
    ipcRenderer.on(TRAY_ADD_VOLUME, (_, volume) => callback(volume));
  },
  favorite: (callback: () => void) => {
    ipcRenderer.on(TRAY_FAVORITE, () => callback());
  },
  onSettings: (callback: () => void) => {
    ipcRenderer.on(TRAY_SETTINGS, () => callback());
  },
  /** For the labels of the menu. */
  sendState: (state: { favorite: boolean; muted: boolean }) =>
    ipcRenderer.send(TRAY_READ_STATE, state),
};

export const themesAPI = {
  setStyle: (styles: string) => ipcRenderer.send(THEMES_SET_STYLE, styles),
  onInjectCss: (callback: (styles: string) => void) => {
    ipcRenderer.on(THEMES_INJECT_CUSTOM_STYLE, (_, styles) => callback(styles));
  },
  initializeCustomCss: () => ipcRenderer.send(THEMES_INITIALIZE_CUSTOM_STYLE),
  getWallpaper: (theme: string): Promise<string | null> =>
    ipcRenderer.invoke(THEMES_GET_WALLPAPER, theme),
  getBackground: (name: string): Promise<string | null> =>
    ipcRenderer.invoke(BACKGROUNDS_GET, name),
  /** The user's own picture, as a JPEG data URL. */
  saveBackground: (picture: string): Promise<unknown> =>
    ipcRenderer.invoke(BACKGROUNDS_SAVE, picture),
};

export const zoomAPI = {
  zoom: (zoomType: ZoomType) => ipcRenderer.send(ZOOM_SET, zoomType),
};

export const exposeBridge = () => {
  window.view = {
    healthAPI,
    settingsAPI,
    mprisAPI,
    trayAPI,
    themesAPI,
    zoomAPI,
    shortcutsAPI,
    discordAPI,
    deemixAPI,
  };
};
