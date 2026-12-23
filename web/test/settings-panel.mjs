// Settings panel and deemix button, with real mouse and keyboard events, on a
// stand-in for deezer.com and a fake shell that keeps the settings in memory.
//   node test/settings-panel.mjs [inject.js] [folder for the screenshots]
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const PORT = 9471;
const root = path.resolve(import.meta.dirname, '..');
const script = path.resolve(process.argv[2] ?? path.join(root, 'dist/inject.js'));
const shots = process.argv[3];
const browser = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find((file) => existsSync(file));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const settings = {
  enableTray: true, closeToTray: true, startInTray: false,
  enableNotifications: false, deemixIntegration: false, volumePower: 4,
  discordRPC: false, adblock: false, theme: 'vice-city',
  menuLayout: 'auto', background: 'auto', solidGlass: false, reduceMotion: false,
  shortcuts: {
    playPause: 'MediaPlayPause', next: 'MediaNextTrack', previous: 'MediaPreviousTrack',
    volumeUp: '', volumeDown: '', mute: '', favorite: '', showHide: '',
  },
};

const page = `<!doctype html><html><head><title>Deezer</title></head><body style="margin:0;background:#223">
<header id="page_topbar" style="height:60px;display:flex;align-items:center;color:#fff"><input style="flex:1" id="search"><div style="display:flex"><button data-testid="topbar-profile">profil</button></div></header>
<main style="height:600px"></main>
<div id="page_player" style="position:fixed;bottom:0;height:80px"></div>
<script>
window.deezerKeys = [];
document.addEventListener('keydown', (e) => deezerKeys.push(e.key));
window.dataLayer = [{ deezer_user_id: 1 }];
window.dzPlayer = {
  getCurrentSong: () => null, isPlaying: () => false, isRadio: () => false, getRadioType: () => '',
  getPosition: () => 0, getVolume: () => 0.5, isMuted: () => false, isShuffle: () => false,
  getRepeat: () => 0, getPlayerType: () => 'mod', trigger() {}, chromecast: { isLoading: () => false },
  control: { canSeek: () => true, seek() {}, setVolume() {}, mute() {}, nextSong() {}, prevSong() {}, play() {}, pause() {}, setRepeat() {}, setShuffle() {}, togglePause() {} },
};
window.Events = { subscribe() {}, trigger() {}, player: { playerReady: 'a', playing: 'b', paused: 'c', resume: 'd', trackChange: 'e', updateCurrentTrack: 'f', volume_changed: 'g', shuffle_changed: 'h', repeat_changed: 'i' } };
</script></body></html>`;

// Same behaviour as src-tauri/src/view.rs: each changed setting is announced.
const shell = `
  const callbacks = [];
  const listeners = [];
  const defaults = ${JSON.stringify(settings)};
  window.__fake = { settings: structuredClone(defaults), calls: [], discord: 'connected', failed: [], refuse: '', deemix: null };
  const save = (next) => {
    for (const key of Object.keys(next)) {
      if (JSON.stringify(next[key]) === JSON.stringify(__fake.settings[key])) continue;
      for (const [event, handler] of listeners) {
        if (event === 'settings:set-property') setTimeout(() => callbacks[handler]({ payload: [key, next[key]] }));
      }
    }
    __fake.settings = next;
    return structuredClone(next);
  };
  window.__DE_BOOT__ = { settings: structuredClone(defaults) };
  window.__TAURI_INTERNALS__ = {
    transformCallback: (callback) => callbacks.push(callback) - 1,
    invoke: async (command, { channel, args, event, handler }) => {
      if (command === 'plugin:event|listen') { listeners.push([event, handler]); return 1; }
      __fake.calls.push([channel, ...args]);
      switch (channel) {
        case 'settings:get-settings': return structuredClone(__fake.settings);
        case 'settings:set-property':
          if (__fake.refuse) throw __fake.refuse;
          return save({ ...__fake.settings, [args[0]]: args[1] });
        case 'backgrounds:save': __fake.picture = args[0]; return null;
        case 'backgrounds:get': return args[0] === 'image' ? __fake.picture ?? null : null;
        case 'settings:reset': return save(structuredClone(defaults));
        case 'shortcuts:get-status':
          return Object.fromEntries(Object.entries(__fake.settings.shortcuts).map(([action, keys]) =>
            [action, keys === '' ? 'none' : __fake.failed.includes(keys) ? 'failed' : 'ok']));
        case 'discord:get-status': return __fake.settings.discordRPC ? __fake.discord : 'disabled';
        case 'deemix:download':
          await new Promise((resolve) => setTimeout(resolve, 600));
          if (__fake.deemix) throw __fake.deemix;
          return null;
        default: return null;
      }
    },
  };`;

