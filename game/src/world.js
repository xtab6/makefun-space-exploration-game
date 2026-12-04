// Sector state: the ship, the bodies, the hazards, the mission clock.
// Pure state + step logic; rendering lives in render.js, input in input.js.

import { WORLD, SHIP, PLANETS, STATIONS, ANOMALIES, ASTEROID_BELTS, STAR, FLARE, SCAN_TIME, SCORE_PER_SURVEY, SCORE_PER_ANOMALY } from './config.js';
import { makeRng, range } from './random.js';

export function createWorld() {
  const rng = makeRng(WORLD.seed);
  const asteroids = [];
  for (const belt of ASTEROID_BELTS) {
    for (let i = 0; i < belt.count; i++) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * belt.radius;
      asteroids.push({
        x: belt.x + Math.cos(a) * d,
        y: belt.y + Math.sin(a) * d,
        radius: range(rng, 9, 22),
        angle: rng() * Math.PI * 2,
        spin: range(rng, -0.7, 0.7),
        vx: range(rng, -9, 9),
        vy: range(rng, -9, 9),
        shade: 0.75 + rng() * 0.4,
      });
    }
  }

  return {
    time: 0,
    state: 'title', // title | playing | paused | complete | failed
    ship: {
      x: STATIONS[0].x + 130, y: STATIONS[0].y,
      vx: 0, vy: 0, angle: 0,
      fuel: SHIP.fuelMax, hull: SHIP.hullMax,
    },
    planets: PLANETS.map((p) => ({ ...p, surveyed: false, scanProgress: 0 })),
    anomalies: ANOMALIES.map((a) => ({ ...a, surveyed: false, scanProgress: 0 })),
    stations: STATIONS.map((s) => ({ ...s })),
    asteroids,
    navTarget: null, // {x, y} set by mouse click; autopilot steers to it
    scanIntent: null, // body the pilot clicked: fly there and scan it on arrival
    he3: 0,
    score: 0,
    surveyedCount: 0,
    log: [],
    flare: { nextAt: FLARE.firstAt, phase: 'calm', t: 0 }, // calm | warn | flare
    shake: 0,
    scanTarget: null, // body currently being scanned
    floaters: [], // {x, y, text, color, life} rising labels
    muted: false,
    startedAt: 0,
  };
}

export function logLine(world, tag, text, color) {
  world.log.unshift({ t: world.time, tag, text, color: color || '#cfe8ff' });
  if (world.log.length > 40) world.log.length = 40;
}

export function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 1.6 });
}

function nearestBody(world, maxDist) {
  const s = world.ship;
  let best = null;
  let bestD = maxDist;
  const consider = (body) => {
    if (body.surveyed) return;
    const d = Math.hypot(body.x - s.x, body.y - s.y) - (body.radius || 0);
    if (d < bestD) { bestD = d; best = body; }
  };
  world.planets.forEach(consider);
  world.anomalies.forEach(consider);
  return best;
}

export function scanReady(world) {
  return nearestBody(world, SHIP.scanRange);
}

function surveyBody(world, body) {
  body.surveyed = true;
  body.scanProgress = 0;
  if (world.scanIntent === body) world.scanIntent = null;
  if (body.he3) {
    world.he3 += body.he3;
    world.score += SCORE_PER_SURVEY;
    world.surveyedCount++;
    addFloater(world, body.x, body.y - body.radius - 18, `+${body.he3} He-3`, '#ffd166');
    logLine(world, 'SURVEY', `${body.name} surveyed — ${body.flavour}`, '#ffd166');
  } else {
    world.he3 += body.bonus;
    world.score += SCORE_PER_ANOMALY;
    addFloater(world, body.x, body.y - 30, `+${body.bonus} salvage`, '#9fe8ff');
    logLine(world, 'ANOMALY', `${body.name} logged — ${body.flavour}`, '#9fe8ff');
  }
  if (world.surveyedCount === PLANETS.length) {
    world.state = 'complete';
    logLine(world, 'SECTOR', 'All eight worlds surveyed. Sector complete — fine flying, pilot.', '#7dff9e');
  }
}

function stepFlare(world, dt) {
  const f = world.flare;
  if (f.phase === 'calm') {
    if (world.time >= f.nextAt) {
      f.phase = 'warn';
      f.t = FLARE.warnSecs;
      logLine(world, 'WARNING', 'Solar flare building on Helios Prime — brace for the push.', '#ff9d5c');
    }
  } else if (f.phase === 'warn') {
    f.t -= dt;
    if (f.t <= 0) { f.phase = 'flare'; f.t = FLARE.flareSecs; }
  } else {
    f.t -= dt;
    const s = world.ship;
    const dx = s.x - STAR.x;
    const dy = s.y - STAR.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    s.vx += (dx / d) * FLARE.push * dt;
    s.vy += (dy / d) * FLARE.push * dt;
    if (f.t <= 0) {
      f.phase = 'calm';
      f.nextAt = world.time + FLARE.period;
      logLine(world, 'SYSTEM', 'Flare passed. Helios Prime settles back to a simmer.', '#cfe8ff');
    }
  }
}

