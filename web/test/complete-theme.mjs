// Row dragging, menu and Flow screen of the complete themes, with real mouse, wheel
// and keyboard events, on a stand-in for deezer.com (same ids and test ids).
//   node test/complete-theme.mjs [screenshot.png]
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const PORT = 9468;
const root = path.resolve(import.meta.dirname, '..');
const browser = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find((file) => existsSync(file));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const picture = readFileSync(path.join(root, '../assets/themes/vice-city.webp')).toString('base64');
const settings = {
  enableTray: true, closeToTray: true, startInTray: false,
  enableNotifications: false, deemixIntegration: false, volumePower: 4,
  discordRPC: false, adblock: true, theme: process.env.THEME ?? 'vice-city-complet', shortcuts: {},
  menuLayout: process.env.LAYOUT ?? 'auto', background: process.env.BACKGROUND ?? 'auto',
  solidGlass: false, reduceMotion: false,
};
const forest = readFileSync(path.join(root, '../assets/themes/foret-de-minuit.webp')).toString('base64');

const ICON = '<svg viewBox="0 0 24 24"><path d="M7 5v14l12-7z"/></svg>';
const COVERS = [['#3a1f4d', '#d8573f', '#f3b562'], ['#123047', '#2f8f9d', '#c9e4d8'], ['#24164a', '#8d5bd1', '#f29bc1'], ['#5a1f2b', '#e2952f', '#f7dc8b'], ['#1c2a4a', '#6d8fc4', '#e3ebf6'], ['#17332b', '#5f9a58', '#e2d77a']]
  .map(([a, b, c]) => `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500"><rect width="500" height="500" fill="${a}"/><rect y="330" width="500" height="170" fill="${b}"/><circle cx="300" cy="210" r="120" fill="${c}"/></svg>`);

const page = `<!doctype html><html><head><title>Deezer</title><style>
* { box-sizing: border-box } body { margin: 0; font: 14px Arial; color: #eee } h1,h2,h3,p { margin: 0 } button { background: none; border: 0; color: inherit; width: 32px; height: 32px; padding: 4px; flex: none }
button svg { width: 24px; height: 24px; display: block; fill: currentColor }
#row { overflow-x: scroll; scroll-snap-type: x mandatory; scroll-padding-left: 32px; scrollbar-width: none }
</style></head><body><div id="dzr-app"><div style="padding-top:80px">
<header id="page_topbar" style="position:fixed;top:0;left:243px;right:0;height:80px;min-width:770px;z-index:200;display:flex;align-items:center;padding:0 16px"><div style="flex:1"><div data-testid="search_container" style="height:48px;background:#2a1a40;display:flex"><input placeholder="Artistes, titres"></div></div><button aria-label="Notifications" onclick="log.push('bell')">${ICON}</button><button data-testid="topbar-profile">${ICON}</button></header>
<div style="position:relative"><div style="position:fixed;left:0;top:0;bottom:0;width:243px"><a href="/fr/" onclick="event.preventDefault()">Accueil</a><a href="/fr/channels/explore/explore-tab">E</a><a href="/fr/library/loved" onclick="event.preventDefault();window.log.push('loved');history.pushState(0,'','/fr/library/loved')">C</a><a href="/fr/library/playlists">P</a></div></div>
<div id="page_content" style="margin-left:243px;position:relative"><div style="padding-top:24px">${['Écouté récemment', 'Playlists pour toi', 'Nouveautés'].map((title, n) => `
<section data-testid="section-renderer"><section style="position:relative">
  <div style="padding:0 40px;height:48px;display:flex;align-items:center"><h3 data-testid="section_title">${title}</h3></div>
  <div ${n === 0 ? 'id="row"' : 'style="overflow:hidden"'} class="line">
    <div style="display:flex;padding-left:32px">${Array.from({ length: 12 }, (_, i) => `<div data-testid="album_thumbnail" style="flex:0 0 200px;scroll-snap-align:start;padding:8px"><div style="position:relative;height:184px"><div style="position:absolute;inset:0;overflow:hidden"><a href="#opened" onclick="window.log.push('row-open')"><img draggable="false" style="width:100%;height:100%;display:block" src="https://cdn-images.dzcdn.net/images/cover/p${(i + n * 3) % 6}/500x500.jpg"></a></div></div><h2 style="font-size:14px;margin-top:8px">Titre ${i + 1}</h2><p>Artiste</p></div>`).join('')}</div>
  </div>