const child = spawn(browser, [
  '--headless=new', `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${mkdtempSync(path.join(tmpdir(), 'de-test-'))}`,
  '--no-first-run', '--window-size=1280,800', 'about:blank',
]);
let target;
for (let i = 0; i < 80 && !target; i += 1) {
  await sleep(150);
  target = await fetch(`http://127.0.0.1:${PORT}/json`)
    .then((r) => r.json())
    .then((list) => list.find((t) => t.type === 'page'))
    .catch(() => undefined);
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => { ws.onopen = resolve; });
let id = 0;
const pending = new Map();
let chosenFile = '';
const errors = [];
const send = (method, params = {}) => new Promise((resolve) => {
  id += 1;
  pending.set(id, resolve);
  ws.send(JSON.stringify({ id, method, params }));
});
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.method === 'Page.fileChooserOpened') {
    send('DOM.setFileInputFiles', { files: [chosenFile], backendNodeId: m.params.backendNodeId });
  }
  if (m.id) { pending.get(m.id)?.(m.result ?? m.error); pending.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') {
    const d = m.params.exceptionDetails;
    errors.push((d.exception?.description ?? d.text).slice(0, 300));
  }
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'warning') {
    errors.push(m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300));
  }
  if (m.method === 'Fetch.requestPaused') {
    const { requestId, request } = m.params;
    const isPage = request.url === 'https://www.deezer.com/fr/';
    send('Fetch.fulfillRequest', {
      requestId, responseCode: isPage ? 200 : 404,
      responseHeaders: [{ name: 'content-type', value: 'text/html;charset=utf-8' }],
      body: Buffer.from(isPage ? page : '').toString('base64'),
    });
  }
};
await send('Fetch.enable', { patterns: [{ urlPattern: 'http*' }] });
await send('Runtime.enable');
await send('Page.enable');
await send('Page.setInterceptFileChooserDialog', { enabled: true });
await send('Page.addScriptToEvaluateOnNewDocument', {
  source: `${shell}\n${readFileSync(script, 'utf8')}`,
});
await send('Page.navigate', { url: 'https://www.deezer.com/fr/' });
await sleep(2000);

