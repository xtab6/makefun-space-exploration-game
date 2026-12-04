// Keyboard + mouse input. The canvas reports clicks in screen space;
// the game converts them to world space using the camera in render.js.

import { KEYS, SHIP } from './config.js';

export function createInput(canvas, toWorld, findBodyAt) {
  const input = {
    thrust: false, brake: false, left: false, right: false, scan: false,
    clickedAt: null, // {x, y} world coords of the latest click, consumed by main.js
    clickedBody: null, // body object clicked, if the click landed on one
    anyKey: false,
    pausePressed: false, mutePressed: false, restartPressed: false, startPressed: false,
  };

  const down = new Set();
  const keyMap = new Map();
  for (const code of KEYS.thrust) keyMap.set(code, 'thrust');
  for (const code of KEYS.brake) keyMap.set(code, 'brake');
  for (const code of KEYS.left) keyMap.set(code, 'left');
  for (const code of KEYS.right) keyMap.set(code, 'right');
  for (const code of KEYS.scan) keyMap.set(code, 'scan');

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    down.add(e.code);
    const action = keyMap.get(e.code);
    if (action) input[action] = true;
    if (KEYS.pause.includes(e.code)) input.pausePressed = true;
    if (KEYS.mute.includes(e.code)) input.mutePressed = true;
    if (KEYS.restart.includes(e.code)) input.restartPressed = true;
    if (KEYS.start.includes(e.code)) input.startPressed = true;
    input.anyKey = true;
  });
  window.addEventListener('keyup', (e) => {
    down.delete(e.code);
    const action = keyMap.get(e.code);
    if (action) input[action] = false;
  });
  window.addEventListener('blur', () => {
    down.clear();
    input.thrust = input.brake = input.left = input.right = input.scan = false;
  });

  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const sy = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const world = toWorld(sx, sy);
    input.clickedAt = world;
    input.clickedBody = findBodyAt ? findBodyAt(world.x, world.y) : null;
  });

  // A click on a body also counts as holding the scan key while in range.
  input.scanHeld = () => down.has('KeyE') || !!input.clickedBody;
  input.nearStation = (ship, stations) => stations.some(
    (st) => Math.hypot(st.x - ship.x, st.y - ship.y) < SHIP.refuelRange,
  );
  return input;
}

export function consumePresses(input) {
  const pressed = {
    pause: !!input.pausePressed,
    mute: !!input.mutePressed,
    restart: !!input.restartPressed,
    start: !!input.startPressed,
  };
  input.pausePressed = input.mutePressed = input.restartPressed = input.startPressed = false;
  return pressed;
}
