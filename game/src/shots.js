// Deterministic screenshot scenes (?shot=1..4).
// Each scene stages the world, then main.js steps it a fixed number of
// ticks and renders one frame, so every screenshot is reproducible.

import { logLine, addFloater, startMission } from './world.js';

function seedLog(world) {
  world.time = 0;
  startMission(world);
}

function surveySilent(world, planetId, he3) {
  const p = world.planets.find((pl) => pl.id === planetId);
  p.surveyed = true;
  p.scanProgress = 0;
  world.he3 += he3;
  world.score += 100;
  world.surveyedCount++;
}

export function applyShot(world, shot) {
  seedLog(world);
  const s = world.ship;

  if (shot === 1) {
    // Sector overview: whole map, ship at home relay, log open.
    world.time = 8;
    logLine(world, 'SYSTEM', 'Long-range sweep: eight worlds, two stations, three anomalies on the board.', '#cfe8ff');
    return { x: 1700, y: 1080, zoom: 0.42, follow: false };
  }

  if (shot === 2) {
    // Mid-flight at Ilya-2, scan ring half full, one world already surveyed.
    surveySilent(world, 'vesska', 42);
    world.time = 132;
    logLine(world, 'SURVEY', 'Vesska surveyed — Dune seas of glass sand. Old riverbeds, no water — but the regolith hums with helium-3.', '#ffd166');
    const ilya = world.planets.find((p) => p.id === 'ilya');
    s.x = ilya.x - 165;
    s.y = ilya.y + 105;
    s.vx = 60;
    s.vy = -30;
    s.angle = Math.atan2(ilya.y - s.y, ilya.x - s.x);
    s.fuel = 78;
    world.scanTarget = ilya;
    ilya.scanProgress = 0.55;
    world.navTarget = { x: ilya.x - ilya.radius - 60, y: ilya.y + 40 };
    return { x: s.x, y: s.y, zoom: 1, follow: true };
  }

  if (shot === 3) {
    // Resource pickup: Korvath just surveyed, +38 He-3 floater rising.
    surveySilent(world, 'vesska', 42);
    surveySilent(world, 'korvath', 38);
    world.time = 241;
    logLine(world, 'SURVEY', 'Vesska surveyed — Dune seas of glass sand. Old riverbeds, no water — but the regolith hums with helium-3.', '#ffd166');
    logLine(world, 'SURVEY', 'Korvath surveyed — Lava rivers braid the night side. Helium-3 vents where the crust is thinnest.', '#ffd166');
    const korvath = world.planets.find((p) => p.id === 'korvath');
    s.x = korvath.x - 190;
    s.y = korvath.y + 120;
    s.vx = 40;
    s.vy = 10;
    s.angle = Math.atan2(korvath.y - s.y, korvath.x - s.x);
    s.fuel = 61;
    addFloater(world, korvath.x, korvath.y - korvath.radius - 18, '+38 He-3', '#ffd166');
    return { x: s.x, y: s.y, zoom: 1, follow: true };
  }

  // shot 4 (default): sector complete — every world surveyed, summary panel.
  for (const p of world.planets) surveySilent(world, p.id, p.he3);
  world.time = 487;
  logLine(world, 'SURVEY', 'Nhal surveyed — One storm that never ends, wider than a moon. Its eye is calm — and full of helium-3.', '#ffd166');
  logLine(world, 'SECTOR', 'All eight worlds surveyed. Sector complete — fine flying, pilot.', '#7dff9e');
  world.state = 'complete';
  s.x = 1700;
  s.y = 1100;
  s.fuel = 44;
  s.hull = 92;
  return { x: 1700, y: 1080, zoom: 0.5, follow: false };
}
