import { ViewWindow } from '../types';
import { openSettingsPanel } from '../settings_panel/settings_panel';
import { favorite, isFavorite } from './favorite';
import { setPlayingFlag } from './playing_state';

// Deezer doesn't always fire its events (track changes inside Mixes, some
// skips, seeks): every few seconds, compare the player with what was last
// reported and resend what changed. A handful of getters, no DOM access.
const WATCH_INTERVAL = 2_000;
// Position jump (seek) beyond what elapsed time explains, in seconds.
const SEEK_TOLERANCE = 3;

const watchPlayer = (viewWindow: ViewWindow) => {
  let lastId = '';
  let lastPlaying = false;
  let lastPosition = 0;
  let lastCheck = Date.now();

  setInterval(() => {
    const player = viewWindow.dzPlayer;
    const song = player.getCurrentSong();
    if (song === null || song === undefined) return;
    const id = 'SNG_ID' in song ? song.SNG_ID : song.EPISODE_ID;
    const playing = player.isPlaying();
    const position = player.getPosition();
    const now = Date.now();
    const expected =
      lastPosition + (lastPlaying ? (now - lastCheck) / 1_000 : 0);

    const trackChanged = id !== lastId;
    const statusChanged = playing !== lastPlaying;
    const seeked = Math.abs(position - expected) > SEEK_TOLERANCE;

    if (trackChanged || statusChanged || seeked) {
      viewWindow.view.mprisAPI.sendPosition(position);
      viewWindow.view.mprisAPI.sendStatus(playing);
      if (trackChanged) viewWindow.view.mprisAPI.sendSong(song);
      setPlayingFlag(playing);
    }

    lastId = id;
    lastPlaying = playing;
    lastPosition = position;
    lastCheck = now;
  }, WATCH_INTERVAL);
};

// The menu next to the clock says what a click will do.
const STATE_INTERVAL = 500;

const watchState = (viewWindow: ViewWindow) => {
  let shown = '';
  setInterval(() => {
    const state = {
      favorite: isFavorite(),
      muted: viewWindow.dzPlayer.isMuted(),
    };
    const text = JSON.stringify(state);
    if (text === shown) return;
    shown = text;
    viewWindow.view.trayAPI.sendState(state);
  }, STATE_INTERVAL);
};

export const initializeMpris = () => {
  const viewWindow: ViewWindow = window as ViewWindow;
  watchPlayer(viewWindow);
  watchState(viewWindow);
  if (typeof viewWindow.Events !== 'undefined') {
    viewWindow.Events.subscribe(viewWindow.Events.player.playerReady, () => {
      viewWindow.view.mprisAPI.sendPosition(viewWindow.dzPlayer.getPosition());
      viewWindow.view.mprisAPI.sendSong(viewWindow.dzPlayer.getCurrentSong());
    });
    viewWindow.Events.subscribe(
      viewWindow.Events.player.updateCurrentTrack,
      () => {
        viewWindow.view.mprisAPI.sendPosition(
          viewWindow.dzPlayer.getPosition()
        );
        viewWindow.view.mprisAPI.sendSong(viewWindow.dzPlayer.getCurrentSong());
      }
    );
    viewWindow.Events.subscribe(viewWindow.Events.player.trackChange, () => {
      viewWindow.view.mprisAPI.sendPosition(viewWindow.dzPlayer.getPosition());
      viewWindow.view.mprisAPI.sendSong(viewWindow.dzPlayer.getCurrentSong());
    });
    viewWindow.Events.subscribe(viewWindow.Events.player.playing, () => {
      viewWindow.view.mprisAPI.sendStatus(viewWindow.dzPlayer.isPlaying());
      viewWindow.view.mprisAPI.sendPosition(viewWindow.dzPlayer.getPosition());
      viewWindow.view.mprisAPI.sendSong(viewWindow.dzPlayer.getCurrentSong());
    });
    // Pause / resume don't always fire `playing`: keep Discord and MPRIS in sync.
    viewWindow.Events.subscribe(viewWindow.Events.player.paused, () => {
      viewWindow.view.mprisAPI.sendPosition(viewWindow.dzPlayer.getPosition());
      viewWindow.view.mprisAPI.sendStatus(false);
    });
    viewWindow.Events.subscribe(viewWindow.Events.player.resume, () => {
      viewWindow.view.mprisAPI.sendPosition(viewWindow.dzPlayer.getPosition());
      viewWindow.view.mprisAPI.sendStatus(true);
    });
    viewWindow.Events.subscribe(viewWindow.Events.player.volume_changed, () => {
      viewWindow.view.mprisAPI.sendVolume(viewWindow.dzPlayer.getVolume());
    });
    viewWindow.Events.subscribe(
      viewWindow.Events.player.shuffle_changed,
      () => {
        viewWindow.view.mprisAPI.sendShuffle(viewWindow.dzPlayer.isShuffle());
      }
    );
    viewWindow.Events.subscribe(viewWindow.Events.player.repeat_changed, () => {
      viewWindow.view.mprisAPI.sendRepeat(viewWindow.dzPlayer.getRepeat());
    });
  }

  viewWindow.view.mprisAPI.onPlay(() => viewWindow.dzPlayer.control.play());
  viewWindow.view.mprisAPI.onPause(() => viewWindow.dzPlayer.control.pause());
  viewWindow.view.mprisAPI.onStop(() => viewWindow.dzPlayer.control.pause());
  viewWindow.view.mprisAPI.onToggleStatus(() =>
    viewWindow.dzPlayer.control.togglePause()
  );
  viewWindow.view.mprisAPI.onNextSong(() =>
    viewWindow.dzPlayer.control.nextSong()
  );
  viewWindow.view.mprisAPI.onPrevSong(() =>
    viewWindow.dzPlayer.control.prevSong()
  );
  viewWindow.view.mprisAPI.onSetVolume((volume) =>
    viewWindow.dzPlayer.control.setVolume(volume)
  );
  viewWindow.view.mprisAPI.onSetRepeat((repeat) =>
    viewWindow.dzPlayer.control.setRepeat(repeat)
  );
  viewWindow.view.mprisAPI.onSetShuffle((shuffle) => {
    viewWindow.dzPlayer.control.setShuffle(shuffle);
  });
  viewWindow.view.mprisAPI.onSetSeek((position, move) => {
    const currentSong = viewWindow.dzPlayer.getCurrentSong();
    if (currentSong) {
      if (move) {
        viewWindow.dzPlayer.control.seek(
          viewWindow.dzPlayer.getPosition() / parseFloat(currentSong.DURATION) +
            position
        );
      } else {
        viewWindow.dzPlayer.control.seek(position);
      }
    }
  });

  viewWindow.view.trayAPI.onAddVolume((volume) => {
    viewWindow.dzPlayer.control.setVolume(
      viewWindow.dzPlayer.getVolume() + volume
    );
  });
  viewWindow.view.trayAPI.favorite(() => favorite());
  viewWindow.view.trayAPI.onSettings(() => openSettingsPanel());
  viewWindow.view.trayAPI.onMute(() =>
    viewWindow.dzPlayer.control.mute(!viewWindow.dzPlayer.isMuted())
  );
};
