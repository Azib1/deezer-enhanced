// Refraction: what lies behind a capsule of glass bends along its edge.

const MARGIN = 24;
const STRENGTH = 56;
let count = 0;

const drawMap = (width: number, height: number, radius: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(width, height);
  const edge = Math.min(MARGIN, height / 3);
  for (let j = 0; j < height; j += 1) {
    for (let i = 0; i < width; i += 1) {
      const x = i + 0.5 - width / 2;
      const y = j + 0.5 - height / 2;
      const qx = Math.abs(x) - (width / 2 - radius);
      const qy = Math.abs(y) - (height / 2 - radius);
      const mx = Math.max(qx, 0);
      const my = Math.max(qy, 0);
      const length = Math.hypot(mx, my);
      const distance = radius - length - Math.min(Math.max(qx, qy), 0);
      let nx = qx > qy ? 1 : 0;
      let ny = 1 - nx;
      if (length > 0) {
        nx = mx / length;
        ny = my / length;
      }
      const k = distance < edge ? (1 - Math.max(distance, 0) / edge) ** 2 : 0;
      const o = (j * width + i) * 4;
      image.data[o] = 128 - nx * Math.sign(x) * k * 127;
      image.data[o + 1] = 128 - ny * Math.sign(y) * k * 127;
      image.data[o + 2] = 128;
      image.data[o + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
};

/**
 * Bends the background behind `element`, and follows its size. The filter is
 * kept next to it: a url(#id) is looked up in the same tree.
 */
export const refract = (element: HTMLElement) => {
  count += 1;
  const id = `dze-lens-${count}`;
  const holder = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  holder.setAttribute('width', '0');
  holder.setAttribute('height', '0');
  holder.style.cssText = 'position:absolute;pointer-events:none';
  const parent = element.getRootNode();
  (parent instanceof ShadowRoot ? parent : document.body).appendChild(holder);

  let shown = '';
  const draw = () => {
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    const size = `${width}x${height}`;
    if (width === 0 || height === 0 || size === shown) return;
    shown = size;
    const radius = Math.min(
      parseFloat(getComputedStyle(element).borderRadius) || 0,
      width / 2,
      height / 2
    );
    holder.innerHTML = `<filter id="${id}" x="0" y="0" width="${width}" height="${height}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${drawMap(width, height, radius)}" x="0" y="0" width="${width}" height="${height}" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${STRENGTH}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
    element.style.setProperty('--dze-lens', `url(#${id}) blur(7px) saturate(165%)`);
  };
  let timer: number | undefined;
  const observer = new ResizeObserver(() => {
    clearTimeout(timer);
    timer = window.setTimeout(draw, 150);
  });
  observer.observe(element);
  return () => {
    observer.disconnect();
    clearTimeout(timer);
    element.style.removeProperty('--dze-lens');
    holder.remove();
  };
};
