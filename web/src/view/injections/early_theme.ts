import { Settings } from '../../common/types/settings';
import { backdropOf, showScene } from '../complete/scene';
import { STYLE_ID, buildTheme, markRoot, pictureOf } from './custom_theme';

// Applies the built-in theme as soon as the page exists, from the shell's
// initialization script. The regular injection (custom_theme.ts) only runs once Deezer has
// loaded and logged in, seconds later; it then takes over the same <style>.

const whenRootExists = () =>
  new Promise<HTMLElement>((resolve) => {
    if (document.documentElement !== null) {
      resolve(document.documentElement);
      return;
    }
    const observer = new MutationObserver(() => {
      if (document.documentElement === null) return;
      observer.disconnect();
      resolve(document.documentElement);
    });
    observer.observe(document, { childList: true });
  });

export const applyEarlyTheme = async (settings: Settings) => {
  const { theme, background } = settings;
  const root = await whenRootExists();
  if (theme === 'deezer' || document.getElementById(STYLE_ID) !== null) return;

  const backdrop = backdropOf(theme, background, window.view.themesAPI);
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = buildTheme(theme, backdrop, null);
  root.appendChild(style);
  markRoot(root, settings);
  showScene(backdrop);

  // The picture is a few MB: colours first, picture when it is ready.
  const picture = await pictureOf(theme, backdrop);
  const stillOurs =
    style.isConnected &&
    style.parentElement !== document.head &&
    root.dataset.enhancedTheme === theme;
  if (!stillOurs) return;
  if (backdrop !== null) showScene(backdrop, picture);
  else if (picture !== null) style.textContent = buildTheme(theme, null, picture);
};
