import { DiscordStatus } from '../../common/types/discord';
import { LOOKS } from '../complete/looks';
import { setAppearance } from '../injections/custom_theme';
import {
  Background,
  MenuLayout,
  Settings,
  ShortcutAction,
  Shortcuts,
  ShortcutStatus,
  ThemeId,
} from '../../common/types/settings';
import auroreBoreale from './previews/aurore-boreale.jpg';
import foretDeMinuit from './previews/foret-de-minuit.jpg';
import nuitUrbaine from './previews/nuit-urbaine.jpg';
import studio1974 from './previews/studio-1974.jpg';
import viceCity from './previews/vice-city.jpg';
import { inFrench, isTaken, readShortcut, SHORTCUTS } from './shortcuts';
import { colourVariables, css } from './style';

// Settings, shown over Deezer. Lives in a shadow root: neither Deezer's styles
// nor the themes can reach it, and Deezer does not see its clicks and keys.
// Only lists the options the shell already handles.

const HOST_ID = 'dze-settings-panel';

// Theme or background, name, picture, and the soft colours drawn instead.
type Card<T> = [id: T, name: string, preview: string, look?: string];

const COMPLETE_THEMES: ReadonlyArray<Card<ThemeId>> = [
  ['verre-neutre', 'Verre neutre', '', 'neutre'],
  ['verre-teinte', 'Verre teinté', '', 'pochette'],
  ['vice-city-complet', 'Vice City', viceCity],
  ['foret-de-minuit-complet', 'Forêt de minuit', foretDeMinuit],
];

const LAYOUTS: ReadonlyArray<Card<MenuLayout>> = [
  ['auto', 'Celle du thème', '', 'auto'],
  ['column', 'Colonne à gauche', ''],
  ['center', 'Barre au centre', ''],
  ['left', 'Barre à gauche', ''],
  ['rail', 'Petite colonne', ''],
];

const BACKGROUNDS: ReadonlyArray<Card<Background>> = [
  ['auto', 'Celui du thème', '', 'auto'],
  ['neutre', 'Gris bleuté', '', 'neutre'],
  ['pochette', 'Couleurs de la pochette', '', 'pochette'],
  ['vice-city', 'Vice City', viceCity],
  ['foret-de-minuit', 'Forêt de minuit', foretDeMinuit],
  ['nuit-urbaine', 'Nuit urbaine', nuitUrbaine],
  ['studio-1974', 'Studio 1974', studio1974],
  ['aurore-boreale', 'Aurore boréale', auroreBoreale],
];

const THEMES: ReadonlyArray<Card<ThemeId>> = [
  ['deezer', 'Deezer d’origine', ''],
  ['nuit-urbaine', 'Nuit urbaine', nuitUrbaine],
  ['foret-de-minuit', 'Forêt de minuit', foretDeMinuit],
  ['studio-1974', 'Studio 1974', studio1974],
  ['aurore-boreale', 'Aurore boréale', auroreBoreale],
  ['vice-city', 'Vice City', viceCity],
];

type SwitchKey =
  | 'adblock'
  | 'enableTray'
  | 'closeToTray'
  | 'startInTray'
  | 'enableNotifications'
  | 'discordRPC'
  | 'deemixIntegration'
  | 'solidGlass'
  | 'reduceMotion';
type Switch = { key: SwitchKey; label: string; help: string; needs?: SwitchKey };

const PLAYBACK: ReadonlyArray<Switch> = [
  {
    key: 'enableNotifications',
    label: 'Annoncer chaque nouveau titre',
    help: 'Une notification Windows au changement de morceau',
  },
  {
    key: 'discordRPC',
    label: 'Afficher le titre en cours sur Discord',
    // Filled in with the state of the connection.
    help: '',
  },
  {
    key: 'adblock',
    label: 'Bloquer les publicités',
    help: 'Les podcasts ne marchent pas quand c’est activé',
  },
];

const COMFORT: ReadonlyArray<Switch> = [
  {
    key: 'solidGlass',
    label: 'Verre plus opaque',
    help: 'Texte plus lisible, moins de décor visible',
  },
  {
    key: 'reduceMotion',
    label: 'Couper les animations',
    help: 'Vinyle, lucioles et effets de lueur',
  },
];

const DISCORD_TEXTS: Record<DiscordStatus, string> = {
  disabled: 'Désactivé',
  connecting: 'Connexion à Discord…',
  connected: 'Connecté à Discord',
  unavailable: 'Discord est introuvable, ouvre-le sur ce PC',
};