</section></section>`).join('')}
<div data-testid="flow-config-default"><button onclick="log.push('start');fake.radio=fake.playing=true">F</button></div><div data-testid="flow-config-chill"><button onclick="log.push('start chill');fake.type='multi_flow';fake.radio=fake.playing=true">C</button></div></div></div>
<div id="page_player"><div style="position:fixed;left:0;right:0;bottom:0;height:81px;min-width:768px;z-index:300;display:flex;flex-direction:column"><div style="display:flex;align-items:center;height:80px;margin:0 12px;flex:none">
  <div style="display:flex;width:32%;padding:0 12px;height:48px;align-items:center"><div data-testid="item_cover" style="width:48px;height:48px;overflow:hidden"><div style="width:48px;height:48px"><img style="width:46px;height:46px" src="https://cdn-images.dzcdn.net/images/cover/p0/500x500.jpg"></div></div><div style="padding-left:8px;display:flex"><div><p>Dernier métro</p><p data-testid="item_subtitle"><a href="/fr/album/7" onclick="event.preventDefault();window.log.push('album')">Salomé Vidal</a></p></div></div><div style="margin-left:16px;display:flex"><button data-testid="add_to_favorite_button_off" onclick="window.log.push('favorite');this.dataset.testid='add_to_favorite_button_on'">${ICON}</button><button>${ICON}</button></div></div>
  <div style="display:flex;width:32%;flex-direction:column;padding:0 16px"><div style="position:relative;display:flex;justify-content:center;width:100%"><div style="display:flex;gap:8px"><button>${ICON}</button><button>${ICON}</button><button data-testid="play_button_play">${ICON}</button><button>${ICON}</button><button>${ICON}</button></div></div><div style="position:relative;width:100%;height:20px;display:flex"><div style="width:50px"><p data-testid="elapsed_time">01:02</p></div><div class="slider" style="position:absolute;left:48px;right:48px;top:8px;height:3px"><div class="slider-track" style="position:absolute;inset:0"><div class="slider-track-default" style="position:absolute;inset:0"></div><div class="slider-track-active" style="position:absolute;left:0;width:34%"></div></div><input type="range" data-testid="progress_bar" style="position:absolute;inset:-5px;opacity:0;width:100%"></div><div style="position:absolute;right:0;width:46px"><p data-testid="remaining_time">03:01</p></div></div></div>
  <div style="display:flex;width:32%;justify-content:flex-end;padding-right:12px"><button data-testid="tune_flow_button" onclick="log.push('tune')">T</button><button data-testid="queue_list_button">${ICON}</button><button>${ICON}</button><button>${ICON}</button></div>
</div></div></div></div></div>
<script>
window.log = [];
window.dataLayer = [{ deezer_user_id: 1 }];
const song = (id, title, artist) => ({ SNG_ID: id, SNG_TITLE: title, ART_NAME: artist, ALB_ID: '7', ALB_PICTURE: 'p' + (id - 1), ALB_TITLE: 'a', DURATION: '181' });
const songs = [song('1', 'Dernier métro', 'Salomé Vidal'), song('2', 'Un titre vraiment très long pour vérifier que rien ne déborde <b>jamais</b>', 'Nova Drive'), song('3', 'Trois', 'C')];
window.fake = { type: 'user', i: 0, radio: false, playing: false, seek: false, stuck: false };
window.dzPlayer = {
  getCurrentSong: () => songs[fake.i], getNextSong: () => songs[(fake.i + 1) % 3], isPlaying: () => fake.playing, isRadio: () => fake.radio,
  getRadioType: () => fake.type, getPosition: () => 62, getVolume: () => 0.5, isMuted: () => false,
  isShuffle: () => false, getRepeat: () => 0, getPlayerType: () => 'radio', trigger() {},
  chromecast: { isLoading: () => false },
  control: {
    canSeek: () => fake.seek, seek: (p) => log.push('seek ' + p.toFixed(1)), setVolume() {}, mute() {},
    nextSong: () => { log.push('next'); if (!fake.stuck) fake.i = (fake.i + 1) % 3; },
    prevSong() {}, play() {}, pause() {}, setRepeat() {}, setShuffle() {},
    togglePause: () => { fake.playing = !fake.playing; log.push('toggle'); },
  },
};
window.Events = { subscribe() {}, trigger() {}, player: { playerReady: 'a', playing: 'b', paused: 'c', resume: 'd', trackChange: 'e', updateCurrentTrack: 'f', volume_changed: 'g', shuffle_changed: 'h', repeat_changed: 'i' } };
</script></body></html>`;

