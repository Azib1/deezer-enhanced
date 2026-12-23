// "Télécharger" button in Deezer's top bar, on the pages deemix can download.
// Sits next to the settings button, which topbar_buttons.ts puts back when
// Deezer re-renders its top bar.

const BUTTON_ID = 'dze-deemix';
const MESSAGE_ID = 'dze-deemix-message';
const SETTINGS_ID = 'dze-settings';
const MESSAGE_DELAY = 5_000;
const MAX_ERROR_LENGTH = 300;

const NAMES: Readonly<Record<string, string>> = {
  album: 'cet album',
  playlist: 'cette playlist',
  track: 'ce titre',
  artist: 'cet artiste',
};

const css = `
#${BUTTON_ID} {
  display: inline-flex; align-items: center; gap: 6px; flex: none;
  height: 32px; margin-right: 8px; padding: 0 12px;
  border: 0; border-radius: 16px;
  background: var(--tempo-colors-background-neutral-tertiary-hovered, rgba(128, 128, 128, 0.2));
  color: var(--tempo-colors-text-neutral-primary-default, currentColor);
  font: inherit; font-size: 14px; white-space: nowrap; cursor: pointer;
}
#${BUTTON_ID}:hover { filter: brightness(1.2); }
#${BUTTON_ID}:disabled { opacity: 0.6; cursor: progress; }
#${BUTTON_ID}:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
#${BUTTON_ID} svg { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
#${MESSAGE_ID} {
  position: fixed; top: 72px; right: 16px; z-index: 2147481000;
  display: flex; align-items: flex-start; gap: 12px;
  max-width: min(420px, calc(100vw - 32px)); padding: 12px 16px;
  border-radius: 14px; background: #1b1b21; color: #f7f5fa;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.5), inset 0 0 0 1px rgba(255, 255, 255, 0.12);
  font: 14px/1.4 'Segoe UI', system-ui, sans-serif; overflow-wrap: anywhere;
}
#${MESSAGE_ID} button { flex: none; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
@media (max-width: 1100px) { #${BUTTON_ID} span { display: none; } }
`;

let enabled = false;
let installed = false;
let messageTimer: ReturnType<typeof setTimeout> | undefined;
const downloading = new Set<string>();

type Target = { url: string; name: string };

const readTarget = (): Target | null => {
  const match = window.location.pathname.match(
    /^(?:\/[a-z]{2}(?:-[a-z]{2})?)?\/(album|playlist|track|artist)\/\d+(?:\/top_track)?(?=\/|$)/
  );
  if (match === null) return null;
  // Without the parameters of the address, which deemix does not need.
  return { url: window.location.origin + match[0], name: NAMES[match[1]] };
};

const hideMessage = () => {
  clearTimeout(messageTimer);
  document.getElementById(MESSAGE_ID)?.remove();
};

const showMessage = (text: string, isError: boolean) => {
  hideMessage();
  const message = document.createElement('div');
  message.id = MESSAGE_ID;
  message.setAttribute('role', isError ? 'alert' : 'status');
  const content = document.createElement('span');
  content.textContent = text;
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '✕';
  close.setAttribute('aria-label', 'Fermer le message');
  close.addEventListener('click', hideMessage);
  message.append(content, close);
  document.body.appendChild(message);
  // An error stays until it is closed.
  if (!isError) messageTimer = setTimeout(hideMessage, MESSAGE_DELAY);
};

const download = async ({ url, name }: Target) => {
  if (downloading.has(url)) return;
  hideMessage();
  downloading.add(url);
  // eslint-disable-next-line @typescript-eslint/no-use-before-define
  update();
  try {
    const answer = await window.view.deemixAPI.download(url);
    if (typeof answer === 'string' && !/^(ok)?$/i.test(answer)) {
      throw new Error(answer);
    }
    showMessage(`Deemix a bien reçu ${name}.`, false);
  } catch (e) {
    const reason = String((e as Error)?.message ?? e).slice(0, MAX_ERROR_LENGTH);
    showMessage(`Impossible de télécharger ${name} : ${reason}`, true);
  } finally {
    downloading.delete(url);
    // eslint-disable-next-line @typescript-eslint/no-use-before-define
    update();
  }
};

const createButton = () => {
  const button = document.createElement('button');
  button.type = 'button';
  button.id = BUTTON_ID;
  button.innerHTML =
    '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg><span></span>';
  button.addEventListener('click', () => {
    const target = readTarget();
    if (target !== null) download(target);
  });
  return button;
};

const update = () => {
  const target = enabled ? readTarget() : null;
  const existing = document.getElementById(BUTTON_ID) as HTMLButtonElement | null;
  if (target === null) {
    existing?.remove();
    return;
  }

  const settings = document.getElementById(SETTINGS_ID);
  if (settings === null) return;
  const button = existing ?? createButton();
  if (button.nextElementSibling !== settings) settings.before(button);

  const busy = downloading.has(target.url);
  const text = busy ? 'Téléchargement…' : 'Télécharger';
  const label = `${text} : ${target.name}, avec Deemix`;
  // Only what changed: the observer below sees these changes too.
  if (button.title !== label) {
    button.title = label;
    button.setAttribute('aria-label', label);
    button.querySelector('span')!.textContent = text;
    button.disabled = busy;
  }
};

const install = () => {
  installed = true;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  // Deezer changes page without reloading. TypeScript lacks this API.
  (window as unknown as { navigation?: EventTarget }).navigation?.addEventListener(
    'currententrychange',
    update
  );
  let scheduled = false;
  new MutationObserver(() => {
    if (scheduled || !enabled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      update();
    });
  }).observe(document.body, { childList: true, subtree: true });
};

/** Called with the setting at startup, then each time it changes. */
export const setDeemixButton = (newValue: boolean) => {
  enabled = newValue;
  if (enabled && !installed) install();
  if (!enabled) hideMessage();
  update();
};
