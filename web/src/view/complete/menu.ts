import { MenuLayout } from '../../common/types/settings';
import { openSettingsPanel } from '../settings_panel/settings_panel';
import { activeLook } from './active';
import { closeFlow, isFlowOpen, openFlow } from './flow_screen';
import { updateHero } from './hero';
import { MENU_ID, menuStyle } from './layout';
import { refract } from './lens';
import { closeSearch, isSearchOpen, openSearch } from './search';

// Floating menu of the complete themes, in place of Deezer's sidebar.

const CHECK_INTERVAL = 300;
// Scrolled this far, the home page is being read: the picture is blurred.
const READING_FROM = 60;

type Item = { label: string; icon: string; path?: string };

// `path`: end of the address of the matching link in Deezer's sidebar.
const ITEMS: ReadonlyArray<Item> = [
  { label: 'Accueil', path: '/', icon: '<path d="M4 11l8-7 8 7v8.500a1 1 0 0 1-1 1h-4.500V15h-5v5.500H5a1 1 0 0 1-1-1z"/>' },
  { label: 'Flow', icon: '<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10v4"/>' },
  { label: 'Explorer', path: '/channels/explore/explore-tab', icon: '<circle cx="12" cy="12" r="8.500"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>' },
  { label: 'Coups de cœur', path: '/library/loved', icon: '<path d="M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 7.500 2.600C19.500 15.400 12 20 12 20z"/>' },
  { label: 'Playlists', path: '/library/playlists', icon: '<path d="M4 7h16M4 12h16M4 17h9"/>' },
  { label: 'Rechercher', icon: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>' },
];

// ICON CREDITS: Material Icons "settings" (Apache 2.0)
const GEAR =
  '<path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.600 3.600z"/>';

const icon = (paths: string) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;

/** Address without the language: /fr/library/loved -> /library/loved */
const withoutLanguage = (path: string) =>
  path.replace(/^\/[a-z]{2}(-[a-z]{2})?(?=\/|$)/, '') || '/';

const sidebarLink = (path: string) =>
  [
    ...document.querySelectorAll<HTMLAnchorElement>('#page_topbar + div a'),
  ].find(
    (link) =>
      withoutLanguage(new URL(link.href, window.location.href).pathname) === path
  );


let stopLens: (() => void) | null = null;

const press = ({ label, path }: Item) => {
  if (label === 'Flow') {
    closeSearch();
    openFlow();
    return;
  }
  closeFlow();
  if (path === undefined) {
    if (isSearchOpen()) closeSearch();
    else openSearch();
    return;
  }
  closeSearch();
  sidebarLink(path)?.click();
  window.scrollTo(0, 0);
};

const createMenu = () => {
  const host = document.createElement('div');
  host.id = MENU_ID;
  const root = host.attachShadow({ mode: 'open' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(menuStyle);
  root.adoptedStyleSheets = [sheet];
  root.innerHTML = `<nav aria-label="Menu">
    ${ITEMS.map(({ label, icon: paths }) => `<button class="item" aria-label="${label}" title="${label}">${icon(paths)}<span>${label}</span></button>`).join('')}
    <button class="settings" aria-label="Réglages" title="Réglages">${icon(GEAR)}<span>Réglages</span></button>
  </nav>`;

  root.querySelectorAll('.item').forEach((button, i) =>
    button.addEventListener('click', () => press(ITEMS[i]))
  );
  root
    .querySelector('.settings')!
    .addEventListener('click', () => openSettingsPanel());
  return host;
};

const removeMenu = () => {
  const { dataset } = document.documentElement;
  stopLens?.();
  stopLens = null;
  document.getElementById(MENU_ID)?.remove();
  delete dataset.enhancedMenu;
  delete dataset.enhancedReading;
  closeSearch();
  updateHero(null);
};

const update = () => {
  const look = activeLook();
  const { dataset } = document.documentElement;

  // Every link must exist, or the user could no longer reach that page.
  const usable =
    look !== null &&
    ITEMS.every(({ path }) => path === undefined || sidebarLink(path));
  if (!usable) {
    if ('enhancedMenu' in dataset) removeMenu();
    return;
  }

  let host = document.getElementById(MENU_ID);
  if (host === null) {
    host = createMenu();
    document.body.appendChild(host);
    stopLens?.();
    stopLens = refract(host.shadowRoot!.querySelector('nav')!);
  }
  const nav = host.shadowRoot!.querySelector('nav')!;
  const chosen = (dataset.enhancedLayout ?? 'auto') as MenuLayout;
  const layout = chosen === 'auto' ? look.menu : chosen;
  if (dataset.enhancedMenu !== layout) {
    dataset.enhancedMenu = layout;
    nav.dataset.layout = layout;
  }

  const here = withoutLanguage(window.location.pathname);
  const flow = isFlowOpen();
  nav.querySelectorAll('.item').forEach((button, i) => {
    const { label, path } = ITEMS[i];
    let current = path === here;
    if (label === 'Flow') current = flow;
    else if (label === 'Rechercher') current = isSearchOpen();
    if (current && (label === 'Flow' || !flow)) {
      button.setAttribute('aria-current', 'page');
    } else {
      button.removeAttribute('aria-current');
    }
  });

  document.documentElement.toggleAttribute(
    'data-enhanced-reading',
    here !== '/' || window.scrollY > READING_FROM
  );
  updateHero(here === '/' ? look : null);
};

export const initializeMenu = () => {
  update();
  setInterval(update, CHECK_INTERVAL);
  // At once when scrolling: the blur would lag behind.
  window.addEventListener('scroll', update, { passive: true });
};
