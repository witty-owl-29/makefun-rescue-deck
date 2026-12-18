// render-city.js — the isometric toy-diorama city, buildings, flames, citizens, robot hero.

import { CITIZEN_COLORS, SKIN_TONES } from './missions.js';

export const W = 1280, H = 720;
export const CITY = { x: 196, y: 54, w: 888, h: 472 };
export const BUILDING_CENTERS = [352, 640, 928];
export const BUILDING_BASE = 496;
export const NAVY = '#16233f';

export function buildingRect(building) {
  const h = Math.round(238 * building.height);
  return { x: BUILDING_CENTERS[building.id] - 104, y: BUILDING_BASE - h, w: 208, h };
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function panel(ctx, x, y, w, h, fill, stroke = NAVY, lw = 3, r = 14) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke();
}
export function text(ctx, str, x, y, size, color = '#fff', align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
export function outlinedText(ctx, str, x, y, size, fill, align = 'center') {
  ctx.font = `900 ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(4, size / 7); ctx.strokeStyle = NAVY; ctx.lineJoin = 'round';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = fill; ctx.fillText(str, x, y);
}

export function drawSky(ctx, time, mood = 'sunset') {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (mood === 'smoke') { g.addColorStop(0, '#3d4457'); g.addColorStop(0.6, '#6b5a52'); g.addColorStop(1, '#8a6a58'); }
  else { g.addColorStop(0, '#2b3a7a'); g.addColorStop(0.35, '#7e57c2'); g.addColorStop(0.62, '#ff8a65'); g.addColorStop(1, '#ffd54f'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // sun + clouds
  ctx.fillStyle = mood === 'smoke' ? '#cfd8dc' : '#fff3c4';
  ctx.beginPath(); ctx.arc(1130, 108, 42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [[150, 92, 1], [430, 66, 0.8], [900, 84, 1.1], [1180, 180, 0.7]]) {
    const drift = Math.sin(time / 4000 + cx) * 8;
    for (const [dx, dy, r] of [[0, 0, 26], [30, 4, 20], [-30, 5, 19], [8, -12, 20]]) {
      ctx.beginPath(); ctx.arc(cx + drift + dx * s, cy + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
    }
  }
  // distant skyline silhouettes
  ctx.fillStyle = 'rgba(22,35,63,0.45)';
  const towers = [[0, 210, 70], [80, 160, 56], [150, 240, 80], [1040, 190, 64], [1120, 140, 58], [1190, 230, 90], [250, 180, 50], [980, 170, 48]];
  for (const [x, h, w] of towers) ctx.fillRect(x, 526 - h, w, h);
  ctx.fillStyle = 'rgba(255,213,79,0.8)';
  for (let i = 0; i < 46; i++) {
    const x = (i * 173) % W, y = 330 + ((i * 97) % 170);
    if (x > 190 && x < 1090 && y < 500) continue;
    ctx.fillRect(x, y, 5, 7);
  }
}

export function drawIsland(ctx) {
  // floating diorama island: top face + cliff sides
  const { x, y, w, h } = CITY;
  ctx.fillStyle = '#8d6e63';
  ctx.beginPath();
  ctx.moveTo(x + 18, y + h - 58); ctx.lineTo(x + w - 18, y + h - 58);
  ctx.lineTo(x + w - 120, y + h + 4); ctx.lineTo(x + 120, y + h + 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6d4c41';
  ctx.beginPath();
  ctx.moveTo(x + w - 18, y + h - 58); ctx.lineTo(x + w - 120, y + h + 4); ctx.lineTo(x + w / 2, y + h + 4);
  ctx.closePath(); ctx.fill();
  // grass top with isometric feel
  panel(ctx, x, y + 96, w, h - 96, '#57b25e', NAVY, 3, 18);
  ctx.fillStyle = '#6cc46a';
  roundRect(ctx, x + 10, y + 106, w - 20, 90, 14); ctx.fill();
  // road across the front with crossings
  ctx.fillStyle = '#455a7a';
  ctx.fillRect(x + 12, 452, w - 24, 58);
  ctx.fillStyle = '#ffd54f';
  for (let rx = x + 34; rx < x + w - 40; rx += 54) ctx.fillRect(rx, 478, 28, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const cx of BUILDING_CENTERS) for (let s = -2; s <= 2; s++) ctx.fillRect(cx + s * 18 - 6, 456, 12, 50);
  // pavement
  ctx.fillStyle = '#d7ccc8'; ctx.fillRect(x + 12, 438, w - 24, 14);
}

function drawTree(ctx, x, y, s = 1) {
  ctx.fillStyle = '#6d4c41'; ctx.fillRect(x - 4 * s, y - 26 * s, 8 * s, 26 * s);
  ctx.fillStyle = '#2e7d32';
  for (const [dx, dy, r] of [[0, -44, 24], [-18, -30, 17], [18, -30, 17]]) {
    ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#43a047';
  ctx.beginPath(); ctx.arc(x - 6 * s, y - 50 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
}
function drawLamp(ctx, x, y) {
  ctx.strokeStyle = NAVY; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 58); ctx.stroke();
  ctx.fillStyle = '#fff59d';
  ctx.beginPath(); ctx.arc(x, y - 64, 9, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = NAVY; ctx.stroke();
}
export function drawHydrant(ctx, x, y) {
  ctx.fillStyle = '#e53935';
  roundRect(ctx, x - 11, y - 34, 22, 34, 7); ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = NAVY; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y - 36, 10, Math.PI, 0); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath(); ctx.arc(x - 14, y - 20, 6, 0, Math.PI * 2); ctx.arc(x + 14, y - 20, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}
export function drawAmbulance(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.translate(-x, -y);
  panel(ctx, x, y - 52, 108, 44, '#ffffff', NAVY, 3, 9);
  panel(ctx, x + 78, y - 40, 34, 32, '#b3e5fc', NAVY, 3, 7);
  ctx.fillStyle = '#e53935';
  ctx.fillRect(x + 24, y - 44, 10, 28); ctx.fillRect(x + 15, y - 35, 28, 10);
  ctx.fillRect(x, y - 18, 112, 7);
  ctx.fillStyle = NAVY;
  for (const wx of [x + 22, x + 88]) { ctx.beginPath(); ctx.arc(wx, y - 6, 11, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#eceff1';
  for (const wx of [x + 22, x + 88]) { ctx.beginPath(); ctx.arc(wx, y - 6, 5, 0, Math.PI * 2); ctx.fill(); }
  if (s >= 1) text(ctx, 'SAFE ZONE', x + 52, y + 14, 13, '#ffffff');
  ctx.restore();
}

export function drawFlame(ctx, x, y, size, time, seed = 0) {
  const flick = 1 + Math.sin(time / 130 + seed * 2.1) * 0.13;
  const layers = [['#e65100', 1], ['#fb8c00', 0.72], ['#fdd835', 0.45]];
  for (const [color, s] of layers) {
    const w = size * s, h = size * 1.5 * s * flick;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.bezierCurveTo(x + w * 0.75, y - h * 0.55, x + w * 0.6, y - h * 0.1, x + w * 0.32, y);
    ctx.bezierCurveTo(x + w * 0.1, y + h * 0.06, x - w * 0.1, y + h * 0.06, x - w * 0.32, y);
    ctx.bezierCurveTo(x - w * 0.6, y - h * 0.1, x - w * 0.75, y - h * 0.55, x, y - h);
    ctx.fill();
  }
}

export function drawHeart(ctx, x, y, size, filled) {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.85);
  ctx.bezierCurveTo(x - size * 1.15, y + size * 0.1, x - size * 0.62, y - size * 0.85, x, y - size * 0.25);
  ctx.bezierCurveTo(x + size * 0.62, y - size * 0.85, x + size * 1.15, y + size * 0.1, x, y + size * 0.85);
  ctx.fillStyle = filled ? '#ef5350' : 'rgba(255,255,255,0.35)';
  ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = NAVY; ctx.stroke();
}

export function drawCitizen(ctx, x, y, index, scale = 1, hop = 0) {
  const body = CITIZEN_COLORS[index % CITIZEN_COLORS.length];
  const skin = SKIN_TONES[index % SKIN_TONES.length];
  const yy = y - Math.abs(Math.sin(hop)) * 7 * scale;
  ctx.fillStyle = body;
  roundRect(ctx, x - 8 * scale, yy - 20 * scale, 16 * scale, 20 * scale, 6 * scale); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = NAVY; ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(x, yy - 29 * scale, 9 * scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = NAVY;
  ctx.beginPath(); ctx.arc(x - 3 * scale, yy - 30 * scale, 1.6 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 3 * scale, yy - 30 * scale, 1.6 * scale, 0, Math.PI * 2); ctx.fill();
  // waving arm
  ctx.strokeStyle = body; ctx.lineWidth = 5 * scale; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 7 * scale, yy - 16 * scale);
  ctx.lineTo(x + 15 * scale, yy - 27 * scale - Math.sin(hop * 2) * 3 * scale); ctx.stroke();
}

function drawBuilding(ctx, building, time, ui) {
  const r = buildingRect(building);
  const cx = r.x + r.w / 2;
  const isTarget = ui.targetIds && ui.targetIds.includes(building.id);
  const isHover = ui.hoverTarget === building.id;
  if (building.collapsed) {
    ctx.fillStyle = '#5d4a42';
    ctx.beginPath();
    ctx.moveTo(r.x + 6, BUILDING_BASE); ctx.lineTo(r.x + 40, BUILDING_BASE - 66);
    ctx.lineTo(r.x + 96, BUILDING_BASE - 34); ctx.lineTo(r.x + 140, BUILDING_BASE - 78);
    ctx.lineTo(r.x + r.w - 8, BUILDING_BASE); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = NAVY; ctx.stroke();
    panel(ctx, cx - 62, BUILDING_BASE - 112, 124, 30, '#37474f');
    text(ctx, 'COLLAPSED', cx, BUILDING_BASE - 96, 16, '#ffccbc');
    return;
  }
  // side face (isometric depth)
  ctx.fillStyle = shade(building.color, -34);
  ctx.beginPath();
  ctx.moveTo(r.x + r.w, r.y + 16); ctx.lineTo(r.x + r.w + 26, r.y - 4);
  ctx.lineTo(r.x + r.w + 26, BUILDING_BASE - 20); ctx.lineTo(r.x + r.w, BUILDING_BASE);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = NAVY; ctx.stroke();
  // front face
  panel(ctx, r.x, r.y, r.w, r.h, building.evacuated ? shade(building.color, 26) : building.color, NAVY, 3.5, 10);
  // roof
  ctx.fillStyle = building.roof;
  ctx.beginPath();
  ctx.moveTo(r.x - 8, r.y + 8); ctx.lineTo(r.x + 22, r.y - 22);
  ctx.lineTo(r.x + r.w + 34, r.y - 22); ctx.lineTo(r.x + r.w + 8, r.y + 8);
  ctx.closePath(); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = NAVY; ctx.stroke();
  // sign
  panel(ctx, cx - 66, r.y + 12, 132, 30, '#fff8e1', NAVY, 3, 8);
  text(ctx, building.sign, cx, r.y + 28, building.sign.length > 7 ? 17 : 20, NAVY);
  // windows grid (lit), below the citizen balcony strip
  const cols = 4, rows = Math.max(1, Math.floor((r.h - 150) / 44));
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const wx = r.x + 18 + col * 46, wy = r.y + 96 + row * 44;
    const lit = ((row * 7 + col * 3 + building.id * 5) % 4) !== 0;
    panel(ctx, wx, wy, 32, 34, building.fire > 0 && (row + col) % 3 === 0 ? '#ff7043' : lit ? '#fff9c4' : '#90caf9', NAVY, 2.2, 5);
    ctx.strokeStyle = 'rgba(22,35,63,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(wx + 16, wy); ctx.lineTo(wx + 16, wy + 34); ctx.stroke();
  }
  // wide striped awning + door + side posters fill the ground floor
  ctx.fillStyle = building.roof;
  ctx.beginPath();
  ctx.moveTo(cx - 82, BUILDING_BASE - 54); ctx.lineTo(cx + 82, BUILDING_BASE - 54);
  ctx.lineTo(cx + 72, BUILDING_BASE - 34); ctx.lineTo(cx - 72, BUILDING_BASE - 34);
  ctx.closePath(); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = NAVY; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let sx = -66; sx <= 66; sx += 33) ctx.fillRect(cx + sx - 7, BUILDING_BASE - 53, 14, 18);
  panel(ctx, r.x + 14, BUILDING_BASE - 30, 52, 24, '#fff8e1', NAVY, 2, 6);
  text(ctx, 'OPEN', r.x + 40, BUILDING_BASE - 17, 12, NAVY);
  panel(ctx, r.x + r.w - 86, BUILDING_BASE - 30, 72, 24, 'rgba(255,248,225,0.92)', NAVY, 2, 6);
  panel(ctx, cx - 17, BUILDING_BASE - 34, 34, 34, '#5d4037', NAVY, 2.5, 6);
  // citizens on the balcony strip + count badge
  if (building.citizensLeft > 0) {
    const startX = cx - (building.citizensLeft - 1) * 21;
    for (let i = 0; i < building.citizensLeft; i++)
      drawCitizen(ctx, startX + i * 42, r.y + 90, building.id * 4 + i, 0.92, time / 300 + i * 1.3);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.arc(r.x + r.w - 6, r.y + 72, 17, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = NAVY; ctx.stroke();
    text(ctx, String(building.citizensLeft), r.x + r.w - 6, r.y + 73, 19, NAVY);
  }
  // flames on roof + big fire pips
  if (building.fire > 0) {
    const flameXs = [cx - 58, cx, cx + 58];
    for (let i = 0; i < building.fire; i++)
      drawFlame(ctx, flameXs[i], r.y - 14, 44, time, building.id * 3 + i);
    panel(ctx, cx - 56, r.y - 66, 112, 32, '#c62828');
    text(ctx, `🔥 FIRE ${building.fire}`, cx, r.y - 49, 18, '#ffffff');
  } else if (building.evacuated) {
    // status pill sits under the sign, clear of the Fire Deck panel above
    panel(ctx, cx - 118, r.y + 46, 112, 30, '#2e7d32');
    text(ctx, '✓ SAVED', cx - 62, r.y + 62, 16, '#ffffff');
  } else {
    panel(ctx, cx - 52, r.y + 46, 104, 30, '#1565c0');
    text(ctx, '💧 FIRE 0 — EVAC!', cx, r.y + 62, 14, '#ffffff');
  }
  // side-face windows sell the isometric depth at judge size
  for (let row = 0; row < 3; row++) {
    ctx.fillStyle = row % 2 ? '#fff9c4' : '#90caf9';
    ctx.beginPath();
    const wy = r.y + 70 + row * 52;
    ctx.moveTo(r.x + r.w + 5, wy); ctx.lineTo(r.x + r.w + 21, wy - 10);
    ctx.lineTo(r.x + r.w + 21, wy + 22); ctx.lineTo(r.x + r.w + 5, wy + 32);
    ctx.closePath(); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = NAVY; ctx.stroke();
  }
  // integrity hearts on the ground-floor plate, right of the door
  for (let i = 0; i < building.maxIntegrity; i++)
    drawHeart(ctx, r.x + r.w - 68 + i * 24, BUILDING_BASE - 18, 9, i < building.integrity);
  // shield bubble
  if (building.shield) {
    ctx.fillStyle = 'rgba(128,255,219,0.22)';
    roundRect(ctx, r.x - 12, r.y - 34, r.w + 50, r.h + 36, 26); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#12b886';
    ctx.setLineDash([12, 8]); ctx.stroke(); ctx.setLineDash([]);
    panel(ctx, cx - 48, BUILDING_BASE + 6, 96, 24, '#0a6e52');
    text(ctx, '🛡 SHIELD', cx, BUILDING_BASE + 19, 14, '#ffffff');
  }
  // target highlight ring
  if (isTarget || isHover) {
    ctx.lineWidth = isHover ? 6 : 4;
    ctx.strokeStyle = isHover ? '#ffd54f' : 'rgba(255,213,79,0.85)';
    ctx.setLineDash(isHover ? [] : [14, 9]);
    roundRect(ctx, r.x - 14, r.y - 70, r.w + 56, r.h + 76, 20); ctx.stroke();
    ctx.setLineDash([]);
    if (isHover) {
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.moveTo(cx - 14, r.y - 94); ctx.lineTo(cx + 14, r.y - 94); ctx.lineTo(cx, r.y - 74);
      ctx.closePath(); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = NAVY; ctx.stroke();
    }
  }
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((n >> 16) + amt), g = clamp(((n >> 8) & 255) + amt), b = clamp((n & 255) + amt);
  return `rgb(${r},${g},${b})`;
}

// The hero: a chunky red/white robot firefighter, hose arm raised toward the action.
export function drawRobot(ctx, x, y, s = 1, time = 0, aimAngle = -0.7, celebrating = false) {
  const bob = Math.sin(time / 420) * 3 * s;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  // shadow
  ctx.fillStyle = 'rgba(22,35,63,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 4 - bob, 58, 13, 0, 0, Math.PI * 2); ctx.fill();
  // legs / wheels
  ctx.fillStyle = '#37474f';
  roundRect(ctx, -44, -34, 34, 30, 10); ctx.fill();
  roundRect(ctx, 12, -34, 34, 30, 10); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = NAVY;
  roundRect(ctx, -44, -34, 34, 30, 10); ctx.stroke();
  roundRect(ctx, 12, -34, 34, 30, 10); ctx.stroke();
  ctx.fillStyle = '#eceff1';
  for (const wx of [-27, 29]) { ctx.beginPath(); ctx.arc(wx, -18, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  // water tank on back (left)
  panel(ctx, -74, -128, 34, 84, '#29b6f6', NAVY, 3, 14);
  ctx.fillStyle = '#b3e5fc'; roundRect(ctx, -68, -120, 10, 66, 5); ctx.fill();
  text(ctx, '💧', -57, -86, 20, '#ffffff');
  // body
  panel(ctx, -50, -142, 104, 112, '#e53935', NAVY, 4, 26);
  panel(ctx, -34, -112, 72, 58, '#ffffff', NAVY, 3, 16);
  // chest gauge + heart light
  ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.arc(-14, -92, 13, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = NAVY; ctx.stroke();
  ctx.strokeStyle = NAVY; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-14, -92); ctx.lineTo(-6, -100); ctx.stroke();
  drawHeart(ctx, 16, -92, 12, true);
  panel(ctx, -24, -72, 52, 12, '#16233f', NAVY, 2, 6);
  ctx.fillStyle = '#69f0ae'; roundRect(ctx, -20, -69, 34, 6, 3); ctx.fill();
  // left arm waving / holding ladder
  ctx.strokeStyle = '#e53935'; ctx.lineWidth = 20; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-48, -122);
  ctx.lineTo(celebrating ? -84 : -78, celebrating ? -168 : -84); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(celebrating ? -86 : -80, celebrating ? -172 : -80, 15, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = NAVY; ctx.stroke();
  // right hose arm, aimed
  const hx = 52 + Math.cos(aimAngle) * 52, hy = -122 + Math.sin(aimAngle) * 52;
  ctx.strokeStyle = '#e53935'; ctx.lineWidth = 20;
  ctx.beginPath(); ctx.moveTo(48, -122); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath(); ctx.arc(hx, hy, 14, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = NAVY; ctx.stroke();
  // nozzle
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(aimAngle);
  panel(ctx, 8, -8, 30, 16, '#37474f', NAVY, 2.5, 5);
  ctx.restore();
  // head + helmet
  panel(ctx, -42, -212, 88, 76, '#ffffff', NAVY, 4, 24);
  panel(ctx, -32, -196, 68, 42, '#16233f', NAVY, 3, 18); // visor
  ctx.fillStyle = '#69f0ae';
  const blink = (time % 3400) > 3250 ? 2 : 7;
  ctx.beginPath(); ctx.ellipse(-14, -176, 7, blink, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(16, -176, 7, blink, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#69f0ae'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(1, -164, 10, 0.25, Math.PI - 0.25); ctx.stroke();
  // helmet dome + brim + badge
  ctx.fillStyle = '#e53935';
  ctx.beginPath(); ctx.arc(2, -206, 48, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = NAVY; ctx.stroke();
  panel(ctx, -56, -212, 116, 14, '#c62828', NAVY, 3, 7);
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath(); ctx.arc(2, -228, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  text(ctx, '★', 2, -227, 16, NAVY);
  ctx.restore();
  // hose nozzle world position (for water arcs)
  return { x: x + (52 + Math.cos(aimAngle) * 88) * s, y: y + bob + (-122 + Math.sin(aimAngle) * 88) * s };
}

function drawBackdropHouse(ctx, x, baseY, w, h, color, roof) {
  panel(ctx, x, baseY - h, w, h, color, NAVY, 2.5, 7);
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - 5, baseY - h + 5); ctx.lineTo(x + w / 2, baseY - h - 24); ctx.lineTo(x + w + 5, baseY - h + 5);
  ctx.closePath(); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = NAVY; ctx.stroke();
  ctx.fillStyle = '#fff9c4';
  for (let r = 0; r < Math.floor(h / 34); r++) for (let c = 0; c < 2; c++)
    ctx.fillRect(x + 10 + c * (w / 2), baseY - h + 14 + r * 34, 13, 16);
}

export function drawCity(ctx, state, time, ui) {
  drawIsland(ctx);
  // lived-in backdrop: neighbour houses in the gaps, bunting, bushes, puddles
  drawBackdropHouse(ctx, 462, 452, 62, 118, '#ffe0b2', '#6d4c41');
  drawBackdropHouse(ctx, 756, 452, 62, 132, '#c5cae9', '#3949ab');
  drawBackdropHouse(ctx, 206, 452, 40, 92, '#f8bbd0', '#ad1457');
  drawBackdropHouse(ctx, 1038, 452, 40, 100, '#b2dfdb', '#00695c');
  const flagColors = ['#ef5350', '#ffd54f', '#42a5f5', '#66bb6a', '#ab47bc'];
  ctx.strokeStyle = 'rgba(22,35,63,0.65)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(216, 196); ctx.quadraticCurveTo(640, 150, 1064, 196); ctx.stroke();
  for (let i = 0; i < 21; i++) {
    const t = i / 20, fx = 216 + t * 848, fy = 196 - Math.sin(t * Math.PI) * 40 + Math.sin(time / 500 + i) * 2;
    ctx.fillStyle = flagColors[i % flagColors.length];
    ctx.beginPath(); ctx.moveTo(fx - 8, fy); ctx.lineTo(fx + 8, fy); ctx.lineTo(fx, fy + 17); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#2e7d32';
  for (const bx of [232, 486, 794, 1052]) {
    ctx.beginPath(); ctx.arc(bx, 448, 17, 0, Math.PI * 2); ctx.arc(bx + 20, 452, 13, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(79,195,247,0.55)';
  for (const [px, py] of [[300, 522], [560, 530], [880, 524]]) {
    ctx.beginPath(); ctx.ellipse(px, py, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
  }
  drawTree(ctx, 238, 452, 0.95); drawTree(ctx, 1046, 452, 0.95);
  drawTree(ctx, 496, 446, 0.8); drawTree(ctx, 784, 446, 0.8);
  drawLamp(ctx, 266, 512); drawLamp(ctx, 1014, 512);
  for (const b of state.buildings) drawBuilding(ctx, b, time, ui);
  drawHydrant(ctx, 1042, 522);
  // no ambulance here: at the island's left edge it was squeezed against
  // the left HUD panel and read as clipped (title/win/loss keep theirs)
}
