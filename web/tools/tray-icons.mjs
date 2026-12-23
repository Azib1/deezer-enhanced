// Draws the icons of the tray menu: node tools/tray-icons.mjs [path to Chrome or Edge]
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BROWSER = process.argv[2] ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const OUT = fileURLToPath(new URL('../../src-tauri/icons/tray/', import.meta.url));
const PORT = 9555;
// Readable on the dark and on the light menu of Windows.
const COLOUR = '#a27bf5';
const HEART = 'M8 13.500S2.500 10.300 2.500 6.300A2.900 2.900 0 0 1 8 5a2.900 2.900 0 0 1 5.500 1.300C13.500 10.300 8 13.500 8 13.500z';
const SPEAKER = '<path class="full" d="M2.500 6.200h2.300L8 3.500v9L4.800 9.800H2.500z"/>';
const ICONS = {
  play: '<path class="full" d="M4.500 3v10l8.500-5z"/>',
  pause: '<path class="full" d="M4 3h2.600v10H4zM9.400 3H12v10H9.400z" stroke="none"/>',
  next: '<path class="full" d="M3.500 3.500v9L10 8z"/><path d="M12.500 3.500v9"/>',
  previous: '<path class="full" d="M12.500 3.500v9L6 8z"/><path d="M3.500 3.500v9"/>',
  like: `<path d="${HEART}"/>`,
  liked: `<path class="full" d="${HEART}"/>`,
  mute: `${SPEAKER}<path d="M10.700 6.200l3.400 3.600M14.100 6.200l-3.400 3.600"/>`,
  sound: `${SPEAKER}<path d="M10.500 6a3 3 0 0 1 0 4M12.300 4.200a5.500 5.500 0 0 1 0 7.600"/>`,
  settings: '<path d="M2 5h6M12 5h2M2 11h2M8 11h6"/><circle cx="10" cy="5" r="1.800"/><circle cx="6" cy="11" r="1.800"/>',
  open: '<rect x="2.500" y="3" width="11" height="10" rx="2"/><path d="M2.500 6.300h11"/>',
  quit: '<path d="M8 2.500v5M4.800 4.600a5 5 0 1 0 6.400 0"/>',
};

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const child = spawn(BROWSER, [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--no-first-run',
  `--user-data-dir=${mkdtempSync(path.join(tmpdir(), 'de-icons-'))}`, 'about:blank',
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
const draw = (svg) => `new Promise((resolve) => {
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 16;
    canvas.getContext('2d').drawImage(image, 0, 0, 16, 16);
    resolve(canvas.toDataURL());
  };
  image.src = 'data:image/svg+xml,' + ${JSON.stringify(encodeURIComponent(svg))};
})`;
for (const [name, paths] of Object.entries(ICONS)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="${COLOUR}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><style>.full{fill:${COLOUR}}</style>${paths}</svg>`;
  const answer = new Promise((resolve) => { ws.onmessage = ({ data }) => resolve(JSON.parse(data)); });
  ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { awaitPromise: true, returnByValue: true, expression: draw(svg) } }));
  const url = (await answer).result.result.value;
  writeFileSync(path.join(OUT, `${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
}
ws.close();
child.kill();
process.exit();
