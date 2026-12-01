// Keyboard and mouse input, read every frame. The game never depends on which device
// the player uses: arrows move the plot cursor, Enter/Space uses the tool in hand, 1-5 pick
// a seed packet, W picks the watering can, E ends the day, and a click does the same work
// as the matching key. Clicks on the toolbar pick tools; clicks on a plot move the cursor
// there and use the tool.
import { BEDS, CROPS } from './config.js';
import { TOOL_CAN } from './world.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_ANY = 8;

export function createInput(canvas, world) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, clicked: false, down: false };

  function scale() {
    const rect = canvas.getBoundingClientRect();
    return { x: 1280 / rect.width, y: 720 / rect.height };
  }

  function plotFromPoint(px, py) {
    const col = Math.floor((px - BEDS.x) / (BEDS.plot + BEDS.gap));
    const row = Math.floor((py - BEDS.y) / (BEDS.plot + BEDS.gap));
    const insideX = px >= BEDS.x && col >= 0 && col < BEDS.cols
      && px < BEDS.x + col * (BEDS.plot + BEDS.gap) + BEDS.plot;
    const insideY = py >= BEDS.y && row >= 0 && row < BEDS.rows
      && py < BEDS.y + row * (BEDS.plot + BEDS.gap) + BEDS.plot;
    return insideX && insideY ? { col, row } : null;
  }

  function toolbarHit(px, py) {
    // Toolbar slots: five seed packets then the watering can, along the bottom.
    const y0 = 640, y1 = 700, slotW = 118, gap = 10, x0 = 52;
    if (py < y0 || py > y1) return -1;
    for (let i = 0; i <= CROPS.length; i += 1) {
      const x = x0 + i * (slotW + gap);
      if (px >= x && px < x + slotW) return i;
    }
    return -1;
  }

  function endDayHit(px, py) {
    // The End Day button sits at the bottom right.
    return px >= 1080 && px <= 1228 && py >= 640 && py <= 700;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    pressed.add(event.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  }
  function onKeyUp(event) { keys.delete(event.code); }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    const s = scale();
    mouse.x = (event.clientX - rect.left) * s.x;
    mouse.y = (event.clientY - rect.top) * s.y;
  }
  function onMouseDown(event) {
    onMouseMove(event);
    mouse.down = true;
    mouse.clicked = true;
  }
  function onMouseUp() { mouse.down = false; }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  function was(code) {
    const hit = pressed.has(code);
    if (hit) pressed.delete(code);
    return hit;
  }

  function read() {
    const state = world.state;
    const actions = new Set();
    if (was('Enter') || was('Space')) actions.add(ACTION_CONFIRM);
    if (was('KeyP') || was('Escape')) actions.add(ACTION_PAUSE);
    if (was('KeyE')) actions.add(ACTION_END_DAY);
    if (pressed.size > 0) actions.add(ACTION_ANY);
    for (let i = 0; i < CROPS.length; i += 1) {
      if (was(`Digit${i + 1}`) || was(`Numpad${i + 1}`)) state.tool = i;
    }
    if (was('KeyW')) state.tool = TOOL_CAN;
    if (was('ArrowLeft')) state.cursor.col = Math.max(0, state.cursor.col - 1);
    if (was('ArrowRight')) state.cursor.col = Math.min(BEDS.cols - 1, state.cursor.col + 1);
    if (was('ArrowUp')) state.cursor.row = Math.max(0, state.cursor.row - 1);
    if (was('ArrowDown')) state.cursor.row = Math.min(BEDS.rows - 1, state.cursor.row + 1);
    if (mouse.clicked) {
      mouse.clicked = false;
      const tool = toolbarHit(mouse.x, mouse.y);
      if (tool >= 0) state.tool = tool;
      else if (endDayHit(mouse.x, mouse.y)) actions.add(ACTION_END_DAY);
      else {
        const plot = plotFromPoint(mouse.x, mouse.y);
        if (plot) {
          state.cursor = plot;
          actions.add(ACTION_CONFIRM);
        }
      }
    }
    // Hovering a plot with the mouse moves the cursor there, so the can follows the hand.
    const hover = plotFromPoint(mouse.x, mouse.y);
    if (hover && !mouse.down) state.cursor = hover;
    return actions;
  }

  return { read, keys };
}
