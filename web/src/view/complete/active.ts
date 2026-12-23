import { ThemeId } from '../../common/types/settings';
import { Look, LOOKS } from './looks';

const currentTheme = () =>
  document.documentElement.dataset.enhancedTheme as ThemeId;

/** The complete theme in use, or null with a simple theme. */
export const activeCompleteTheme = (): ThemeId | null =>
  currentTheme() in LOOKS ? currentTheme() : null;

export const activeLook = (): Look | null => LOOKS[currentTheme()] ?? null;
