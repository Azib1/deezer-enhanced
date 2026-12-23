import { ViewWindow } from '../types';

// Three colours of the current cover, for the tinted glass, the soft background
// and the label of the record: --dze-c1 (main), --dze-c2 (dark), --dze-c3 (light).

const COVER_URL = 'https://cdn-images.dzcdn.net/images/cover/';
const INTERVAL = 1000;
const SIZE = 24;
// Until a cover is read, or when it is grey or cannot be read.
const DEFAULT = ['#5b7288', '#2c3a4b', '#8b98a6'];

type Hsl = [number, number, number];

const toHsl = (r: number, g: number, b: number): Hsl => {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = (r - g) / 255 / d + 4;
  if (max === r / 255) h = ((g - b) / 255 / d + 6) % 6;
  else if (max === g / 255) h = (b - r) / 255 / d + 2;
  return [h * 60, s, l];
};

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

const css = ([h, s, l]: Hsl) =>
  `hsl(${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`;

/** Exported for the tests: pixels as RGBA bytes. */
export const pickColours = (pixels: ArrayLike<number>): string[] => {
  // Twelve families of hue, the strong colours weigh more than the grey ones.
  const families = Array.from({ length: 12 }, () => ({ weight: 0, x: 0, y: 0, s: 0, l: 0 }));
  for (let i = 0; i < pixels.length; i += 4) {
    const [h, s, l] = toHsl(pixels[i], pixels[i + 1], pixels[i + 2]);
    const weight = s * (1 - Math.abs(2 * l - 1));
    const family = families[Math.floor(h / 30) % 12];
    family.weight += weight;
    family.x += Math.cos((h * Math.PI) / 180) * weight;
    family.y += Math.sin((h * Math.PI) / 180) * weight;
    family.s += s * weight;
    family.l += l * weight;
  }
  const order = [...families].sort((a, b) => b.weight - a.weight);
  const [first] = order;
  if (first.weight < (pixels.length / 4) * 0.02) return DEFAULT;

  const colour = ({ weight, x, y, s, l }: (typeof families)[0]): Hsl => [
    ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360,
    s / weight,
    l / weight,
  ];
  const [h, s, l] = colour(first);
  // A second hue if the cover has one, else the same, darker and lighter.
  const second = order[1].weight > first.weight * 0.15 ? colour(order[1]) : [h, s, l];
  const third = order[2].weight > first.weight * 0.1 ? colour(order[2]) : second;
  return [
    css([h, clamp(s, 0.25, 0.75), clamp(l, 0.36, 0.56)]),
    css([second[0], clamp(second[1], 0.2, 0.6), 0.21]),
    css([third[0], clamp(third[1], 0.25, 0.85), 0.68]),
  ];
};

const readCover = (picture: string) =>
  new Promise<string[]>((resolve) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = SIZE;
      canvas.height = SIZE;
      const context = canvas.getContext('2d', { willReadFrequently: true })!;
      context.drawImage(image, 0, 0, SIZE, SIZE);
      try {
        resolve(pickColours(context.getImageData(0, 0, SIZE, SIZE).data));
      } catch {
        resolve(DEFAULT);
      }
    };
    image.onerror = () => resolve(DEFAULT);
    image.src = `${COVER_URL}${encodeURIComponent(picture)}/120x120.jpg`;
  });

const show = (colours: string[]) =>
  colours.forEach((colour, i) =>
    document.documentElement.style.setProperty(`--dze-c${i + 1}`, colour)
  );

export const initializeCoverColours = () => {
  show(DEFAULT);
  let shown = '';
  setInterval(async () => {
    const song = (window as ViewWindow).dzPlayer?.getCurrentSong();
    const picture = song && 'ALB_PICTURE' in song ? song.ALB_PICTURE : '';
    if (picture === shown || !picture) return;
    shown = picture;
    const colours = await readCover(picture);
    if (picture === shown) show(colours);
  }, INTERVAL);
};