const APPLICATION: ReadonlyArray<Switch> = [
  {
    key: 'enableTray',
    label: 'Icône près de l’horloge',
    help: 'Pour contrôler la musique sans ouvrir l’app',
  },
  {
    key: 'closeToTray',
    label: 'Continuer la musique à la fermeture',
    help: 'La croix réduit l’app près de l’horloge',
    needs: 'enableTray',
  },
  {
    key: 'startInTray',
    label: 'Démarrer réduit',
    help: 'L’app se lance sans ouvrir sa fenêtre',
    needs: 'enableTray',
  },
  {
    key: 'deemixIntegration',
    label: 'Bouton de téléchargement Deemix',
    help: 'Deemix doit être installé sur le PC',
  },
];

const VOLUME_CHOICES: ReadonlyArray<[number, string]> = [
  [0, 'Aucun'],
  [2, 'Léger'],
  [4, 'Fort'],
];

const TABS: ReadonlyArray<[string, string]> = [
  [
    'Apparence',
    '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.6-2.2-.5-1.5.4-2.800 2-2.800H18a3 3 0 0 0 3-3.500C20.400 7 16.600 3 12 3z"/><circle cx="8" cy="10" r=".8"/><circle cx="13" cy="7.500" r=".8"/>',
  ],
  ['Lecture', '<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10v4"/>'],
  [
    'Application',
    '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 9.500h18"/>',
  ],
  [
    'Raccourcis',
    '<rect x="3" y="6" width="18" height="12" rx="3"/><path d="M7 10h.01M11 10h.01M15 10h.01M8 14h8"/>',
  ],
];

const icon = (paths: string) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;

const switchHtml = (settings: Settings, option: Switch) => {
  const off = option.needs !== undefined && !settings[option.needs];
  return `<div class="option${off ? ' off' : ''}">
    <div><strong>${option.label}</strong><small data-help="${option.key}">${option.help}</small></div>
    <button class="switch" role="switch" aria-label="${option.label}" data-key="${option.key}"
      aria-checked="${settings[option.key] && !off}"${off ? ' disabled' : ''}></button>
  </div>`;
};

type Gallery<T> = {
  key: 'theme' | 'menuLayout' | 'background';
  title: string;
  help: string;
  cards: ReadonlyArray<Card<T>>;
  look?: 'small' | 'small layouts';
  disabled?: boolean;
};

/** Small drawing of the screen: the menu, a cover and the player. */
const sketch = (id: string) => {
  const layout = LOOKS[id as ThemeId]?.menu ?? id;
  return ['column', 'center', 'left', 'rail'].includes(layout)
    ? `<i class="${layout}"></i><i class="cover"></i><i class="player"></i>`
    : '';
};

const gallery = <T extends string>(
  settings: Settings,
  { key, title, help, cards, look = undefined, disabled = false }: Gallery<T>
) => `
  <h3>${title}</h3>
  <p class="sub">${help}</p>
  <div class="gallery ${look ?? ''}" role="radiogroup" aria-label="${title}">${cards
    .map(
      ([id, name, preview, colours]) => `
    <button role="radio" data-key="${key}" data-value="${id}" aria-checked="${settings[key] === id}"${disabled ? ' disabled' : ''}>
      <span class="picture ${colours ?? ''}"${preview ? ` style="background-image:url(${preview})"` : ''}>${id === 'auto' ? 'Auto' : ''}${key === 'background' ? '' : sketch(id)}</span>
      <span class="name">${name}<span class="tick">${icon('<path d="M5 12.500l4.500 4.500L19 7.500"/>')}</span></span>
    </button>`
    )
    .join('')}</div>`;

// The user's own picture, once there is one.
let ownPicture: string | null = null;

