import { openSettingsPanel } from '../settings_panel/settings_panel';

// Back/forward and settings buttons, injected into Deezer's own top bar so the
// app doesn't need a navbar of its own above the page (see main/zoom.ts).
// Deezer re-renders its top bar, so the buttons are re-added when they vanish.

const NAV_ID = 'dze-history';
const SETTINGS_ID = 'dze-settings';

const CHEVRON =
  'M61.8 68.1c1.6 1.5 1.6 4.1.1 5.7-.8.8-1.9 1.2-2.9 1.2s-2-.4-2.8-1.1l-26-25c-.8-.8-1.2-1.8-1.2-2.9s.4-2.1 1.2-2.9l26-25c1.6-1.5 4.1-1.5 5.7.1 1.5 1.6 1.5 4.1-.1 5.7L38.8 46l23 22.1z';
// ICON CREDITS: Material Icons "settings" (Apache 2.0)
const GEAR =
  'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z';

const css = `
#${NAV_ID} {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-right: 12px;
  flex: none;
}
.dze-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex: none;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--tempo-colors-icon-neutral-primary-default, currentColor);
  cursor: pointer;
  transition: background-color 0.15s, color 0.15s;
}
.dze-button:hover {
  background-color: var(--tempo-colors-background-neutral-tertiary-hovered, rgba(255, 255, 255, 0.1));
}
.dze-button:active {
  background-color: var(--tempo-colors-background-neutral-tertiary-pressed, rgba(255, 255, 255, 0.16));
}
.dze-button:focus-visible {
  outline: 2px solid var(--tempo-colors-border-neutral-primary-focused, currentColor);
  outline-offset: 2px;
}
.dze-button svg {
  fill: currentColor;
  pointer-events: none;
}
#${SETTINGS_ID} {
  margin-right: 16px;
}
`;

const createButton = (
  label: string,
  svg: string,
  onClick: () => void,
  id?: string
) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'dze-button';
  button.title = label;
  button.setAttribute('aria-label', label);
  if (id) button.id = id;
  button.innerHTML = svg;
  button.addEventListener('click', onClick);
  return button;
};

const chevron = (flip: boolean) =>
  `<svg width="22" height="22" viewBox="0 0 92 92"${flip ? ' style="transform: scaleX(-1)"' : ''}><path d="${CHEVRON}"/></svg>`;

const ensureButtons = () => {
  const topbar = document.getElementById('page_topbar');
  if (topbar === null) return;

  if (document.getElementById(NAV_ID) === null) {
    const nav = document.createElement('div');
    nav.id = NAV_ID;
    nav.append(
      createButton('Page précédente', chevron(false), () => window.history.back()),
      createButton('Page suivante', chevron(true), () => window.history.forward())
    );
    topbar.insertBefore(nav, topbar.firstChild);
  }

  if (document.getElementById(SETTINGS_ID) === null) {
    const settings = createButton(
      'Réglages',
      `<svg width="22" height="22" viewBox="0 0 24 24"><path d="${GEAR}"/></svg>`,
      () => openSettingsPanel(),
      SETTINGS_ID
    );
    const profile = topbar.querySelector('[data-testid="topbar-profile"]');
    if (profile !== null && profile.parentElement !== null) {
      profile.parentElement.insertBefore(settings, profile);
    } else {
      topbar.appendChild(settings);
    }
  }
};

export const initializeTopbarButtons = () => {
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  ensureButtons();

  let scheduled = false;
  new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      ensureButtons();
    });
  }).observe(document.body, { childList: true, subtree: true });
};
