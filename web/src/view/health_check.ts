import { ViewWindow } from './types';

// The app relies on Deezer's internal objects (window.Events, dzPlayer,
// dataLayer). Deezer can rename them at any time, which used to break
// features silently. This check lists what is missing, in the page console
// and in the app's log (through the main process).

const PLAYER_EVENTS = [
  'playerReady',
  'playing',
  'paused',
  'resume',
  'trackChange',
  'updateCurrentTrack',
  'volume_changed',
  'shuffle_changed',
  'repeat_changed',
] as const;

const PLAYER_METHODS = [
  'getCurrentSong',
  'getPosition',
  'getVolume',
  'getRepeat',
  'getPlayerType',
  'isPlaying',
  'isShuffle',
  'isMuted',
] as const;

const CONTROL_METHODS = [
  'play',
  'pause',
  'togglePause',
  'nextSong',
  'prevSong',
  'seek',
  'setVolume',
  'setRepeat',
  'setShuffle',
  'mute',
] as const;

const report = (problems: string[]) => {
  if (problems.length === 0) return;
  const message = `Deezer changed its internals, some features may not work: ${problems.join('; ')}`;
  // eslint-disable-next-line no-console
  console.warn(`[Deezer Enhanced] ${message}`);
  window.view.healthAPI.report(message);
};

export const checkDeezerInternals = () => {
  const w = window as ViewWindow;
  const problems: string[] = [];

  if (typeof w.Events === 'undefined') {
    problems.push(
      'window.Events missing (Discord RPC, MPRIS, notifications disabled)'
    );
  } else {
    if (typeof w.Events.subscribe !== 'function') {
      problems.push('Events.subscribe is not a function');
    }
    const player = (w.Events.player ?? {}) as Record<string, unknown>;
    const missing = PLAYER_EVENTS.filter((e) => typeof player[e] !== 'string');
    if (missing.length > 0) {
      problems.push(`Events.player missing: ${missing.join(', ')}`);
    }
  }

  if (typeof w.dzPlayer === 'undefined') {
    problems.push('window.dzPlayer missing (player controls disabled)');
  } else {
    const player = w.dzPlayer as unknown as Record<string, unknown>;
    const missing = PLAYER_METHODS.filter(
      (m) => typeof player[m] !== 'function'
    );
    if (missing.length > 0) {
      problems.push(`dzPlayer missing: ${missing.join(', ')}`);
    }
    const control = (player.control ?? {}) as Record<string, unknown>;
    const missingControls = CONTROL_METHODS.filter(
      (m) => typeof control[m] !== 'function'
    );
    if (missingControls.length > 0) {
      problems.push(`dzPlayer.control missing: ${missingControls.join(', ')}`);
    }
  }

  report(problems);
};

// The login detection polls dataLayer forever; say so if it never shows up.
export const reportMissingDataLayer = () => {
  const w = window as ViewWindow;
  if (typeof w.dataLayer === 'undefined' || w.dataLayer.length === 0) {
    report([
      'window.dataLayer missing or empty: login not detected, app features not started',
    ]);
  } else if (typeof w.dataLayer[0].deezer_user_id === 'undefined') {
    report([
      'dataLayer[0].deezer_user_id missing: login not detected, app features not started',
    ]);
  }
  // deezer_user_id === 0 simply means "not logged in yet": not a problem.
};