const appearance = (settings: Settings) => {
  const complete = settings.theme in LOOKS;
  const plain = settings.theme === 'deezer';
  return [
    gallery(settings, {
      key: 'theme',
      title: 'Thèmes complets',
      help: 'Ils changent toute l’interface : menu, lecteur, écran Flow et gestes.',
      cards: COMPLETE_THEMES,
    }),
    gallery(settings, {
      key: 'menuLayout',
      title: 'Disposition du menu',
      help: complete
        ? 'Où se place le menu.'
        : 'Où se place le menu. Choisis d’abord un thème complet.',
      cards: LAYOUTS,
      look: 'small layouts',
      disabled: !complete,
    }),
    gallery(settings, {
      key: 'background',
      title: 'Fond',
      help: plain
        ? 'L’image derrière la page. Choisis d’abord un thème.'
        : 'L’image derrière la page.',
      cards: [
        ...BACKGROUNDS,
        ...(ownPicture === null
          ? []
          : [['image', 'Mon image', ownPicture] as Card<Background>]),
      ],
      look: 'small',
      disabled: plain,
    }),
    `<button class="reset own-picture"${plain ? ' disabled' : ''}>${ownPicture === null ? 'Utiliser une image du PC' : 'Changer mon image'}</button>`,
    gallery(settings, {
      key: 'theme',
      title: 'Thèmes simples',
      help: 'Ils gardent la mise en page de Deezer et changent les couleurs et le fond.',
      cards: THEMES,
      look: 'small',
    }),
    '<h3>Confort</h3>',
    ...COMFORT.map((option) => switchHtml(settings, option)),
  ].join('');
};

const playback = (settings: Settings) => {
  // Version 1 allowed any value: show the closest choice.
  const [closest] = VOLUME_CHOICES.reduce((a, b) =>
    Math.abs(b[0] - settings.volumePower) < Math.abs(a[0] - settings.volumePower)
      ? b
      : a
  );
  return `<h3>Lecture</h3>
    <div class="option">
      <div><strong>Réglage fin du volume</strong><small>Plus de précision quand le son est bas</small></div>
      <div class="choices" role="radiogroup" aria-label="Réglage fin du volume">${VOLUME_CHOICES.map(
        ([value, name]) =>
          `<button role="radio" data-key="volumePower" data-value="${value}" aria-checked="${value === closest}">${name}</button>`
      ).join('')}</div>
    </div>
    ${PLAYBACK.map((option) => switchHtml(settings, option)).join('')}`;
};

const application = (settings: Settings) => `<h3>Application</h3>
  ${APPLICATION.map((option) => switchHtml(settings, option)).join('')}
  <button class="reset">Rétablir les réglages d’origine</button>
  <p class="about">Deezer Enhanced 3.0, d’après le projet de duzda (licence MIT)</p>`;

type Recording = { action: ShortcutAction; hint: string };

const escapeHtml = (text: string) =>
  text.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);

const shortcuts = (settings: Settings, recording: Recording | null) => `
  <h3>Raccourcis clavier</h3>
  <p class="sub">Ils marchent même quand l’app est en arrière-plan. Clique sur un raccourci, puis appuie sur les touches. Échap annule.</p>
  ${SHORTCUTS.map(([action, label]) => {
    const saved = settings.shortcuts[action] ?? '';
    const isRecording = recording?.action === action;
    const text = isRecording
      ? recording.hint || 'Appuie sur les touches'
      : escapeHtml(inFrench(saved)) || 'Aucun';
    const look = isRecording ? ' recording' : saved ? '' : ' none';
    return `<div class="option">
      <div><strong>${label}</strong><small class="failed" data-status="${action}"></small></div>
      <button class="key${look}" data-record="${action}" aria-label="${label} : ${text}">${text}</button>
      <button class="clear" data-clear="${action}" aria-label="Effacer le raccourci : ${label}"${saved ? '' : ' disabled'}>${icon('<path d="M7 7l10 10M17 7L7 17"/>')}</button>
    </div>`;
  }).join('')}`;

const PICTURE_MAX = 2560;

const choosePicture = () =>
  new Promise<File | null>((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.addEventListener('change', () => resolve(input.files?.[0] ?? null));
    input.addEventListener('cancel', () => resolve(null));
    input.click();
  });

/** Redrawn at the size of a screen: a photo can weigh tens of MB. */
const toJpeg = async (picture: File) => {
  const bitmap = await createImageBitmap(picture);
  const scale = Math.min(1, PICTURE_MAX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.88);
};

const PANES = [appearance, playback, application, shortcuts];
const RESET_CONFIRM_DELAY = 3500;
const STATUS_INTERVAL = 2000;

