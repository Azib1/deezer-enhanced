import { boot, exposeBridge } from './bridge';
import { applyEarlyTheme } from './view/injections/early_theme';
import { initialize } from './view/initialize';
import { redirectToLogin } from './view/login_redirect';

// Entry point: the shell runs this at document start on every page it loads.
if (window.top === window && window.location.hostname === 'www.deezer.com') {
  exposeBridge();

  const settings = boot()?.settings;
  if (settings !== undefined) {
    applyEarlyTheme(settings).catch(
      (e) => {
        // Not fatal: the regular injection applies the theme later.
        // eslint-disable-next-line no-console
        console.warn('[Deezer Enhanced] Early theme failed:', e);
      }
    );
  }

  initialize();
  redirectToLogin();
}
