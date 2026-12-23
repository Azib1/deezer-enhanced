import { Song } from '../../common/types/deezer';
import { favorite, isFavorite } from '../injections/favorite';
import { ViewWindow } from '../types';
import { activeLook } from './active';
import { startFlow, takeWanted } from './flow_start';
import { css } from './flow_style';
import { refract } from './lens';

// Full screen player for Flow: drag the cover to the left for the next track,
// to the right to add it to the favourites.
//
// Everything goes through Deezer's own player, so its rules stay in force:
// seeking in Flow needs Premium (canSeek), and skips can be limited.

const HOST_ID = 'dze-flow';
const COVER_URL = 'https://cdn-images.dzcdn.net/images/cover/';
const WATCH_INTERVAL = 1000;
const REFRESH_INTERVAL = 250;
const SWIPE_DISTANCE = 110;
const NEXT_TIMEOUT = 2500;

const ICONS = {
  heart: '<path d="M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 7.500 2.600C19.500 15.400 12 20 12 20z"/>',
  play: '<path d="M7 4.500v15l13-7.500z"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  next: '<path d="M5 5v14l10-7z"/><path d="M18 5v14" stroke-width="2.6"/>',
  tune: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
};
const icon = (paths: string, full = false) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"${full ? ' class="full"' : ''}>${paths}</svg>`;

const player = () => (window as ViewWindow).dzPlayer;

const currentSong = (): Song | null => {
  const song = player().getCurrentSong();
  return song && 'SNG_ID' in song ? song : null;
};

// Deezer names Flow 'user', and its moods 'multi_flow'.
const isFlow = () =>
  player().isRadio() &&
  ['user', 'multi_flow'].includes(player().getRadioType() as string);

const clock = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const albumLink = (song: Song) =>
  document.querySelector<HTMLAnchorElement>(
    `#page_player a[href*="/album/${song.ALB_ID}"]`
  );

let closeScreen: (() => void) | null = null;

export const isFlowOpen = () => closeScreen !== null;
export const closeFlow = () => closeScreen?.();

const coverOf = (song: Song) =>
  `url("${COVER_URL}${encodeURIComponent(song.ALB_PICTURE)}/500x500.jpg")`;

const tuneButton = () =>
  document.querySelector<HTMLElement>('#page_player [data-testid="tune_flow_button"]');