const shell = `
  window.__DE_BOOT__ = { settings: ${JSON.stringify(settings)} };
  window.__TAURI_INTERNALS__ = {
    transformCallback: () => 1,
    invoke: async (command, args) => {
      if (args.channel === 'settings:get-settings') return window.__DE_BOOT__.settings;
      if (args.channel === 'themes:get-wallpaper' || args.channel === 'backgrounds:get') {
        if (args.args[0] === 'image') return null;
        return args.args[0].startsWith('foret') ? 'data:image/webp;base64,${forest}' : 'data:image/webp;base64,${picture}';
      }
      return null;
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
const errors = [];
const send = (method, params = {}) => new Promise((resolve) => {
  id += 1;
  pending.set(id, resolve);
  ws.send(JSON.stringify({ id, method, params }));
});
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data);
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
    const cover = /cover\/p(\d)\//.exec(request.url);
    if (cover) {
      send('Fetch.fulfillRequest', {
        requestId, responseCode: 200,
        responseHeaders: [{ name: 'content-type', value: 'image/svg+xml' }, { name: 'access-control-allow-origin', value: '*' }],
        body: Buffer.from(COVERS[cover[1]]).toString('base64'),
      });
      return;
    }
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
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await send('Page.addScriptToEvaluateOnNewDocument', {
  source: `${shell}\n${readFileSync(path.join(root, 'dist/inject.js'), 'utf8')}`,
});
await send('Page.navigate', { url: 'https://www.deezer.com/fr/' });
await sleep(2500);

const ev = async (expression) =>
  (await send('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression })).result?.value;
const log = () => ev('window.log.splice(0).join()');
const flow = "document.getElementById('dze-flow')?.shadowRoot";
const isOpen = () => ev(`!!${flow}`);
const text = (selector) => ev(`${flow}?.querySelector('${selector}')?.textContent`);
const middle = (selector) => ev(`(() => { const r = ${flow}.querySelector('${selector}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
const mouse = (type, x, y) => send('Input.dispatchMouseEvent', {
  type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1,
});
const drag = async (x, y, by) => {
  await mouse('mousePressed', x, y);
  for (let i = 1; i <= 8; i += 1) {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x + (by * i) / 8, y, button: 'left', buttons: 1 });
    await sleep(15);
  }
  await mouse('mouseReleased', x + by, y);
  await sleep(500);
};
const click = async ([x, y]) => {
  await mouse('mousePressed', x, y);
  await mouse('mouseReleased', x, y);
  await sleep(350);
};
const wheel = async (x, y, deltaX, deltaY = 0) => {
  for (let i = 0; i < 6; i += 1) {
    await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: deltaX / 6, deltaY: deltaY / 6 });
    await sleep(20);
  }
  await sleep(500);
};
const key = async (name, code = name) => {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: name, code });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code });
  await sleep(500);
};