const ev = async (expression) => {
  const { result, exceptionDetails } = await send('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression });
  if (exceptionDetails) throw new Error(`${expression}: ${exceptionDetails.exception?.description}`);
  return result.value;
};
const results = [];
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  results.push(ok);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `: ${JSON.stringify(actual)} instead of ${JSON.stringify(expected)}`}`);
};

const panel = "document.getElementById('dze-settings-panel')?.shadowRoot";
const inPanel = (selector) => `${panel}?.querySelector('${selector}')`;
const text = (selector) => ev(`${inPanel(selector)}?.textContent.trim()`);
const isOpen = () => ev(`!!${panel}`);
const saved = (key) => ev(`__fake.settings.${key}`);
const calls = (channel) => ev(`__fake.calls.filter((c) => c[0] === '${channel}').map((c) => c[1])`);
const click = async (element) => {
  const point = await ev(`(() => { const e = ${element}; if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  if (point === null) throw new Error(`nothing to click: ${element}`);
  const mouse = { x: point[0], y: point[1], button: 'left', clickCount: 1 };
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...mouse });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...mouse });
  await sleep(250);
};
const ALT = 1; const CTRL = 2; const SHIFT = 8;
const key = async (name, code, keyCode, modifiers = 0) => {
  const params = { key: name, code, windowsVirtualKeyCode: keyCode, modifiers };
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...params });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', ...params });
  await sleep(200);
};
const escape = () => key('Escape', 'Escape', 27);
const shot = async (name) => {
  if (shots === undefined) return;
  mkdirSync(shots, { recursive: true });
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(path.join(shots, `${name}.png`), Buffer.from(data, 'base64'));
};
// Nothing may stick out of the pane or lie over its neighbour.
const layout = () => ev(`(() => {
  const root = ${panel};
  const pane = root.querySelector('.pane');
  const problems = [];
  if (pane.scrollWidth > pane.clientWidth) problems.push('pane too wide');
  for (const option of root.querySelectorAll('.option')) {
    const boxes = [...option.children].map((c) => c.getBoundingClientRect()).filter((r) => r.width);
    boxes.slice(1).forEach((box, i) => { if (box.left < boxes[i].right - 13) problems.push(option.textContent.trim().slice(0, 30)); });
  }
  return problems;
})()`);
const tab = (n) => click(`${panel}.querySelectorAll('[role=tab]')[${n}]`);
const open = () => click("document.getElementById('dze-settings')");
const flip = async (name) => {
  const before = await saved(name);
  await click(inPanel(`[data-key="${name}"]`));
  check(`${name} saved`, await saved(name), !before);
  check(`${name} shown`, await ev(`${inPanel(`[data-key="${name}"]`)}.getAttribute('aria-checked')`), String(!before));
};

