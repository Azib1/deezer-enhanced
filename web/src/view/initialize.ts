import { initializeCoverColours } from './complete/cover_colours';
import { initializeFlowScreen } from './complete/flow_screen';
import { initializeMenu } from './complete/menu';
import { initializeRowGestures } from './complete/row_gestures';
import { initializeSearch } from './complete/search';
import { initializeMpris } from './injections/mpris';
import { initializeOfflineBanner } from './injections/offline_banner';
import { initializePlayingState } from './injections/playing_state';
import { initializeTopbarButtons } from './injections/topbar_buttons';
import { initializeUpsells } from './injections/upsells';
import { initializeThemeSwitcher } from './injections/theme_switcher';
import { initializeVolumePower } from './injections/volume';
import { initializeVolumeScroll } from './injections/volume_scroll';
import { initializeZoom } from './injections/zoom';
import { initializeSettings } from './settings';
import { ViewWindow } from './types';
import { checkDeezerInternals, reportMissingDataLayer } from './health_check';

// The login detection polls forever; warn once if it takes this long.
const LOGIN_WARNING_DELAY = 30_000;
// dataLayer (login) shows up before Deezer's player objects: wait for them
// before hooking the player, at most this long.
const PLAYER_WAIT_DELAY = 60_000;
const PLAYER_POLL_INTERVAL = 200;

let started = false;

// One failing injection must not prevent the others from running.
const safely = (name: string, injection: () => void) => {
  try {
    injection();
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn(`[Deezer Enhanced] ${name} failed:`, e);
    window.view.healthAPI.report(
      `${name} failed: ${(e as Error)?.message ?? e}`
    );
  }
};

const isPlayerReady = () => {
  const w = window as ViewWindow;
  return (
    typeof w.Events !== 'undefined' &&
    typeof w.Events.subscribe === 'function' &&
    typeof w.dzPlayer !== 'undefined' &&
    typeof w.dzPlayer.control !== 'undefined'
  );
};

const whenPlayerReady = (callback: () => void) => {
  const since = Date.now();
  const poll = () => {
    if (isPlayerReady() || Date.now() - since > PLAYER_WAIT_DELAY) {
      callback();
    } else {
      setTimeout(poll, PLAYER_POLL_INTERVAL);
    }
  };
  poll();
};

const onStartup = () => {
  // Both the document load event and the login detection may call this.
  if (started) return;
  started = true;

  setTimeout(() => {
    safely('Offline banner', initializeOfflineBanner);
    safely('Topbar buttons', initializeTopbarButtons);
    safely('Upsells', initializeUpsells);
    safely('Theme switcher', initializeThemeSwitcher);
    safely('Zoom', initializeZoom);
    safely('Settings', initializeSettings);
    safely('Row gestures', initializeRowGestures);
    safely('Menu', initializeMenu);
    safely('Search', initializeSearch);
    safely('Cover colours', initializeCoverColours);

    whenPlayerReady(() => {
      // Reports what is still missing after the wait, if anything.
      checkDeezerInternals();
      if (!isPlayerReady()) return;
      safely('MPRIS / Discord', initializeMpris);
      safely('Playing state', initializePlayingState);
      safely('Volume power', initializeVolumePower);
      safely('Volume scroll', initializeVolumeScroll);
      safely('Flow screen', initializeFlowScreen);
    });
  }, 200);
};

export const initialize = () => {
  document.addEventListener('load', onStartup);
  const pollingSince = Date.now();
  let loginWarned = false;
  const onDeezerLogin = () => {
    const deezerWindow: ViewWindow = window as ViewWindow;
    if (
      typeof deezerWindow.dataLayer !== 'undefined' &&
      deezerWindow.dataLayer.length > 0 &&
      deezerWindow.dataLayer[0].deezer_user_id !== 0
    ) {
      onStartup();
    } else {
      if (!loginWarned && Date.now() - pollingSince > LOGIN_WARNING_DELAY) {
        loginWarned = true;
        reportMissingDataLayer();
      }
      setTimeout(onDeezerLogin, 100);
    }
  };

  setTimeout(onDeezerLogin, 100);
};
