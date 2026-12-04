// ASTRAEUS SURVEY — entry point.
// Loop, state machine, click-to-fly, and the deterministic ?shot= scenes.

import { WORLD } from './config.js';
import { createWorld, stepWorld, startMission, resetMission, logLine } from './world.js';
import { createRenderer } from './render.js';
import { createInput, consumePresses } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = WORLD.viewWidth;
canvas.height = WORLD.viewHeight;

const world = createWorld();
const renderer = createRenderer(canvas);
const audio = createAudio();
// Debug/testing handle: lets an automated playtest drive the ship and read
// state (used by the maker's own verification; harmless in the shipped game).
window.__astraeus = { world, input: null, renderer };
const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const shot = shotParam ? Math.min(4, Math.max(1, parseInt(shotParam, 10) || 1)) : 0;

let cameraShot = null;
if (shot) {
  cameraShot = applyShot(world, shot);
}

const input = createInput(
  canvas,
  (sx, sy) => renderer.toWorld(sx, sy),
  (wx, wy) => {
    for (const body of [...world.planets, ...world.anomalies]) {
      if (!body.surveyed && Math.hypot(body.x - wx, body.y - wy) < (body.radius || 30) + 26) return body;
    }
    return null;
  },
);
window.__astraeus.input = input;

let lastScanSound = 0;
let lastFlarePhase = world.flare.phase;

function thrustingNow() {
  return (input.thrust || input.brake || input.left || input.right || !!world.navTarget)
    && world.ship.fuel > 0 && world.state === 'playing';
}

function handleClick() {
  if (!input.clickedAt) return;
  const at = input.clickedAt;
  input.clickedAt = null;
  audio.unlock();
  if (world.state === 'title') {
    audio.click();
    startMission(world);
    return;
  }
  if (world.state === 'complete' || world.state === 'failed') {
    resetMission(world);
    startMission(world);
    return;
  }
  if (world.state !== 'playing') return;
  if (input.clickedBody) {
    const body = input.clickedBody;
    // Fly to a standoff point just outside the body, then scan it.
    const dx = world.ship.x - body.x;
    const dy = world.ship.y - body.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    const stand = (body.radius || 30) + 130;
    world.navTarget = { x: body.x + (dx / d) * stand, y: body.y + (dy / d) * stand };
    world.scanIntent = body;
    audio.click();
  } else {
    world.navTarget = { x: at.x, y: at.y };
    world.scanIntent = null;
    audio.click();
  }
  input.clickedBody = null;
}

function frame(now, prev) {
  const dt = Math.min(0.05, (now - prev) / 1000);
  const pressed = consumePresses(input);
  handleClick();

  if (pressed.mute) {
    world.muted = !world.muted;
    audio.setMuted(world.muted);
    logLine(world, 'SYSTEM', world.muted ? 'Audio muted.' : 'Audio on.', '#cfe8ff');
  }
  if (world.state === 'title' && pressed.start) {
    audio.unlock();
    startMission(world);
  } else if (world.state === 'playing' && pressed.pause) {
    world.state = 'paused';
    audio.setThrust(false);
  } else if (world.state === 'paused' && (pressed.pause || pressed.start)) {
    world.state = 'playing';
  } else if ((world.state === 'complete' || world.state === 'failed') && pressed.restart) {
    resetMission(world);
    startMission(world);
  }

  const wasSurveyed = world.surveyedCount;
  const wasHull = world.ship.hull;
  stepWorld(world, input, dt);
  if (world.surveyedCount > wasSurveyed) audio.surveyed();
  if (world.ship.hull < wasHull) audio.hazard();
  if (world.flare.phase === 'warn' && lastFlarePhase !== 'warn') audio.flareWarn();
  lastFlarePhase = world.flare.phase;

  if (world.scanTarget && world.time - lastScanSound > 0.12) {
    audio.scanTick();
    lastScanSound = world.time;
  }
  audio.setThrust(thrustingNow());

  if (cameraShot) {
    if (cameraShot.follow) {
      renderer.camera.x = world.ship.x;
      renderer.camera.y = world.ship.y;
    } else {
      renderer.camera.x = cameraShot.x;
      renderer.camera.y = cameraShot.y;
    }
    renderer.camera.zoom = cameraShot.zoom;
  } else {
    renderer.followShip(world);
  }
  renderer.render(world, input, world.time, thrustingNow());
  return now;
}

// --- deterministic screenshot mode: fixed steps, one frame, no live loop
if (shot) {
  const dt = 1 / 60;
  // Short runs: long enough to settle motion, short enough to keep the
  // staged scan ring (shot 2) and pickup floater (shot 3) on screen.
  const steps = shot === 1 ? 30 : shot === 2 ? 25 : shot === 3 ? 30 : 1;
  const synth = { thrust: false, brake: false, left: false, right: false, scan: shot === 2, clickedAt: null };
  for (let i = 0; i < steps; i++) {
    if (world.state === 'playing') stepWorld(world, synth, dt);
  }
  if (cameraShot) {
    if (cameraShot.follow) {
      renderer.camera.x = world.ship.x;
      renderer.camera.y = world.ship.y;
    } else {
      renderer.camera.x = cameraShot.x;
      renderer.camera.y = cameraShot.y;
    }
    renderer.camera.zoom = cameraShot.zoom;
  }
  renderer.render(world, input, world.time, false);
  document.title = `ASTRAEUS SURVEY — shot ${shot} ready`;
} else {
  let prev = performance.now();
  const loop = (now) => {
    prev = frame(now, prev);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