try {
  await open();
  check('panel open', await isOpen(), true);
  check('four tabs', await ev(`[...${panel}.querySelectorAll('[role=tab]')].map((t) => t.textContent)`), ['Apparence', 'Lecture', 'Application', 'Raccourcis']);
  check('appearance fits', await layout(), []);
  await shot('1-apparence');
  await click(inPanel('[data-key=theme][data-value="studio-1974"]'));
  check('theme saved', await saved('theme'), 'studio-1974');
  await click(inPanel('[data-key=theme][data-value="vice-city"]'));

  const pick = (key, value) => click(inPanel(`[data-key="${key}"][data-value="${value}"]`));
  check('menu places need a complete theme', await ev(`${inPanel('[data-key=menuLayout]')}.disabled`), true);
  await pick('theme', 'verre-neutre');
  await shot('1-verre');
  await pick('menuLayout', 'rail');
  check('menu place saved', [await saved('menuLayout'), await ev('document.documentElement.dataset.enhancedLayout')], ['rail', 'rail']);
  await pick('background', 'pochette');
  check('background saved and shown', [await saved('background'), await ev("document.getElementById('dze-scene').dataset.kind")], ['pochette', 'pochette']);
  check('no own picture yet', await ev(`${inPanel('[data-value=image]')} === null`), true);
  await flip('solidGlass');
  await flip('reduceMotion');
  check('comfort marks', await ev("['solid', 'still'].map((n) => document.documentElement.hasAttribute('data-enhanced-' + n))"), [true, true]);
  chosenFile = path.join(root, '../assets/themes/studio-1974.webp');
  await click(inPanel('.own-picture'));
  await sleep(1500);
  check('own picture saved, chosen, shown', [
    await ev("(__fake.picture ?? '').slice(0, 23)"), await saved('background'),
    await ev("document.querySelector('.dze-picture').style.backgroundImage.slice(5, 28)"),
    await ev(`${inPanel('[data-value=image]')}?.getAttribute('aria-checked')`),
  ], ['data:image/jpeg;base64,', 'image', 'data:image/jpeg;base64,', 'true']);
  check('appearance still fits', await layout(), []);
  await ev(`${panel}.querySelector('.pane').scrollTo(0, 560)`);
  await shot('1-fonds');
  await pick('theme', 'vice-city');

  await tab(1);
  check('discord off', await text('[data-help=discordRPC]'), 'Désactivé');
  await flip('enableNotifications');
  await flip('discordRPC');
  check('discord connected', await text('[data-help=discordRPC]'), 'Connecté à Discord');
  await shot('2-lecture');
  await ev("__fake.discord = 'unavailable'");
  await sleep(2300);
  check('discord state follows', await text('[data-help=discordRPC]'), 'Discord est introuvable, ouvre-le sur ce PC');
  check('focus kept', await ev(`${panel}.activeElement?.dataset.key`), 'discordRPC');
  await flip('discordRPC');
  await flip('adblock');
  await click(inPanel('[data-key=volumePower][data-value="2"]'));
  check('volume saved', await saved('volumePower'), 2);
  check('playback fits', await layout(), []);
  await ev("__fake.refuse = 'disque plein'");
  await click(inPanel('[data-key=adblock]'));
  check('refusal shown', await text('.error'), 'Ce réglage n’a pas pu être enregistré (disque plein).');
  await ev("__fake.refuse = ''");

  await tab(2);
  await flip('startInTray');
  await flip('closeToTray');
  await flip('enableTray');
  check('needs the tray', await ev(`${inPanel('[data-key=closeToTray]')}.disabled`), true);
  await flip('enableTray');
  await flip('deemixIntegration');
  check('application fits', await layout(), []);
  await shot('3-application');

  await tab(3);
  const button = (action) => text(`[data-record=${action}]`);
  const record = (action) => click(inPanel(`[data-record=${action}]`));
  check('media key in French', await button('playPause'), 'Lecture / pause (touche média)');
  check('unset', await button('mute'), 'Aucun');
  await shot('4-raccourcis');
  await record('volumeUp');
  check('recording', await button('volumeUp'), 'Appuie sur les touches');
  check('shell paused', await calls('shortcuts:suspend'), [true]);
  await key('Control', 'ControlLeft', 17, CTRL);
  check('modifier alone waits', await button('volumeUp'), 'Appuie sur les touches');
  await key('ArrowUp', 'ArrowUp', 38, CTRL | ALT);
  check('arrow saved', await saved('shortcuts.volumeUp'), 'Ctrl+Alt+Up');
  check('arrow in French', await button('volumeUp'), 'Ctrl + Alt + Haut');
  check('shell resumed', await calls('shortcuts:suspend'), [true, false]);
  check('eight actions sent', await ev("Object.keys(__fake.calls.findLast((c) => c[0] === 'settings:set-property')[2]).length"), 8);
  check('focus on the shortcut', await ev(`${panel}.activeElement?.dataset.record`), 'volumeUp');

  await record('mute');
  await key('a', 'KeyQ', 65);
  check('letter alone refused', await button('mute'), 'Ajoute Ctrl, Alt ou Maj');
  await key('ArrowUp', 'ArrowUp', 38, CTRL | ALT);
  check('duplicate refused', await button('mute'), 'Déjà utilisé');
  await shot('5-doublon');
  await escape();
  check('escape stops the recording', await button('mute'), 'Aucun');
  check('escape keeps the panel', await isOpen(), true);
  check('nothing saved', await saved('shortcuts.mute'), '');

  await record('mute');
  await key('a', 'KeyQ', 65, CTRL | ALT);
  check('AZERTY letter', [await saved('shortcuts.mute'), await button('mute')], ['Ctrl+Alt+A', 'Ctrl + Alt + A']);
  await record('volumeDown');
  await key('&', 'Digit1', 49, CTRL);
  check('AZERTY digit', await saved('shortcuts.volumeDown'), 'Ctrl+1');
  await record('favorite');
  await key('m', 'Semicolon', 77, CTRL | SHIFT);
  check('AZERTY M', [await saved('shortcuts.favorite'), await button('favorite')], ['Ctrl+Shift+M', 'Ctrl + Maj + M']);
  await ev("__fake.failed = ['F5']");
  await record('showHide');
  await key('F5', 'F5', 116);
  check('function key alone', await saved('shortcuts.showHide'), 'F5');
  check('taken by another app', await text('[data-status=showHide]'), 'Déjà pris par une autre application');
  check('others not marked', await text('[data-status=mute]'), '');
  await record('next');
  await key('MediaTrackNext', 'MediaTrackNext', 176);
  check('media key', await saved('shortcuts.next'), 'MediaNextTrack');
  check('shortcuts fit', await layout(), []);
  await shot('6-raccourcis-remplis');

  await click(inPanel('[data-clear=mute]'));
  check('cleared', [await saved('shortcuts.mute'), await button('mute')], ['', 'Aucun']);
  check('no cross when unset', await ev(`getComputedStyle(${inPanel('[data-clear=mute]')}).visibility`), 'hidden');
  await record('mute');
  await tab(2);
  check('tab change resumes the shell', (await calls('shortcuts:suspend')).at(-1), false);
  await tab(3);
  check('tab change stops the recording', await button('mute'), 'Aucun');
  await send('Emulation.setDeviceMetricsOverride', { width: 760, height: 600, deviceScaleFactor: 1, mobile: false });
  await sleep(200);
  check('narrow window fits', await layout(), []);
  await shot('7-etroit');
  await send('Emulation.clearDeviceMetricsOverride');
  await escape();
  check('escape closes', await isOpen(), false);
  check('Deezer saw no key', await ev('deezerKeys'), []);

  const deemix = "document.getElementById('dze-deemix')";
  const has = () => ev(`!!${deemix}`);
  const go = async (address) => { await ev(`history.pushState({}, '', '${address}')`); };
  check('no button on the home page', await has(), false);
  for (const [address, name] of [
    ['/fr/album/302127', 'cet album'], ['/fr/playlist/908622995', 'cette playlist'],
    ['/fr/track/3135556', 'ce titre'], ['/fr/artist/27', 'cet artiste'],
  ]) {
    await go(address);
    check(`button on ${address}`, await ev(`${deemix}?.getAttribute('aria-label')`), `Télécharger : ${name}, avec Deemix`);
  }
  await go('/fr/profile/12/loved');
  check('no button elsewhere', await has(), false);
  await go('/fr/album/302127?utm=x');
  await ev("__fake.deemix = 'deemix est introuvable <b>x</b>'");
  await click(deemix);
  check('busy', await ev(`[${deemix}.disabled, ${deemix}.textContent]`), [true, 'Téléchargement…']);
  await sleep(700);
  check('address sent', await calls('deemix:download'), ['https://www.deezer.com/fr/album/302127']);
  check('error shown', await ev("document.querySelector('#dze-deemix-message[role=alert] span')?.textContent"), 'Impossible de télécharger cet album : deemix est introuvable <b>x</b>');
  check('usable again', await ev(`[${deemix}.disabled, ${deemix}.textContent]`), [false, 'Télécharger']);
  await shot('8-deemix');
  await click("document.querySelector('#dze-deemix-message button')");
  check('error closed', await ev("!!document.getElementById('dze-deemix-message')"), false);
  await ev('__fake.deemix = null');
  await click(deemix);
  await sleep(700);
  check('success shown', await ev("document.querySelector('#dze-deemix-message[role=status] span')?.textContent"), 'Deemix a bien reçu cet album.');
  await ev("document.getElementById('page_topbar').lastElementChild.innerHTML = '<button data-testid=\"topbar-profile\">profil</button>'");
  await sleep(300);
  check('back after a re-render', await has(), true);
  await open();
  await tab(2);
  await flip('deemixIntegration');
  check('gone with the setting', await has(), false);
  await flip('deemixIntegration');
  check('back with the setting', await has(), true);
  await click(inPanel('.reset'));
  await click(inPanel('.reset'));
  check('reset', await ev(`JSON.stringify(__fake.settings) === ${JSON.stringify(JSON.stringify(settings))}`), true);
  check('gone after a reset', await has(), false);
  check('no error from our code', errors, []);
} catch (e) {
  results.push(false);
  console.log('FAIL', e.message, errors);
}
console.log(`${results.filter(Boolean).length}/${results.length}`);
await send('Browser.close');
child.kill();
process.exit(results.every(Boolean) ? 0 : 1);