export function stepWorld(world, input, dt) {
  if (world.state !== 'playing') return;
  world.time += dt;
  const s = world.ship;

  // --- steering: keyboard thrust is directional; mouse click sets an autopilot target
  let ax = 0;
  let ay = 0;
  let thrusting = false;
  if (input.left) { ax -= 1; thrusting = true; }
  if (input.right) { ax += 1; thrusting = true; }
  if (input.thrust) { ay -= 1; thrusting = true; }
  if (input.brake) { ay += 1; thrusting = true; }
  if (world.navTarget) {
    const dx = world.navTarget.x - s.x;
    const dy = world.navTarget.y - s.y;
    const d = Math.hypot(dx, dy);
    if (d < 26) {
      world.navTarget = null;
    } else {
      ax += (dx / d) * 0.9;
      ay += (dy / d) * 0.9;
      thrusting = true;
    }
  }
  const mag = Math.hypot(ax, ay);
  if (mag > 0) {
    ax /= mag;
    ay /= mag;
    if (Math.abs(ax) > 0.05 || Math.abs(ay) > 0.05) {
      s.angle = Math.atan2(ay, ax);
    }
  }

  const flareOn = world.flare.phase === 'flare';
  const drain = SHIP.fuelDrain * (flareOn ? FLARE.drainMul : 1);
  if (thrusting && s.fuel > 0) {
    s.vx += ax * SHIP.accel * dt;
    s.vy += ay * SHIP.accel * dt;
    s.fuel = Math.max(0, s.fuel - drain * dt);
  } else if (s.fuel <= 0) {
    // Emergency reserve cell trickles back so a dry pilot is never stranded.
    s.fuel = Math.min(SHIP.fuelReserve, s.fuel + 1.6 * dt);
    if (s.fuel >= SHIP.fuelReserve) logLine(world, 'SYSTEM', 'Emergency cell charged. Thrust restored — mind the gauge.', '#cfe8ff');
  }

  // Drag + speed cap, then integrate.
  const damp = Math.exp(-SHIP.drag * dt);
  s.vx *= damp;
  s.vy *= damp;
  const speed = Math.hypot(s.vx, s.vy);
  if (speed > SHIP.maxSpeed) {
    s.vx = (s.vx / speed) * SHIP.maxSpeed;
    s.vy = (s.vy / speed) * SHIP.maxSpeed;
  }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.x = Math.max(30, Math.min(WORLD.width - 30, s.x));
  s.y = Math.max(30, Math.min(WORLD.height - 30, s.y));

  // --- refuel at stations
  for (const st of world.stations) {
    if (Math.hypot(st.x - s.x, st.y - s.y) < SHIP.refuelRange && s.fuel < SHIP.fuelMax) {
      s.fuel = Math.min(SHIP.fuelMax, s.fuel + SHIP.refuelRate * dt);
    }
  }

  // --- scanning: hold E (or click a body) near an unsurveyed body
  const target = nearestBody(world, SHIP.scanRange);
  const wantScan = input.scan || (world.scanIntent && world.scanIntent === target);
  if (target && wantScan) {
    world.scanTarget = target;
    target.scanProgress += dt / SCAN_TIME;
    if (target.scanProgress >= 1) surveyBody(world, target);
  } else {
    world.scanTarget = null;
    if (target) target.scanProgress = Math.max(0, target.scanProgress - dt * 2);
  }

  // --- asteroids drift, spin, and hurt
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.angle += a.spin * dt;
    if (a.x < 20 || a.x > WORLD.width - 20) a.vx *= -1;
    if (a.y < 20 || a.y > WORLD.height - 20) a.vy *= -1;
    const d = Math.hypot(a.x - s.x, a.y - s.y);
    if (d < a.radius + SHIP.radius) {
      // Shove the ship clear and take hull damage.
      const nx = (s.x - a.x) / Math.max(1, d);
      const ny = (s.y - a.y) / Math.max(1, d);
      s.x = a.x + nx * (a.radius + SHIP.radius + 2);
      s.y = a.y + ny * (a.radius + SHIP.radius + 2);
      s.vx = nx * 190;
      s.vy = ny * 190;
      s.hull = Math.max(0, s.hull - 8);
      world.shake = 0.5;
      addFloater(world, s.x, s.y - 26, 'HULL -8', '#ff6b5e');
      logLine(world, 'HAZARD', 'Rock strike on the hull. Plating held — fly cleaner.', '#ff6b5e');
      if (s.hull <= 0) {
        world.state = 'failed';
        logLine(world, 'MISSION', 'Kestrel is down. The sector keeps its secrets — for now.', '#ff6b5e');
      }
    }
  }

  stepFlare(world, dt);

  for (const f of world.floaters) { f.life -= dt; f.y -= 22 * dt; }
  world.floaters = world.floaters.filter((f) => f.life > 0);
  world.shake = Math.max(0, world.shake - dt * 1.4);
}

export function startMission(world) {
  world.state = 'playing';
  world.time = 0;
  logLine(world, 'SYSTEM', 'Kestrel away from Relay Kestrel. Survey all eight worlds of the Astraeus sector.', '#cfe8ff');
  logLine(world, 'SYSTEM', 'Fly with WASD or arrows, click to set a course, hold E near a world to scan it.', '#cfe8ff');
}

export function resetMission(world) {
  const fresh = createWorld();
  Object.assign(world, fresh);
}
