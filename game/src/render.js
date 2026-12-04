// All drawing: starfield, bodies, ship, HUD, log, overlays.
// Canvas 2D only, system fonts, no external assets.

import { WORLD, SHIP, STAR, FLARE } from './config.js';
import { makeRng, range } from './random.js';

const FONT = '"Segoe UI", system-ui, sans-serif';
const MONO = '"Cascadia Mono", "SF Mono", ui-monospace, monospace';

function fmtTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const rng = makeRng(4242);
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 150; i++) {
      stars.push({
        x: rng() * (WORLD.width + 800) - 400,
        y: rng() * (WORLD.height + 800) - 400,
        r: range(rng, 0.5, layer === 0 ? 1.1 : layer === 1 ? 1.7 : 2.4),
        a: range(rng, 0.35, 0.95),
        tw: range(rng, 0, Math.PI * 2),
        layer,
      });
    }
  }
  const nebulae = [];
  const nebCols = ['88,60,180', '30,120,140', '180,90,40', '40,80,180', '150,60,120'];
  for (let i = 0; i < 16; i++) {
    nebulae.push({
      x: rng() * WORLD.width, y: rng() * WORLD.height,
      r: range(rng, 260, 640), col: nebCols[i % nebCols.length], a: range(rng, 0.05, 0.11),
    });
  }

  const camera = { x: WORLD.width / 2, y: WORLD.height / 2, zoom: 1 };

  function toWorld(sx, sy) {
    return {
      x: camera.x + (sx - WORLD.viewWidth / 2) / camera.zoom,
      y: camera.y + (sy - WORLD.viewHeight / 2) / camera.zoom,
    };
  }

  function followShip(world) {
    const s = world.ship;
    camera.x = s.x;
    camera.y = s.y;
    camera.zoom = 1;
  }

  function drawBackground(t) {
    ctx.fillStyle = '#04060f';
    ctx.fillRect(0, 0, WORLD.viewWidth, WORLD.viewHeight);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const n of nebulae) {
      const sx = (n.x - camera.x * 0.25) * camera.zoom + WORLD.viewWidth / 2;
      const sy = (n.y - camera.y * 0.25) * camera.zoom + WORLD.viewHeight / 2;
      const r = n.r * camera.zoom;
      if (sx < -r || sx > WORLD.viewWidth + r || sy < -r || sy > WORLD.viewHeight + r) continue;
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      g.addColorStop(0, `rgba(${n.col},${n.a})`);
      g.addColorStop(1, `rgba(${n.col},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
    }
    ctx.restore();
    for (const st of stars) {
      const par = 0.35 + st.layer * 0.3;
      const sx = (st.x - camera.x * par) * camera.zoom + WORLD.viewWidth / 2;
      const sy = (st.y - camera.y * par) * camera.zoom + WORLD.viewHeight / 2;
      if (sx < -4 || sx > WORLD.viewWidth + 4 || sy < -4 || sy > WORLD.viewHeight + 4) continue;
      const tw = 0.75 + 0.25 * Math.sin(t * 1.7 + st.tw);
      ctx.globalAlpha = st.a * tw;
      ctx.fillStyle = '#dfeaff';
      ctx.beginPath();
      ctx.arc(sx, sy, st.r * camera.zoom, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawStar(t) {
    const sx = (STAR.x - camera.x) * camera.zoom + WORLD.viewWidth / 2;
    const sy = (STAR.y - camera.y) * camera.zoom + WORLD.viewHeight / 2;
    const r = STAR.radius * camera.zoom;
    const pulse = 1 + 0.03 * Math.sin(t * 0.8);
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 3.2);
    g.addColorStop(0, 'rgba(255,214,120,0.85)');
    g.addColorStop(0.25, 'rgba(255,160,60,0.35)');
    g.addColorStop(1, 'rgba(255,120,30,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 3.2, 0, Math.PI * 2);
    ctx.fill();
    const core = ctx.createRadialGradient(sx - r * 0.2, sy - r * 0.2, 0, sx, sy, r * pulse);
    core.addColorStop(0, '#fff6d8');
    core.addColorStop(0.55, '#ffb347');
    core.addColorStop(1, '#e86a1c');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(sx, sy, r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.9)';
    ctx.font = `600 ${Math.max(11, 13 * camera.zoom)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('HELIOS PRIME', sx, sy + r + 22);
  }

  function drawPlanet(p, t) {
    const sx = (p.x - camera.x) * camera.zoom + WORLD.viewWidth / 2;
    const sy = (p.y - camera.y) * camera.zoom + WORLD.viewHeight / 2;
    const r = p.radius * camera.zoom;
    if (sx < -r * 3 || sx > WORLD.viewWidth + r * 3 || sy < -r * 3 || sy > WORLD.viewHeight + r * 3) return;

    // Atmosphere glow.
    const glow = ctx.createRadialGradient(sx, sy, r * 0.9, sx, sy, r * 1.45);
    glow.addColorStop(0, p.accent + '44');
    glow.addColorStop(1, p.accent + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Body: light from the star's direction.
    const lx = (STAR.x - p.x);
    const ly = (STAR.y - p.y);
    const ll = Math.max(1, Math.hypot(lx, ly));
    const gx = sx - (lx / ll) * r * 0.45;
    const gy = sy - (ly / ll) * r * 0.45;
    const body = ctx.createRadialGradient(gx, gy, r * 0.1, sx, sy, r);
    body.addColorStop(0, p.light);
    body.addColorStop(0.45, p.base);
    body.addColorStop(1, p.dark);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();

    // Surface bands or craters.
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.clip();
    if (p.bands) {
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = p.dark;
      for (let i = -2; i <= 2; i++) {
        const by = sy + i * r * 0.42 + Math.sin(t * 0.2 + i) * 2;
        ctx.fillRect(sx - r, by - r * 0.09, r * 2, r * 0.18);
      }
      ctx.globalAlpha = 1;
    } else if (p.id === 'tarsis') {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = p.dark;
      const craters = [[-0.4, -0.3, 0.22], [0.3, 0.2, 0.3], [0.1, -0.5, 0.16], [-0.1, 0.45, 0.2]];
      for (const [cx, cy, cr] of craters) {
        ctx.beginPath();
        ctx.arc(sx + cx * r, sy + cy * r, cr * r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (p.id === 'korvath') {
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = '#ffcf5c';
      ctx.lineWidth = Math.max(1.5, 2 * camera.zoom);
      ctx.beginPath();
      ctx.moveTo(sx - r * 0.5, sy - r * 0.1);
      ctx.quadraticCurveTo(sx, sy + r * 0.3, sx + r * 0.55, sy - r * 0.35);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // Night-side shade away from the star.
    const shade = ctx.createRadialGradient(sx + (lx / ll) * r * 0.7, sy + (ly / ll) * r * 0.7, r * 0.2, sx, sy, r * 1.15);
    shade.addColorStop(0, 'rgba(2,4,12,0.55)');
    shade.addColorStop(1, 'rgba(2,4,12,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
    ctx.restore();

    // Ring for Ostara.
    if (p.ring) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(-0.42);
      ctx.strokeStyle = 'rgba(230,210,255,0.75)';
      ctx.lineWidth = Math.max(2, 5 * camera.zoom);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.7, r * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(230,210,255,0.3)';
      ctx.lineWidth = Math.max(1, 2 * camera.zoom);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.95, r * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Surveyed check ring / scan hint ring.
    if (p.surveyed) {
      ctx.strokeStyle = '#7dff9e';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(sx, sy, r + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Label.
    ctx.font = `700 ${Math.max(11, 14 * camera.zoom)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#eef6ff';
    ctx.fillText(p.name.toUpperCase(), sx, sy + r + 20);
    ctx.font = `400 ${Math.max(10, 11 * camera.zoom)}px ${FONT}`;
    ctx.fillStyle = p.surveyed ? '#7dff9e' : '#9fc4e8';
    ctx.fillText(p.surveyed ? '✓ SURVEYED' : p.kind, sx, sy + r + 36);
  }

  function drawStation(st, t) {
    const sx = (st.x - camera.x) * camera.zoom + WORLD.viewWidth / 2;
    const sy = (st.y - camera.y) * camera.zoom + WORLD.viewHeight / 2;
    if (sx < -120 || sx > WORLD.viewWidth + 120 || sy < -120 || sy > WORLD.viewHeight + 120) return;
    const blink = 0.5 + 0.5 * Math.sin(t * 3);
    ctx.strokeStyle = '#57d8ff';
    ctx.lineWidth = 2;
    ctx.fillStyle = 'rgba(20,60,90,0.9)';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const px = sx + Math.cos(a) * 26;
      const py = sy + Math.sin(a) * 26;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx - 44, sy);
    ctx.lineTo(sx + 44, sy);
    ctx.stroke();
    ctx.fillStyle = `rgba(255,220,120,${0.4 + blink * 0.6})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#bfe9ff';
    ctx.fillText(st.name.toUpperCase(), sx, sy + 44);
    ctx.font = `400 11px ${FONT}`;
    ctx.fillStyle = '#7fb8d8';
    ctx.fillText('FUEL · DOCK IN RANGE', sx, sy + 60);
  }

  function drawAnomaly(a, t) {
    const sx = (a.x - camera.x) * camera.zoom + WORLD.viewWidth / 2;
    const sy = (a.y - camera.y) * camera.zoom + WORLD.viewHeight / 2;
    const pulse = 1 + 0.18 * Math.sin(t * 2.4);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = a.surveyed ? '#7dff9e' : '#d9a0ff';
    ctx.lineWidth = 2;
    ctx.fillStyle = a.surveyed ? 'rgba(125,255,158,0.15)' : 'rgba(180,120,255,0.2)';
    const s = 17 * pulse;
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.strokeRect(-s / 2, -s / 2, s, s);
    ctx.restore();
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = a.surveyed ? '#7dff9e' : '#e3c2ff';
    ctx.fillText(a.surveyed ? '✓' : '?', sx, sy + 5);
    ctx.font = `600 12px ${FONT}`;
    ctx.fillStyle = '#dcc8ff';
    ctx.fillText(a.name.toUpperCase(), sx, sy + 34);
  }

  function drawAsteroid(a, i) {
    const sx = (a.x - camera.x) * camera.zoom + WORLD.viewWidth / 2;
    const sy = (a.y - camera.y) * camera.zoom + WORLD.viewHeight / 2;
    const r = a.radius * camera.zoom;
    if (sx < -r - 20 || sx > WORLD.viewWidth + r + 20 || sy < -r - 20 || sy > WORLD.viewHeight + r + 20) return;
    const vrng = makeRng(i * 7919 + 13);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a.angle);
    ctx.fillStyle = `rgb(${Math.round(120 * a.shade)},${Math.round(110 * a.shade)},${Math.round(105 * a.shade)})`;
    ctx.strokeStyle = 'rgba(200,190,175,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const n = 9;
    for (let k = 0; k < n; k++) {
      const ang = (k / n) * Math.PI * 2;
      const rr = r * (0.78 + vrng() * 0.42);
      const px = Math.cos(ang) * rr;
      const py = Math.sin(ang) * rr;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawShip(world, t, thrusting) {
    const s = world.ship;
    const sx = (s.x - camera.x) * camera.zoom + WORLD.viewWidth / 2;
    const sy = (s.y - camera.y) * camera.zoom + WORLD.viewHeight / 2;
    // Engine flame.
    if (thrusting) {
      const fl = (16 + Math.random() * 10) * camera.zoom;
      const bx = sx - Math.cos(s.angle) * 14 * camera.zoom;
      const by = sy - Math.sin(s.angle) * 14 * camera.zoom;
      const g = ctx.createRadialGradient(bx, by, 0, bx - Math.cos(s.angle) * fl, by - Math.sin(s.angle) * fl, fl);
      g.addColorStop(0, 'rgba(255,220,130,0.95)');
      g.addColorStop(0.5, 'rgba(255,140,50,0.7)');
      g.addColorStop(1, 'rgba(255,80,20,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx - Math.cos(s.angle) * fl * 0.5, by - Math.sin(s.angle) * fl * 0.5, fl * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(s.angle);
    // Skiff silhouette: dart hull, swept wings, cyan trim.
    ctx.fillStyle = '#e8f2ff';
    ctx.strokeStyle = '#57d8ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-10, -11);
    ctx.lineTo(-6, -4);
    ctx.lineTo(-14, -3);
    ctx.lineTo(-14, 3);
    ctx.lineTo(-6, 4);
    ctx.lineTo(-10, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#12334d';
    ctx.beginPath();
    ctx.arc(5, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9fe8ff';
    ctx.beginPath();
    ctx.arc(6, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Nav line to the autopilot target.
    if (world.navTarget) {
      const tx = (world.navTarget.x - camera.x) * camera.zoom + WORLD.viewWidth / 2;
      const ty = (world.navTarget.y - camera.y) * camera.zoom + WORLD.viewHeight / 2;
      ctx.strokeStyle = 'rgba(120,220,255,0.55)';
      ctx.setLineDash([6, 8]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#78dcff';
      ctx.beginPath();
      ctx.arc(tx, ty, 8 + 2 * Math.sin(t * 4), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawScanRing(world) {
    const target = world.scanTarget;
    if (!target) return;
    const sx = (target.x - camera.x) * camera.zoom + WORLD.viewWidth / 2;
    const sy = (target.y - camera.y) * camera.zoom + WORLD.viewHeight / 2;
    const r = ((target.radius || 30) + 22) * camera.zoom;
    ctx.strokeStyle = 'rgba(255,209,102,0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(sx, sy, r, -Math.PI / 2, -Math.PI / 2 + target.scanProgress * Math.PI * 2);
    ctx.stroke();
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(`SCANNING ${target.name.toUpperCase()}…`, sx, sy - r - 12);
  }

  function bar(x, y, w, h, frac, col, bg) {
    ctx.fillStyle = bg || 'rgba(10,20,36,0.85)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = col;
    ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2);
    ctx.strokeStyle = 'rgba(140,200,240,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  }

  function drawHud(world) {
    const s = world.ship;
    ctx.textAlign = 'left';
    // Top-left resource block.
    ctx.fillStyle = 'rgba(5,10,22,0.72)';
    ctx.fillRect(14, 12, 330, 92);
    ctx.strokeStyle = 'rgba(120,200,255,0.4)';
    ctx.strokeRect(14.5, 12.5, 330, 92);
    ctx.fillStyle = '#ffd166';
    ctx.font = `700 26px ${MONO}`;
    ctx.fillText(`${world.he3} He-3`, 28, 44);
    ctx.fillStyle = '#9fc4e8';
    ctx.font = `600 11px ${FONT}`;
    ctx.fillText('HELIUM-3 SALVAGE', 150, 40);
    ctx.fillStyle = '#cfe8ff';
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText('FUEL', 28, 66);
    bar(78, 56, 150, 12, s.fuel / SHIP.fuelMax, s.fuel < 25 ? '#ff6b5e' : '#57d8ff');
    ctx.fillText('HULL', 28, 88);
    bar(78, 78, 150, 12, s.hull / SHIP.hullMax, s.hull < 30 ? '#ff6b5e' : '#7dff9e');
    ctx.fillStyle = '#9fc4e8';
    ctx.font = `600 12px ${MONO}`;
    ctx.fillText(`${Math.round(s.fuel)}%`, 236, 68);
    ctx.fillText(`${Math.round(s.hull)}%`, 236, 90);

    // Top-right mission block.
    ctx.fillStyle = 'rgba(5,10,22,0.72)';
    ctx.fillRect(WORLD.viewWidth - 344, 12, 330, 92);
    ctx.strokeStyle = 'rgba(120,200,255,0.4)';
    ctx.strokeRect(WORLD.viewWidth - 343.5, 12.5, 330, 92);
    ctx.fillStyle = '#eef6ff';
    ctx.font = `700 20px ${MONO}`;
    ctx.fillText(`WORLDS ${world.surveyedCount}/8`, WORLD.viewWidth - 330, 42);
    ctx.fillStyle = '#9fc4e8';
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText(`SCORE ${world.score}`, WORLD.viewWidth - 330, 64);
    ctx.fillText(`T+ ${fmtTime(world.time)}`, WORLD.viewWidth - 330, 86);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd166';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('ASTRAEUS SECTOR', WORLD.viewWidth - 28, 42);
    ctx.fillStyle = '#7fb8d8';
    ctx.font = `400 11px ${FONT}`;
    ctx.fillText('SURVEY SKIFF KESTREL', WORLD.viewWidth - 28, 62);
    ctx.textAlign = 'left';

    // Discovery log, right side.
    const lx = WORLD.viewWidth - 330;
    const ly = 118;
    const lh = 264;
    ctx.fillStyle = 'rgba(5,10,22,0.66)';
    ctx.fillRect(lx, ly, 316, lh);
    ctx.strokeStyle = 'rgba(120,200,255,0.35)';
    ctx.strokeRect(lx + 0.5, ly + 0.5, 316, lh);
    ctx.fillStyle = '#ffd166';
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText('DISCOVERY LOG', lx + 12, ly + 20);
    ctx.fillStyle = '#7fb8d8';
    ctx.font = `400 11px ${FONT}`;
    let y = ly + 42;
    const shown = world.log.slice(0, 6);
    for (const entry of shown) {
      ctx.font = `700 11px ${MONO}`;
      ctx.fillStyle = entry.color;
      ctx.fillText(`[${fmtTime(entry.t)}] ${entry.tag}`, lx + 12, y);
      y += 14;
      ctx.font = `400 12px ${FONT}`;
      ctx.fillStyle = '#d7e8f8';
      const lines = wrapText(ctx, entry.text, 292);
      for (const line of lines.slice(0, 2)) {
        ctx.fillText(line, lx + 12, y);
        y += 15;
      }
      y += 6;
      if (y > ly + lh - 12) break;
    }
    if (world.log.length === 0) {
      ctx.fillStyle = '#7fb8d8';
      ctx.font = `400 12px ${FONT}`;
      ctx.fillText('No discoveries yet. Fly to a world', lx + 12, y);
      ctx.fillText('and hold E to scan it.', lx + 12, y + 15);
    }
  }

  function drawMinimap(world) {
    const mw = 220;
    const mh = 142;
    const mx = 14;
    const my = WORLD.viewHeight - mh - 14;
    const kx = mw / WORLD.width;
    const ky = mh / WORLD.height;
    ctx.fillStyle = 'rgba(5,10,22,0.72)';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = 'rgba(120,200,255,0.4)';
    ctx.strokeRect(mx + 0.5, my + 0.5, mw, mh);
    const dot = (x, y, r, col) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(mx + x * kx, my + y * ky, r, 0, Math.PI * 2);
      ctx.fill();
    };
    dot(STAR.x, STAR.y, 5, '#ffb347');
    for (const p of world.planets) dot(p.x, p.y, p.surveyed ? 3 : 4.5, p.surveyed ? '#7dff9e' : p.base);
    for (const st of world.stations) dot(st.x, st.y, 3.5, '#57d8ff');
    for (const a of world.anomalies) dot(a.x, a.y, 3, '#d9a0ff');
    const s = world.ship;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mx + s.x * kx, my + s.y * ky, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // Viewport box.
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.strokeRect(
      mx + (camera.x - WORLD.viewWidth / 2 / camera.zoom) * kx,
      my + (camera.y - WORLD.viewHeight / 2 / camera.zoom) * ky,
      (WORLD.viewWidth / camera.zoom) * kx,
      (WORLD.viewHeight / camera.zoom) * ky,
    );
    ctx.fillStyle = '#7fb8d8';
    ctx.font = `600 10px ${FONT}`;
    ctx.fillText('SECTOR MAP', mx + 6, my + 13);
  }

  function drawHint(world, input) {
    let hint = 'WASD / arrows — thrust · Click — set course · E — scan · P — pause · M — mute';
    const s = world.ship;
    const near = world.planets.find((p) => !p.surveyed && Math.hypot(p.x - s.x, p.y - s.y) - p.radius < 170)
      || world.anomalies.find((a) => !a.surveyed && Math.hypot(a.x - s.x, a.y - s.y) < 170);
    if (world.scanTarget) hint = `SCANNING ${world.scanTarget.name.toUpperCase()} — hold steady…`;
    else if (near) hint = `In range of ${near.name} — hold E (or click it) to scan`;
    else if (input.nearStation(s, world.stations) && s.fuel < SHIP.fuelMax) hint = 'Docked — refuelling…';
    ctx.font = `600 13px ${FONT}`;
    ctx.textAlign = 'center';
    const w = ctx.measureText(hint).width + 28;
    ctx.fillStyle = 'rgba(5,10,22,0.72)';
    ctx.fillRect((WORLD.viewWidth - w) / 2, WORLD.viewHeight - 34, w, 24);
    ctx.fillStyle = '#cfe8ff';
    ctx.fillText(hint, WORLD.viewWidth / 2, WORLD.viewHeight - 17);
    ctx.textAlign = 'left';
  }

  function drawFloaters(world) {
    ctx.textAlign = 'center';
    for (const f of world.floaters) {
      const sx = (f.x - camera.x) * camera.zoom + WORLD.viewWidth / 2;
      const sy = (f.y - camera.y) * camera.zoom + WORLD.viewHeight / 2;
      ctx.globalAlpha = Math.min(1, f.life);
      ctx.font = `700 15px ${FONT}`;
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, sx, sy);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawFlareBanner(world) {
    const f = world.flare;
    if (f.phase === 'calm') return;
    const warn = f.phase === 'warn';
    const text = warn
      ? `⚠ SOLAR FLARE IN ${Math.ceil(f.t)}s — BRACE`
      : '☀ SOLAR FLARE — THRUST DRAINS DOUBLE';
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'center';
    const w = ctx.measureText(text).width + 30;
    const pulse = warn ? 0.6 + 0.4 * Math.sin(world.time * 8) : 1;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = warn ? 'rgba(120,60,0,0.85)' : 'rgba(120,20,0,0.85)';
    ctx.fillRect((WORLD.viewWidth - w) / 2, 118, w, 28);
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText(text, WORLD.viewWidth / 2, 137);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function veil(alpha) {
    ctx.fillStyle = `rgba(3,6,14,${alpha})`;
    ctx.fillRect(0, 0, WORLD.viewWidth, WORLD.viewHeight);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(5,10,22,0.88)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(120,200,255,0.55)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  }

  function drawTitle(world) {
    veil(0.55);
    panel(290, 130, 700, 400);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = `700 54px ${FONT}`;
    ctx.fillText('ASTRAEUS SURVEY', WORLD.viewWidth / 2, 215);
    ctx.fillStyle = '#9fe8ff';
    ctx.font = `600 19px ${FONT}`;
    ctx.fillText('Pilot the survey skiff Kestrel across a living sector.', WORLD.viewWidth / 2, 252);
    ctx.fillStyle = '#d7e8f8';
    ctx.font = `400 16px ${FONT}`;
    ctx.fillText('Scan all eight worlds, gather helium-3, mind your fuel —', WORLD.viewWidth / 2, 292);
    ctx.fillText('and thread the rock belts when Helios Prime flares.', WORLD.viewWidth / 2, 316);
    ctx.fillStyle = '#cfe8ff';
    ctx.font = `600 15px ${MONO}`;
    ctx.fillText('WASD / ARROWS — THRUST      CLICK — SET COURSE', WORLD.viewWidth / 2, 366);
    ctx.fillText('HOLD E — SCAN A WORLD       P — PAUSE    M — MUTE', WORLD.viewWidth / 2, 392);
    const blink = 0.55 + 0.45 * Math.sin(world.time * 3);
    ctx.globalAlpha = blink;
    ctx.fillStyle = '#7dff9e';
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText('PRESS ENTER OR CLICK TO BEGIN', WORLD.viewWidth / 2, 452);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#7fb8d8';
    ctx.font = `400 13px ${FONT}`;
    ctx.fillText('A complete sector: 8 worlds · 2 fuel stations · 3 anomalies · 2 rock belts', WORLD.viewWidth / 2, 496);
    ctx.textAlign = 'left';
  }

  function drawEnd(world, complete) {
    veil(0.6);
    const w = 640;
    const h = 380;
    panel((WORLD.viewWidth - w) / 2, 150, w, h);
    ctx.textAlign = 'center';
    ctx.fillStyle = complete ? '#7dff9e' : '#ff6b5e';
    ctx.font = `700 44px ${FONT}`;
    ctx.fillText(complete ? 'SECTOR COMPLETE' : 'KESTREL DOWN', WORLD.viewWidth / 2, 225);
    ctx.fillStyle = '#d7e8f8';
    ctx.font = `400 17px ${FONT}`;
    ctx.fillText(
      complete
        ? 'All eight worlds surveyed. The Astraeus sector is mapped —'
        : 'The hull gave out among the rocks. The sector keeps its secrets —',
      WORLD.viewWidth / 2, 268,
    );
    ctx.fillText(complete ? 'fine flying, pilot.' : 'for now.', WORLD.viewWidth / 2, 292);
    ctx.fillStyle = '#ffd166';
    ctx.font = `700 22px ${MONO}`;
    ctx.fillText(
      `${world.he3} He-3  ·  ${world.surveyedCount}/8 WORLDS  ·  SCORE ${world.score}  ·  ${fmtTime(world.time)}`,
      WORLD.viewWidth / 2, 350,
    );
    const blink = 0.55 + 0.45 * Math.sin(world.time * 3);
    ctx.globalAlpha = blink;
    ctx.fillStyle = '#eef6ff';
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText('PRESS R TO FLY AGAIN', WORLD.viewWidth / 2, 420);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    veil(0.5);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#eef6ff';
    ctx.font = `700 40px ${FONT}`;
    ctx.fillText('PAUSED', WORLD.viewWidth / 2, WORLD.viewHeight / 2 - 10);
    ctx.fillStyle = '#9fc4e8';
    ctx.font = `400 16px ${FONT}`;
    ctx.fillText('Press P to resume', WORLD.viewWidth / 2, WORLD.viewHeight / 2 + 24);
    ctx.textAlign = 'left';
  }

  function render(world, input, t, thrusting) {
    const shakeX = world.shake > 0 ? (Math.random() - 0.5) * world.shake * 14 : 0;
    const shakeY = world.shake > 0 ? (Math.random() - 0.5) * world.shake * 14 : 0;
    ctx.save();
    ctx.translate(shakeX, shakeY);
    drawBackground(t);
    drawStar(t);
    for (const p of world.planets) drawPlanet(p, t);
    for (const st of world.stations) drawStation(st, t);
    for (const a of world.anomalies) drawAnomaly(a, t);
    world.asteroids.forEach(drawAsteroid);
    drawShip(world, t, thrusting);
    drawScanRing(world);
    drawFloaters(world);
    ctx.restore();

    drawHud(world);
    drawMinimap(world);
    drawHint(world, input);
    drawFlareBanner(world);
    if (world.state === 'title') drawTitle(world);
    else if (world.state === 'paused') drawPaused();
    else if (world.state === 'complete') drawEnd(world, true);
    else if (world.state === 'failed') drawEnd(world, false);
  }

  return { camera, toWorld, followShip, render };
}