const results = [];
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  results.push(ok);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ` : ${JSON.stringify(actual)} instead of ${JSON.stringify(expected)}`}`);
};

if (process.env.SHOTS) {
  const shot = async (name) => {
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`${process.env.SHOTS}-${name}.png`, Buffer.from(data, 'base64'));
  };
  await sleep(1200);
  await shot('accueil');
  await ev("document.getElementById('dze-menu').shadowRoot.querySelectorAll('.item')[1].click()");
  await sleep(2500);
  await shot('flow');
  console.log(errors);
  ws.close();
  child.kill();
  process.exit();
}

const [x, y] = await ev("(() => { const r = document.getElementById('row').getBoundingClientRect(); return [r.x + 500, r.y + 100]; })()");
const scrolled = () => ev("document.getElementById('row').scrollLeft");
await drag(x, y, -300);
await sleep(1500);
const after = await scrolled();
check('drag: the row follows, then snaps to a cover', [after >= 200, after % 200, await log()], [true, 0, '']);
check('Deezer\'s own scrolling restored', await ev("document.getElementById('row').style.scrollBehavior"), '');
await drag(x, y, 700);
await sleep(600);
check('drag back to the start', await scrolled(), 0);
await click([x, y]);
check('a plain click still opens', await log(), 'row-open');

const menu = "document.getElementById('dze-menu')?.shadowRoot";
check('menu replaces the sidebar', await ev(`!!${menu} && 'enhancedMenu' in document.documentElement.dataset`), true);
await ev(`${menu}.querySelectorAll('.item')[3].click()`);
await sleep(500);
check('menu presses Deezer\'s link and shows the page', [await log(), await ev(`${menu}.querySelector('[aria-current]')?.title`)], ['loved', 'Coups de cœur']);
await ev("history.pushState(0,'','/fr/')");
await sleep(400);
const box = (selector) => ev(`(() => { const r = document.querySelector('${selector}').getBoundingClientRect(); return { left: r.left, right: r.right, middle: r.top + r.height / 2, width: r.width }; })()`);
const onOneLine = async () => {
  const [play, time] = [await box('[data-testid=play_button_play]'), await box('[data-testid=elapsed_time]')];
  return Math.abs(play.middle - time.middle) < 6 && time.left >= play.right;
};
check('player on one line', await onOneLine(), true);
check('profile in the corner, not under the menu', [(await box('#page_topbar')).width < 300, (await box('[data-testid=topbar-profile]')).right > 1200], [true, true]);
await send('Emulation.setDeviceMetricsOverride', { width: 600, height: 640, deviceScaleFactor: 1, mobile: false });
await sleep(400);
check('player inside a small window', await ev("(() => { const r = document.querySelector('#page_player > div').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })()"), true);
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await sleep(400);
const hero = "document.getElementById('dze-hero')?.shadowRoot";
check('hero on the home page only', await ev(`!!${hero}`), true);
const searchShown = () => ev("getComputedStyle(document.querySelector('#page_topbar > div:has([data-testid=search_container])')).display !== 'none'");
const before = await searchShown();
await ev(`${menu}.querySelectorAll('.item')[5].click()`);
await sleep(300);
check('search opens with the cursor in it', [before, await searchShown(), await ev("document.activeElement.tagName")], [false, true, 'INPUT']);
await key('Escape');
check('Escape closes the search', await searchShown(), false);
await ev("window.side = document.querySelector('#page_topbar + div'); window.side.remove()");
await sleep(500);
check('sidebar back if a link is missing', await ev(`!${menu} && !('enhancedMenu' in document.documentElement.dataset)`), true);
await ev("document.getElementById('page_topbar').after(window.side)");
await sleep(500);

check('closed outside Flow', await isOpen(), false);
await ev('fake.radio = fake.playing = true');
await sleep(1600);
check('opens when Flow starts', await isOpen(), true);
check('title', await text('.title'), 'Dernier métro');
check('locked bar explained', await ev(`!${flow}.querySelector('.lock').hidden`), true);
if (process.argv[2]) {
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(process.argv[2], Buffer.from(shot.data, 'base64'));
}
await click(await middle('.bar'));
check('no seeking without Premium', await log(), '');
await ev('fake.seek = true');
await sleep(400);
await click(await middle('.bar'));
check('seeking when Deezer allows it', await log(), 'seek 0.5');
await ev('fake.seek = false');

let deck = await middle('.deck');
await drag(...deck, -170);
check('swipe left: next track', [await log(), (await text('.title')).slice(0, 8)], ['next', 'Un titre']);
check('title shown as plain text', await ev(`${flow}.querySelector('.title b') === null`), true);
if (process.argv[2]) {
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(process.argv[2].replace('.png', '-long.png'), Buffer.from(shot.data, 'base64'));
}
deck = await middle('.deck');
await drag(...deck, 170);
check('swipe right: favourite, same track', [await log(), await ev('fake.i')], ['favorite', 1]);
await drag(...deck, 170);
check('already a favourite: not removed', await log(), '');
await drag(...deck, -40);
check('small move: nothing', await log(), '');
await wheel(...deck, 300);
check('touchpad: next track', await log(), 'next');
await key('ArrowLeft');
check('left arrow: next track', await log(), 'next');
await key(' ', 'Space');
check('space on the cover: pause', await log(), 'toggle');
await key(' ', 'Space');
await log();
await ev('fake.stuck = true');
await key('ArrowLeft');
await sleep(2700);
check('Deezer refuses the skip: said so', (await text('.message')).startsWith('Deezer n’a pas'), true);
await ev('fake.stuck = false');
await log();

await key('Escape');
check('Escape closes', await isOpen(), false);
await sleep(1500);
check('stays closed', await isOpen(), false);
await click(await ev("(() => { const r = document.querySelector('#page_player [data-testid=item_cover]').getBoundingClientRect(); return [r.x + 20, r.y + 20]; })()"));
check('player cover brings it back', await isOpen(), true);
await ev(`${flow}.querySelector('.close').click()`);
await ev(`${hero}.querySelectorAll('button')[4].click()`);
await sleep(1600);
check('a mood of the hero starts it and opens the screen', [await log(), await isOpen()], ['start chill', true]);
await click(await middle('.album'));
check('open the album: closes, follows the link', [await log(), await isOpen()], ['album', false]);
check('no error', errors, []);

ws.close();
child.kill();
process.exit(results.every(Boolean) ? 0 : 1);