const openScreen = () => {
  const look = activeLook();
  if (look === null || closeScreen !== null) return;

  const host = document.createElement('div');
  host.id = HOST_ID;
  const root = host.attachShadow({ mode: 'open' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  root.adoptedStyleSheets = [sheet];
  root.innerHTML = `<main class="screen" aria-label="Flow" data-sleeve="${look.sleeve}">
    <div class="corner">
      <button class="round tune" aria-label="Customiser ce mood" title="Customiser ce mood">${icon(ICONS.tune)}</button>
      <button class="round close" aria-label="Fermer l’écran Flow" title="Fermer">${icon(ICONS.close)}</button>
    </div>
    <div class="stage">
      <div class="deck" tabindex="0" role="group" aria-label="Pochette : flèche gauche pour le titre suivant, flèche droite pour les coups de cœur">
        <div class="behind"></div>
        <div class="card"><div class="disc"></div><div class="cover"></div><div class="hint"></div></div>
      </div>
      <h1 class="title"></h1>
      <p class="artist"></p>
      <div class="time"><span class="elapsed"></span><div class="bar"><i></i></div><span class="total"></span></div>
      <p class="lock">${icon(ICONS.lock)}Dans le Flow, avancer dans un titre est réservé à Deezer Premium</p>
      <div class="actions">
        <button class="round like" aria-label="Ajouter aux coups de cœur">${icon(ICONS.heart)}</button>
        <button class="round play"></button>
        <button class="round next" aria-label="Titre suivant">${icon(ICONS.next, true)}</button>
        <button class="album">Ouvrir l’album</button>
      </div>
    </div>
    <p class="message" role="status"></p>
  </main>`;

  const $ = <T extends HTMLElement>(selector: string) =>
    root.querySelector<T>(selector)!;
  const screen = $('.screen');
  const deck = $('.deck');
  const card = $('.card');
  const hint = $('.hint');
  const bar = $('.bar');
  const like = $('.like');
  const play = $('.play');
  const album = $('.album');
  const message = $('.message');

  let messageTimer: number | undefined;
  const say = (text: string) => {
    message.textContent = text;
    clearTimeout(messageTimer);
    messageTimer = window.setTimeout(() => {
      message.textContent = '';
    }, 4000);
  };

  const moveCard = (x: number, held: boolean) => {
    card.classList.toggle('held', held);
    card.style.transform = x === 0 ? '' : `translateX(${x}px) rotate(${x / 28}deg)`;
    hint.textContent = x < 0 ? 'Titre suivant' : 'Coup de cœur';
    hint.style.opacity = String(Math.min(1, Math.abs(x) / SWIPE_DISTANCE));
  };

  let shownId = '';
  let nextTimer: number | undefined;

  const refresh = () => {
    const song = currentSong();
    if (song === null) return;

    if (song.SNG_ID !== shownId) {
      shownId = song.SNG_ID;
      clearTimeout(nextTimer);
      $('.title').textContent = song.SNG_TITLE;
      $('.artist').textContent =
        song.ARTISTS?.map((artist) => artist.ART_NAME).join(', ') ??
        song.ART_NAME;
      $('.cover').style.backgroundImage = coverOf(song);
      moveCard(0, false);
    }

    const following = player().getNextSong?.();
    const behind =
      following && 'ALB_PICTURE' in following ? coverOf(following) : '';
    const back = $('.behind');
    back.hidden = behind === '';
    if (back.dataset.picture !== behind) {
      back.dataset.picture = behind;
      back.style.backgroundImage = behind;
    }
    $('.tune').hidden = tuneButton() === null;

    const duration = Number(song.DURATION) || 0;
    const position = player().getPosition();
    $('.elapsed').textContent = clock(position);
    $('.total').textContent = clock(duration);
    $('.bar i').style.width = `${duration > 0 ? Math.min(100, (position / duration) * 100) : 0}%`;

    const canSeek = player().control.canSeek();
    bar.classList.toggle('open', canSeek);
    $('.lock').hidden = canSeek;

    const playing = player().isPlaying();
    if (play.dataset.playing !== String(playing)) {
      play.dataset.playing = String(playing);
      play.innerHTML = playing ? icon(ICONS.pause) : icon(ICONS.play, true);
      play.setAttribute('aria-label', playing ? 'Pause' : 'Lecture');
      screen.classList.toggle('playing', playing);
    }

    const liked = isFavorite();
    like.classList.toggle('liked', liked);
    like.setAttribute('aria-pressed', String(liked));
    album.hidden = albumLink(song) === null;
  };

  const next = () => {
    moveCard(-Math.max(400, window.innerWidth * 0.4), false);
    player().control.nextSong();
    clearTimeout(nextTimer);
    nextTimer = window.setTimeout(() => {
      moveCard(0, false);
      say('Deezer n’a pas changé de titre. Réessaie dans un moment.');
    }, NEXT_TIMEOUT);
  };

  const addToFavourites = () => {
    moveCard(0, false);
    if (isFavorite()) {
      say('Déjà dans tes coups de cœur');
    } else {
      favorite();
      say('Ajouté à tes coups de cœur');
    }
  };

  let startX: number | null = null;
  deck.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    startX = event.clientX;
    deck.setPointerCapture(event.pointerId);
  });
  deck.addEventListener('pointermove', (event) => {
    if (startX !== null) moveCard(event.clientX - startX, true);
  });
  const release = (event: PointerEvent) => {
    if (startX === null) return;
    const x = event.type === 'pointercancel' ? 0 : event.clientX - startX;
    startX = null;
    if (x < -SWIPE_DISTANCE) next();
    else if (x > SWIPE_DISTANCE) addToFavourites();
    else moveCard(0, false);
  };
  deck.addEventListener('pointerup', release);
  deck.addEventListener('pointercancel', release);

  let wheel = 0;
  let wheelDone = false;
  let wheelTimer: number | undefined;
  screen.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => {
        wheel = 0;
        wheelDone = false;
      }, 180);
      wheel += event.deltaX;
      if (wheelDone || Math.abs(wheel) < SWIPE_DISTANCE) return;
      wheelDone = true;
      if (wheel > 0) next();
      else addToFavourites();
    },
    { passive: false }
  );

  bar.addEventListener('click', (event) => {
    if (!player().control.canSeek()) return;
    const { left, width } = bar.getBoundingClientRect();
    player().control.seek(Math.min(1, Math.max(0, (event.clientX - left) / width)));
  });

  const opener = document.activeElement as HTMLElement | null;
  const onKeyDown = (event: KeyboardEvent) => {
    // The settings can be open on top.
    if (document.getElementById('dze-settings-panel') !== null) return;
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const actions: Record<string, () => void> = {
      Escape: () => closeScreen?.(),
      ArrowLeft: next,
      ArrowRight: addToFavourites,
    };
    // Space keeps pressing the focused button, if any.
    if (!(root.activeElement instanceof HTMLButtonElement)) {
      actions[' '] = () => player().control.togglePause();
    }
    const action = actions[event.key];
    if (action === undefined) {
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) action();
  };
  window.addEventListener('keydown', onKeyDown, true);

  const timer = window.setInterval(() => {
    const now = activeLook();
    if (now === null || !isFlow()) {
      closeScreen?.();
      return;
    }
    screen.dataset.sleeve = now.sleeve;
    refresh();
  }, REFRESH_INTERVAL);

  closeScreen = () => {
    closeScreen = null;
    clearInterval(timer);
    stopLens();
    delete document.documentElement.dataset.enhancedFlow;
    clearTimeout(nextTimer);
    clearTimeout(messageTimer);
    window.removeEventListener('keydown', onKeyDown, true);
    host.remove();
    opener?.focus();
  };

  $('.close').addEventListener('click', () => closeScreen?.());
  $('.tune').addEventListener('click', () => {
    closeScreen?.();
    tuneButton()?.click();
  });
  like.addEventListener('click', () => {
    if (isFavorite()) favorite();
    else addToFavourites();
  });
  play.addEventListener('click', () => player().control.togglePause());
  $('.next').addEventListener('click', next);
  album.addEventListener('click', () => {
    const song = currentSong();
    const link = song && albumLink(song);
    closeScreen?.();
    // Deezer's own link: the page changes without stopping the music.
    link?.click();
  });

  document.body.appendChild(host);
  document.documentElement.dataset.enhancedFlow = '';
  const stopLens = refract($('.actions'));
  refresh();
  // Ready for the arrow keys, without the ring meant for keyboard users.
  deck.focus({ focusVisible: false } as FocusOptions);
};

/** Shows Flow, starting it first if something else is playing. */
export const openFlow = () => {
  if (isFlow()) openScreen();
  else startFlow('default');
};

export const initializeFlowScreen = () => {
  // Opens when Flow starts, not when the app starts on a paused Flow.
  let wasFlow = isFlow();
  setInterval(() => {
    const flow = isFlow();
    if (flow && player().isPlaying() && (takeWanted() || !wasFlow)) openScreen();
    // Not playing yet: look again next time.
    if (!flow || player().isPlaying()) wasFlow = flow;
  }, WATCH_INTERVAL);

  // Closed by the user: the cover of the player bar brings it back.
  document.addEventListener(
    'click',
    (event) => {
      if (
        activeLook() === null ||
        !(event.target instanceof Element) ||
        event.target.closest('#page_player [data-testid="item_cover"]') === null ||
        !isFlow()
      ) {
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      openScreen();
    },
    true
  );
};
