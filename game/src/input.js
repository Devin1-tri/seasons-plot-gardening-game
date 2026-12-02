// Input: keyboard and mouse mapped to the game's verbs. Nothing here touches the world; it only
// records what the player asked for, which main.js applies one fixed step at a time.
import { BED_COUNT, CROPS, FIELD, PLOT } from './config.js';
import { bedRect } from './render.js';

/** The key each seed is bound to, in drawer order. */
export const SEED_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'];
export const CROP_KEYS = Object.keys(CROPS);

export function makeInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: FIELD.width / 2,
    mouseY: FIELD.height / 2,
    clicked: false,
    /** Edge-triggered verbs, cleared by main.js after it applies them. */
    wants: { plant: false, water: false, harvest: false, sell: false, refill: false, start: false, nextCrop: 0 },
  };

  const onKey = (e) => {
    if (e.repeat) return;
    input.keys.add(e.code);
    if (e.code === 'Space') { input.wants.plant = true; input.wants.start = true; e.preventDefault(); }
    if (e.code === 'KeyE') input.wants.water = true;
    if (e.code === 'KeyF') input.wants.harvest = true;
    if (e.code === 'KeyS') input.wants.sell = true;
    if (e.code === 'KeyR') input.wants.refill = true;
    const seedIndex = SEED_KEYS.indexOf(e.code);
    if (seedIndex >= 0) input.wants.nextCrop = seedIndex;
  };
  const onKeyUp = (e) => input.keys.delete(e.code);

  const onMove = (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * FIELD.width;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * FIELD.height;
  };
  const onClick = (e) => {
    onMove(e);
    input.clicked = true;
    input.wants.plant = true;
    input.wants.start = true;
  };

  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mousedown', onClick);

  return {
    input,
    dispose() {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousemove', onMove);
      canvas.removeEventListener('mousedown', onClick);
    },
  };
}

/** Which bed the pointer is over, or null. */
export function bedUnderPointer(x, y) {
  for (let i = 0; i < BED_COUNT; i += 1) {
    const bed = { index: i, row: Math.floor(i / PLOT_COLS()), col: i % PLOT_COLS() };
    const r = bedRect(bed);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return null;
}

function PLOT_COLS() {
  return Math.ceil(BED_COUNT / 2);
}

export function moveVector(input) {
  let dx = 0;
  let dy = 0;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) dx -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) dx += 1;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) dy -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) dy += 1;
  if (input.keys.has('KeyS') && !input.keys.has('ShiftLeft')) {
    // S alone is "sell", not "walk down"; walking down uses the down arrow
    dy = input.keys.has('ArrowDown') ? 1 : dy;
  }
  return { dx, dy };
}
