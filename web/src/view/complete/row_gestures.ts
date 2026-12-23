import { activeCompleteTheme } from './active';

// Drag a row of covers with the mouse. Rows already scroll with a touchpad or
// a finger: with a mouse, Deezer only offers arrows.

const SECTION = '[data-testid="section-renderer"]';
// Below this, it is a click.
const DRAG_DISTANCE = 6;
// How far a quick flick carries on, in milliseconds of its speed.
const FLICK_TIME = 220;

type Drag = {
  row: HTMLElement;
  x: number;
  y: number;
  scrollLeft: number;
  lastX: number;
  lastTime: number;
  speed: number;
};

const rowOf = (target: EventTarget | null) => {
  if (activeCompleteTheme() === null || !(target instanceof Element)) {
    return null;
  }
  const section = target.closest(SECTION);
  if (section === null) return null;
  for (let e = target; e !== section; e = e.parentElement!) {
    if (
      e.scrollWidth > e.clientWidth + 1 &&
      /auto|scroll/.test(getComputedStyle(e).overflowX)
    ) {
      return e as HTMLElement;
    }
  }
  return null;
};

export const initializeRowGestures = () => {
  let drag: Drag | null = null;
  let dragged = false;

  const release = () => {
    if (drag === null) return;
    const { row, speed } = drag;
    drag = null;
    if (!dragged) return;
    // Deezer's own snapping and smooth scrolling take over again.
    row.style.removeProperty('scroll-snap-type');
    row.style.removeProperty('scroll-behavior');
    row.scrollBy({ left: -speed * FLICK_TIME, behavior: 'smooth' });
    // The click comes right after: forget the drag once it has gone by.
    setTimeout(() => {
      dragged = false;
    });
  };

  document.addEventListener(
    'pointerdown',
    (event) => {
      dragged = false;
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      const row = rowOf(event.target);
      if (row === null) return;
      drag = {
        row,
        x: event.clientX,
        y: event.clientY,
        scrollLeft: row.scrollLeft,
        lastX: event.clientX,
        lastTime: event.timeStamp,
        speed: 0,
      };
    },
    true
  );

  document.addEventListener(
    'pointermove',
    (event) => {
      if (drag === null) return;
      // Released outside the window.
      if (event.buttons === 0) {
        release();
        return;
      }
      const x = event.clientX - drag.x;
      if (!dragged) {
        if (
          Math.abs(x) < DRAG_DISTANCE ||
          Math.abs(x) < Math.abs(event.clientY - drag.y)
        ) {
          return;
        }
        dragged = true;
        drag.row.style.setProperty('scroll-snap-type', 'none', 'important');
        drag.row.style.setProperty('scroll-behavior', 'auto', 'important');
      }
      drag.row.scrollLeft = drag.scrollLeft - x;
      const elapsed = event.timeStamp - drag.lastTime;
      if (elapsed > 0) {
        drag.speed = (event.clientX - drag.lastX) / elapsed;
        drag.lastX = event.clientX;
        drag.lastTime = event.timeStamp;
      }
    },
    true
  );

  document.addEventListener(
    'pointerup',
    (event) => {
      // Held still before letting go: no flick.
      if (drag !== null && event.timeStamp - drag.lastTime > 80) drag.speed = 0;
      release();
    },
    true
  );
  document.addEventListener('pointercancel', release, true);

  // Releasing the mouse over a cover must not open it.
  document.addEventListener(
    'click',
    (event) => {
      if (!dragged || !event.isTrusted) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true
  );

  // Otherwise the browser starts dragging the picture or the link itself.
  document.addEventListener(
    'dragstart',
    (event) => {
      if (rowOf(event.target) !== null) event.preventDefault();
    },
    true
  );
};
