import {
  trayAPI,
  mprisAPI,
  settingsAPI,
  themesAPI,
  zoomAPI,
  healthAPI,
  shortcutsAPI,
  discordAPI,
  deemixAPI,
} from '../bridge';

declare global {
  interface Window {
    view: {
      healthAPI: typeof healthAPI;
      settingsAPI: typeof settingsAPI;
      mprisAPI: typeof mprisAPI;
      trayAPI: typeof trayAPI;
      themesAPI: typeof themesAPI;
      zoomAPI: typeof zoomAPI;
      shortcutsAPI: typeof shortcutsAPI;
      discordAPI: typeof discordAPI;
      deemixAPI: typeof deemixAPI;
    };
  }
}