export const openSettingsPanel = async () => {
  if (document.getElementById(HOST_ID) !== null) return;

  const host = document.createElement('div');
  host.id = HOST_ID;
  // Reserved right away, so that a double click does not open two panels.
  document.body.appendChild(host);

  let settings: Settings;
  try {
    settings = await window.view.settingsAPI.getSettings();
  } catch (e) {
    host.remove();
    throw e;
  }

  const root = host.attachShadow({ mode: 'open' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  root.adoptedStyleSheets = [sheet];
  root.innerHTML = `<div class="scrim">
    <div class="panel" role="dialog" aria-modal="true" aria-label="Réglages">
      <button class="close" aria-label="Fermer les réglages">${icon('<path d="M6 6l12 12M18 6L6 18"/>')}</button>
      <div class="tabs" role="tablist"><h2>Réglages</h2>${TABS.map(
        ([name, paths]) =>
          `<button role="tab" aria-label="${name}" aria-controls="pane">${icon(paths)}<span>${name}</span></button>`
      ).join('')}</div>
      <div class="pane" id="pane" role="tabpanel"><p class="error" role="alert"></p><div class="content"></div></div>
    </div>
  </div>`;

  const scrim = root.querySelector<HTMLElement>('.scrim')!;
  const content = root.querySelector<HTMLElement>('.content')!;
  const pane = root.querySelector<HTMLElement>('.pane')!;
  const error = root.querySelector<HTMLElement>('.error')!;
  const tabs = [...root.querySelectorAll<HTMLElement>('[role=tab]')];
  let current = 0;
  let recording: Recording | null = null;
  // undefined: not answered yet. null: the shell could not tell.
  let discord: DiscordStatus | null | undefined;
  let statuses: Partial<Record<ShortcutAction, ShortcutStatus>> = {};

  // Written in place, so that the focus stays where it is.
  const showStatus = () => {
    const help = root.querySelector('[data-help=discordRPC]');
    if (help !== null) {
      const status = settings.discordRPC ? discord : 'disabled';
      help.textContent =
        status === undefined
          ? ''
          : (status && DISCORD_TEXTS[status]) || 'État inconnu';
    }
    root.querySelectorAll<HTMLElement>('[data-status]').forEach((element) => {
      const action = element.dataset.status as ShortcutAction;
      element.textContent =
        statuses[action] === 'failed' && recording?.action !== action
          ? 'Déjà pris par une autre application'
          : '';
    });
  };

  const refreshStatus = async () => {
    [discord, statuses] = await Promise.all([
      window.view.discordAPI.getStatus().catch(() => null),
      window.view.shortcutsAPI.getStatus().catch(() => ({})),
    ]);
    showStatus();
  };

  const render = () => {
    scrim.style.cssText = colourVariables(settings.theme);
    tabs.forEach((tab, i) =>
      tab.setAttribute('aria-selected', String(i === current))
    );
    content.innerHTML = PANES[current](settings, recording);
    showStatus();
  };

  const focusShortcut = (action: ShortcutAction) =>
    root.querySelector<HTMLElement>(`[data-record="${action}"]`)?.focus();

  // Otherwise Windows keeps the keys already in use for itself. Not vital: the
  // other combinations can still be recorded when the shell refuses.
  const suspend = (value: boolean) =>
    window.view.shortcutsAPI.suspend(value).catch(() => {});

  const startRecording = (action: ShortcutAction) => {
    recording = { action, hint: '' };
    suspend(true);
    render();
    focusShortcut(action);
  };

  const cancelRecording = () => {
    if (recording === null) return;
    const { action } = recording;
    recording = null;
    suspend(false);
    render();
    focusShortcut(action);
  };

  const opener = document.activeElement as HTMLElement | null;
  const close = () => {
    // eslint-disable-next-line @typescript-eslint/no-use-before-define
    window.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('blur', cancelRecording);
    clearInterval(statusTimer);
    cancelRecording();
    host.remove();
    opener?.focus();
  };

  // Shows what the shell really saved, also when it refused the change.
  const change = async (request: Promise<Settings>) => {
    try {
      settings = await request;
      error.textContent = '';
    } catch (e) {
      error.textContent = `Ce réglage n’a pas pu être enregistré (${e}).`;
    }
    render();
    await refreshStatus();
  };

  const saveShortcut = async (action: ShortcutAction, accelerator: string) => {
    const all = Object.fromEntries(
      SHORTCUTS.map(([name]) => [name, settings.shortcuts[name] ?? ''])
    ) as Shortcuts;
    await change(
      window.view.settingsAPI.setProperty('shortcuts', {
        ...all,
        [action]: accelerator,
      })
    );
    focusShortcut(action);
  };

  const record = async (event: KeyboardEvent, { action }: Recording) => {
    event.preventDefault();
    if (event.repeat) return;
    const reading = readShortcut(event);
    if (reading === null) return;

    if ('accelerator' in reading) {
      if (!isTaken(settings.shortcuts, action, reading.accelerator)) {
        recording = null;
        await saveShortcut(action, reading.accelerator);
        // Registered only from here on: the status before that is the old one.
        if (recording === null) await suspend(false);
        await refreshStatus();
        return;
      }
      recording = { action, hint: 'Déjà utilisé' };
    } else {
      recording = { action, hint: reading.hint };
    }
    render();
    focusShortcut(action);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // Deezer has shortcuts of its own (space, arrows).
    event.stopImmediatePropagation();
    if (recording !== null) {
      const leaves =
        event.key === 'Tab' && !event.ctrlKey && !event.altKey && !event.metaKey;
      if (event.key === 'Escape') {
        event.preventDefault();
        cancelRecording();
        return;
      }
      if (!leaves) {
        record(event, recording);
        return;
      }
      // Tab still moves to the next button.
      cancelRecording();
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'Tab') {
      const buttons = [
        ...root.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
      ];
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      const active = root.activeElement;
      if (active === null || active === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
  };
  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('blur', cancelRecording);
  const statusTimer = setInterval(refreshStatus, STATUS_INTERVAL);

  let resetArmed = false;
  scrim.addEventListener('click', async (event) => {
    event.stopPropagation();
    // Read first: leaving the recording draws the buttons again.
    const button = (event.target as Element).closest('button');
    const { record: toRecord, clear: toClear } = button?.dataset ?? {};
    const wasRecording = recording?.action;
    if (event.target !== scrim) cancelRecording();
    if (event.target === scrim) {
      close();
      return;
    }
    if (button === null) return;

    if (toRecord !== undefined) {
      // A second click on the same shortcut only stops the recording.
      if (toRecord !== wasRecording) startRecording(toRecord as ShortcutAction);
    } else if (toClear !== undefined) {
      await saveShortcut(toClear as ShortcutAction, '');
    } else if (button.matches('.close')) {
      close();
    } else if (tabs.includes(button)) {
      current = tabs.indexOf(button);
      error.textContent = '';
      render();
      pane.scrollTop = 0;
    } else if (button.matches('.own-picture')) {
      const file = await choosePicture();
      if (file === null) return;
      try {
        const picture = await toJpeg(file);
        await window.view.themesAPI.saveBackground(picture);
        ownPicture = picture;
      } catch {
        error.textContent = 'Cette image n’a pas pu être utilisée. Essaie un fichier JPG ou PNG.';
        pane.scrollTop = 0;
        return;
      }
      const same = settings.background === 'image';
      await change(window.view.settingsAPI.setProperty('background', 'image'));
      // Same setting, other picture: the shell has nothing to announce.
      if (same) await setAppearance({});
    } else if (button.matches('.reset')) {
      if (!resetArmed) {
        resetArmed = true;
        button.textContent = 'Cliquer encore pour confirmer';
        setTimeout(() => {
          resetArmed = false;
          button.textContent = 'Rétablir les réglages d’origine';
        }, RESET_CONFIRM_DELAY);
      } else {
        resetArmed = false;
        await change(window.view.settingsAPI.reset());
      }
    } else if (button.dataset.key !== undefined) {
      const { key, value } = button.dataset;
      const api = window.view.settingsAPI;
      if (key === 'theme') {
        await change(api.setProperty('theme', value as ThemeId));
      } else if (key === 'menuLayout') {
        await change(api.setProperty('menuLayout', value as MenuLayout));
      } else if (key === 'background') {
        await change(api.setProperty('background', value as Background));
      } else if (key === 'volumePower') {
        await change(api.setProperty('volumePower', Number(value)));
      } else {
        const name = key as SwitchKey;
        await change(api.setProperty(name, !settings[name]));
      }
      const selector = value === undefined ? '' : `[data-value="${value}"]`;
      root
        .querySelector<HTMLElement>(`[data-key="${key}"]${selector}`)
        ?.focus();
    }
  });

  render();
  refreshStatus();
  tabs[0].focus();
  if (ownPicture === null) {
    ownPicture = await window.view.themesAPI
      .getBackground('image')
      .catch(() => null);
    if (ownPicture !== null && current === 0) render();
  }
};
