import { Setters } from '../common/types/settings';
import { setVolumePower } from './injections/volume';
import { setAppearance } from './injections/custom_theme';
import { setDeemixButton } from './injections/deemix_button';

const OnSet: Setters = {
  enableTray: () => {},
  closeToTray: () => {},
  startInTray: () => {},
  enableNotifications: () => {},
  deemixIntegration: (newValue) => setDeemixButton(newValue),
  volumePower: (newValue) => setVolumePower(newValue),
  discordRPC: () => {},
  adblock: () => {},
  shortcuts: () => {},
  theme: (theme) => setAppearance({ theme }),
  menuLayout: (menuLayout) => setAppearance({ menuLayout }),
  background: (background) => setAppearance({ background }),
  solidGlass: (solidGlass) => setAppearance({ solidGlass }),
  reduceMotion: (reduceMotion) => setAppearance({ reduceMotion }),
};

export const initializeSettings = async () => {
  const settings = await window.view.settingsAPI.getSettings();

  OnSet.enableTray(settings.enableTray);
  OnSet.closeToTray(settings.closeToTray);
  OnSet.startInTray(settings.startInTray);
  OnSet.enableNotifications(settings.enableNotifications);
  OnSet.deemixIntegration(settings.deemixIntegration);
  OnSet.volumePower(settings.volumePower);
  OnSet.discordRPC(settings.discordRPC);
  const { theme, menuLayout, background, solidGlass, reduceMotion } = settings;
  setAppearance({ theme, menuLayout, background, solidGlass, reduceMotion });

  window.view.settingsAPI.onSetProperty((key, value) => {
    OnSet[key](value);
  });
};
