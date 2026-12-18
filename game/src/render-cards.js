// render-cards.js — player hand, opponent Fire Deck hand, HUD panels, banner, toast.

import { SUITS, FIRE_CARDS } from './cards.js';
import { currentMission, citizensRemaining, LOSS_LIMIT } from './state.js';
import { NAVY, panel, roundRect, text, outlinedText, drawHeart, drawFlame } from './render-city.js';

export const HAND_Y = 540, CARD_W = 148, CARD_H = 160;
export const HAND_CENTERS = [324, 482, 640, 798, 956];
export const FIRE_Y = 92, FIRE_W = 152, FIRE_H = 82;
export const FIRE_CENTERS = [486, 640, 794];
export const END_TURN_BTN = { x: 1104, y: 548, w: 156, h: 64 };
export const HELP_BTN = { x: 1104, y: 624, w: 74, h: 40 };
export const RESTART_BTN = { x: 1186, y: 624, w: 74, h: 40 };

export function drawSuitShape(ctx, suit, x, y, size) {
  const s = SUITS[suit];
  ctx.save(); ctx.translate(x, y);
  ctx.lineWidth = Math.max(2.5, size / 14); ctx.strokeStyle = NAVY; ctx.lineJoin = 'round';
  if (suit === 'water') {
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.bezierCurveTo(size * 0.72, -size * 0.1, size * 0.62, size * 0.55, 0, size * 0.78);
    ctx.bezierCurveTo(-size * 0.62, size * 0.55, -size * 0.72, -size * 0.1, 0, -size);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(-size * 0.24, size * 0.18, size * 0.15, size * 0.3, 0.4, 0, Math.PI * 2); ctx.fill();
  } else if (suit === 'foam') {
    for (const [dx, dy, r] of [[-0.42, 0.3, 0.42], [0.42, 0.3, 0.42], [0, -0.28, 0.52], [0, 0.48, 0.4]]) {
      ctx.fillStyle = s.color;
      ctx.beginPath(); ctx.arc(dx * size, dy * size, r * size, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.arc(dx * size - r * size * 0.35, dy * size - r * size * 0.35, r * size * 0.28, 0, Math.PI * 2); ctx.fill();
    }
  } else if (suit === 'rain') {
    ctx.fillStyle = s.color;
    for (const [dx, dy, r] of [[-0.45, 0.05, 0.42], [0.45, 0.05, 0.42], [0, -0.3, 0.55]]) {
      ctx.beginPath(); ctx.arc(dx * size, dy * size, r * size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillRect(-0.8 * size, -0.05 * size, 1.6 * size, 0.42 * size);
    ctx.strokeStyle = NAVY;
    ctx.beginPath(); ctx.arc(0, -0.3 * size, 0.55 * size, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
    ctx.strokeStyle = '#29b6f6'; ctx.lineWidth = Math.max(3, size / 9); ctx.lineCap = 'round';
    for (const dx of [-0.5, 0, 0.5]) {
      ctx.beginPath(); ctx.moveTo(dx * size, 0.55 * size); ctx.lineTo(dx * size - size * 0.14, 0.95 * size); ctx.stroke();
    }
  } else { // evacuate ladder + heart
    ctx.strokeStyle = s.dark; ctx.lineWidth = Math.max(4, size / 7); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-0.42 * size, -0.85 * size); ctx.lineTo(-0.42 * size, 0.9 * size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0.42 * size, -0.85 * size); ctx.lineTo(0.42 * size, 0.9 * size); ctx.stroke();
    ctx.strokeStyle = s.color; ctx.lineWidth = Math.max(3.5, size / 8);
    for (const ry of [-0.5, -0.05, 0.4, 0.8]) {
      ctx.beginPath(); ctx.moveTo(-0.42 * size, ry * size); ctx.lineTo(0.42 * size, ry * size); ctx.stroke();
    }
    drawHeart(ctx, 0, -0.52 * size, size * 0.34, true);
  }
  ctx.restore();
}

function valueLabel(card) {
  if (card.kind === 'evacuate' || card.kind === 'evacuateDraw') return 'SAVE ALL';
  if (card.kind === 'rain') return `-${card.value} ALL 🔥`;
  if (card.kind === 'foam') return `-${card.value} 🔥 +🛡`;
  if (card.kind === 'foamAll') return `-${card.value} ALL +🛡`;
  return `-${card.value} 🔥`;
}

// Shrink a font size until the string fits maxW, so card text never
// collides with the cost orb, key badge, pill edges or card border.
function fitSize(ctx, str, size, maxW, weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  const measured = ctx.measureText(str).width;
  return measured > maxW ? size * (maxW / measured) : size;
}

export function drawPlayerCard(ctx, card, cx, cy, w = CARD_W, h = CARD_H, opts = {}) {
  const s = SUITS[card.suit];
  const x = cx - w / 2, y = cy - h / 2;
  ctx.save();
  if (opts.angle) { ctx.translate(cx, cy); ctx.rotate(opts.angle); ctx.translate(-cx, -cy); }
  if (opts.glow) {
    ctx.shadowColor = '#ffd54f'; ctx.shadowBlur = 26;
  }
  panel(ctx, x, y, w, h, opts.dim ? '#cfd8dc' : '#ffffff', opts.glow ? '#ffd54f' : NAVY, opts.glow ? 5 : 3.5, 14);
  ctx.shadowBlur = 0;
  // suit header band; label fitted between the cost orb (left) and the
  // key-number badge (right) so EVACUATE always reads in full
  ctx.fillStyle = s.color;
  roundRect(ctx, x + 5, y + 4, w - 10, h * 0.2, 10); ctx.fill();
  const suitSize = fitSize(ctx, s.name, Math.min(19, w * 0.13), w * 0.5);
  text(ctx, `${s.name}`, cx + w * 0.045, y + h * 0.11, suitSize, '#ffffff');
  // big suit art on tinted field
  ctx.fillStyle = s.light;
  roundRect(ctx, x + 10, y + h * 0.24, w - 20, h * 0.29, 10); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(22,35,63,0.35)'; ctx.stroke();
  drawSuitShape(ctx, card.suit, cx, y + h * 0.385, w * 0.175);
  // name and value pill, with a clear gap between them at every card size
  const nameSize = fitSize(ctx, card.name, Math.min(17.5, w * 0.12), w - 14);
  text(ctx, card.name, cx, y + h * 0.585, nameSize, NAVY);
  panel(ctx, cx - w * 0.35, y + h * 0.66, w * 0.7, h * 0.115, s.dark, NAVY, 2, 9);
  const valueSize = fitSize(ctx, valueLabel(card), Math.min(16.5, w * 0.115), w * 0.64);
  text(ctx, valueLabel(card), cx, y + h * 0.7175, valueSize, '#ffffff');
  // rules text, clear of the pill above and the rarity stripe below
  const lines = card.text.split('\n');
  lines.forEach((line, i) => {
    const lineSize = fitSize(ctx, line, Math.min(12.5, w * 0.088), w - 12, 700);
    text(ctx, line, cx, y + h * (0.83 + i * 0.055), lineSize, '#37474f', 'center', 700);
  });
  // cost orb, inside the top-left corner so fanned cards never collide
  ctx.fillStyle = opts.unaffordable ? '#90a4ae' : '#ffd54f';
  ctx.beginPath(); ctx.arc(x + w * 0.14, y + h * 0.115, w * 0.125, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = NAVY; ctx.stroke();
  text(ctx, String(card.cost), x + w * 0.14, y + h * 0.115 + 1, w * 0.155, NAVY);
  // rarity stripe
  const rarityColor = card.rarity === 'gold' ? '#ffb300' : card.rarity === 'rare' ? '#ab47bc' : '#90caf9';
  ctx.fillStyle = rarityColor;
  roundRect(ctx, x + 12, y + h - 7, w - 24, 4, 2); ctx.fill();
  if (opts.dim) { ctx.fillStyle = 'rgba(38,50,80,0.35)'; roundRect(ctx, x, y, w, h, 14); ctx.fill(); }
  ctx.restore();
}

export function drawFireCard(ctx, fireCard, cx, cy, time) {
  const def = FIRE_CARDS[fireCard.kind];
  const x = cx - FIRE_W / 2, y = cy - FIRE_H / 2;
  panel(ctx, x, y, FIRE_W, FIRE_H, fireCard.countered ? '#546e7a' : '#3e2723', fireCard.countered ? '#69f0ae' : '#ff7043', 3.5, 12);
  ctx.fillStyle = def.color;
  roundRect(ctx, x + 5, y + 5, FIRE_W - 10, 26, 8); ctx.fill();
  if (def.icon === 'flame' || def.icon === 'spark') drawFlame(ctx, x + 24, y + 27, 15, time, cx);
  else text(ctx, def.icon === 'wind' ? '💨' : '🌫', x + 24, y + 19, 19, '#ffffff');
  text(ctx, def.name, cx + 12, y + 19, 19, '#ffffff');
  if (fireCard.kind === 'smoke') {
    text(ctx, '-1 ⚡ ENERGY', cx, y + 48, 16, '#ffccbc');
    text(ctx, 'next turn', cx, y + 68, 13, '#ffe0b2', 'center', 700);
  } else {
    text(ctx, `→ ${fireCard.targetName}`, cx, y + 47, 16, '#ffe082');
    text(ctx, def.text.replace('\n', ' '), cx, y + 67, 13.5, '#ffccbc', 'center', 700);
  }
  if (fireCard.countered) {
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(-0.14);
    panel(ctx, -62, -15, 124, 30, '#2e7d32', '#ffffff', 2.5, 8);
    text(ctx, '✓ COUNTERED', 0, 1, 16, '#ffffff');
    ctx.restore();
  }
}

export function drawFireHand(ctx, state, time) {
  panel(ctx, 392, 56, 496, 122, 'rgba(22,20,40,0.88)', '#ff7043', 3, 16);
  text(ctx, '🔥 FIRE DECK — OPPONENT HAND (resolves at end of turn)', 640, 72, 14.5, '#ffab91');
  state.fireHand.forEach((fc, i) => {
    const cx = state.fireHand.length === 2 ? [558, 722][i] : FIRE_CENTERS[i];
    drawFireCard(ctx, fc, cx, 128, time);
  });
  if (state.fireHand.length === 0) text(ctx, 'Fire Deck is empty — breathe!', 640, 128, 17, '#ffe0b2');
}

export function drawPlayerHand(ctx, state, ui, time) {
  panel(ctx, 232, 532, 816, 180, 'rgba(22,35,63,0.55)', 'rgba(255,255,255,0.35)', 2, 18);
  const order = state.hand.map((_, i) => i).sort((a, b) => (a === ui.selected ? 1 : 0) - (b === ui.selected ? 1 : 0));
  for (const i of order) {
    const card = state.hand[i];
    const selected = ui.selected === i;
    const lift = selected ? 24 : (ui.hoverCard === i ? 10 : 0);
    const angle = (i - (state.hand.length - 1) / 2) * 0.03;
    const cx = HAND_CENTERS[i] ?? (324 + i * 158);
    const cy = HAND_Y + 84 - lift + Math.abs(i - 2) * 3;
    drawPlayerCard(ctx, card, cx, cy, CARD_W, CARD_H, {
      angle: selected ? 0 : angle, glow: selected,
      dim: card.cost > state.energy, unaffordable: card.cost > state.energy,
    });
    // key hint badge, inside the top-right corner
    ctx.fillStyle = NAVY;
    ctx.beginPath(); ctx.arc(cx + CARD_W / 2 - 16, cy - CARD_H / 2 + 16, 11, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    text(ctx, String(i + 1), cx + CARD_W / 2 - 16, cy - CARD_H / 2 + 17, 13, '#ffffff');
  }
  if (state.hand.length === 0) text(ctx, 'Hand empty — END TURN to draw', 640, 620, 20, '#ffffff');
}

function hudRow(ctx, label, value, x, y, w, color = '#ffffff') {
  text(ctx, label, x, y, 13.5, '#b0bec5', 'left', 700);
  text(ctx, value, x + w, y, 17, color, 'right');
}

export function drawLeftHud(ctx, state) {
  const mission = currentMission(state);
  panel(ctx, 10, 54, 176, 472, 'rgba(18,28,52,0.94)', '#ffd54f', 3, 16);
  text(ctx, 'RESCUE DECK', 98, 80, 19, '#ffd54f');
  // district map dots (6 missions)
  for (let i = 0; i < 6; i++) {
    const cx = 34 + i * 26;
    ctx.fillStyle = i < state.missionIndex ? '#66bb6a' : i === state.missionIndex ? '#ffd54f' : '#546e7a';
    ctx.beginPath(); ctx.arc(cx, 112, 11, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    text(ctx, i < state.missionIndex ? '✓' : String(i + 1), cx, 113, 11.5, NAVY);
    if (i < 5) { ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + 12, 112); ctx.lineTo(cx + 14, 112); ctx.stroke(); }
  }
  text(ctx, mission.name.split('·')[1].trim(), 98, 140, 15, '#ffffff');
  text(ctx, `DISTRICT ${state.missionIndex + 1} / 6 · 55 CITIZENS`, 98, 160, 12.5, '#b0bec5', 'center', 700);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(26, 180); ctx.lineTo(170, 180); ctx.stroke();
  hudRow(ctx, '⭐ SCORE', String(state.score), 26, 204, 144, '#ffd54f');
  hudRow(ctx, '🛟 SAVED', String(state.saved), 26, 234, 144, '#69f0ae');
  hudRow(ctx, '💔 LOST', `${state.lost} / ${LOSS_LIMIT}`, 26, 264, 144, state.lost >= 3 ? '#ff8a80' : '#ffffff');
  hudRow(ctx, '👥 INSIDE', String(citizensRemaining(state)), 26, 294, 144);
  hudRow(ctx, '🏆 PERFECT', String(state.perfectRescues), 26, 324, 144, '#ffe082');
  ctx.beginPath(); ctx.moveTo(26, 346); ctx.lineTo(170, 346); ctx.stroke();
  text(ctx, '⚡ ENERGY', 98, 368, 14, '#b0bec5', 'center', 700);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < state.energy ? '#ffd54f' : '#37474f';
    ctx.beginPath(); ctx.arc(66 + i * 32, 396, 13, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    if (i < state.energy) text(ctx, '⚡', 66 + i * 32, 397, 14, NAVY);
  }
  hudRow(ctx, '🕐 TURN', `${state.turn} / ${mission.turns}`, 26, 432, 144, state.turn >= mission.turns ? '#ff8a80' : '#ffffff');
  hudRow(ctx, '🂠 DECK', String(state.deck.length), 26, 462, 144);
  hudRow(ctx, '🗑 DISCARD', String(state.discard.length), 26, 492, 144);
  if (state.combo >= 2) {
    panel(ctx, 24, 506, 148, 0 + 0, 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 0, 0); // spacer no-op
  }
}

export function drawRightHud(ctx, state, ui) {
  panel(ctx, 1094, 54, 176, 472, 'rgba(18,28,52,0.94)', '#4fc3f7', 3, 16);
  text(ctx, '🎯 PREVIEW', 1182, 80, 16, '#4fc3f7');
  const preview = ui.preview || 'Select a card to\nsee what it does.\n\nDouse fire to 0,\nthen EVACUATE!\n\nSame turn = \nPERFECT RESCUE\n+150 ⭐';
  wrapText(ctx, preview, 1182, 104, 152, 16.5, '#ffffff', 15);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(1110, 252); ctx.lineTo(1254, 252); ctx.stroke();
  text(ctx, '📜 RESCUE LOG', 1182, 272, 15, '#ffe082');
  state.log.slice(0, 6).forEach((entry, i) => {
    const color = entry.kind === 'good' ? '#69f0ae' : entry.kind === 'perfect' ? '#ffd54f'
      : entry.kind === 'bad' ? '#ff8a80' : entry.kind === 'fire' ? '#ffab91' : '#cfd8dc';
    wrapText(ctx, entry.text, 1182, 292 + i * 36, 154, 14, color, 12.5, 2);
  });
}

export function wrapText(ctx, str, cx, topY, maxW, lineH, color, size, maxLines = 9) {
  ctx.font = `700 ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  const words = String(str).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    if (word === '') continue;
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxW && line) { lines.push(line); line = word; }
    else line = testLine;
  }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((l, i) => text(ctx, l, cx, topY + i * lineH, size, color, 'center', 700));
  return Math.min(lines.length, maxLines);
}

export function drawBottomPanels(ctx, state, ui) {
  // combo / deck panel bottom-left
  panel(ctx, 10, 536, 176, 176, 'rgba(18,28,52,0.94)', '#ab47bc', 3, 16);
  text(ctx, '🔥 COMBO', 98, 562, 15, '#ce93d8');
  outlinedText(ctx, state.combo >= 2 ? `x${state.combo}` : '—', 98, 596, 40, state.combo >= 2 ? '#ffd54f' : '#78909c');
  text(ctx, state.combo >= 2 ? `${state.lastSuit.toUpperCase()} chain!` : 'play same suit\ntwice in a row', 98, 634, 13.5, '#cfd8dc', 'center', 700);
  if (state.combo < 2) text(ctx, 'for bonus points', 98, 654, 13.5, '#cfd8dc', 'center', 700);
  text(ctx, state.lastSuit === 'foam' ? 'WATER next ='
    : state.lastSuit === 'rain' ? 'EVACUATE next =' : 'STEAM: FOAM then WATER', 98, 664, 11.5, '#ffe082', 'center', 700);
  text(ctx, state.lastSuit === 'foam' ? 'STEAM BURST!'
    : state.lastSuit === 'rain' ? 'RAINBOW +50' : 'RAINBOW: RAIN then EVAC', 98, 680, 11.5, '#ffe082', 'center', 700);
  text(ctx, `${state.deck.length + state.hand.length + state.discard.length}-card deck · hand keys 1-5`, 98, 692, 12, '#90a4ae', 'center', 700);
  // end turn + buttons bottom-right
  const b = END_TURN_BTN;
  panel(ctx, b.x, b.y, b.w, b.h, ui.hoverButton === 'end' ? '#ff7043' : '#e64a19', '#ffffff', 3.5, 16);
  text(ctx, 'END TURN ▶', b.x + b.w / 2, b.y + 24, 21, '#ffffff');
  text(ctx, 'fire phase! (E)', b.x + b.w / 2, b.y + 47, 13, '#ffe0b2', 'center', 700);
  for (const [btn, label, key] of [[HELP_BTN, '? HELP', 'help'], [RESTART_BTN, '↻ RESTART', 'restart']]) {
    panel(ctx, btn.x, btn.y, btn.w, btn.h, ui.hoverButton === key ? '#546e7a' : '#37474f', '#90a4ae', 2.5, 11);
    text(ctx, label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1, 13.5, '#ffffff');
  }
  text(ctx, '1-5 card · ←→ target', 1182, 688, 12.5, '#b0bec5', 'center', 700);
  text(ctx, 'Enter play · H help', 1182, 704, 12.5, '#b0bec5', 'center', 700);
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(14,22,44,0.96)'; ctx.fillRect(0, 0, 1280, 46);
  ctx.fillStyle = '#ffd54f'; ctx.fillRect(0, 46, 1280, 3);
  text(ctx, '🚒 RESCUE DECK', 18, 24, 22, '#ffffff', 'left');
  text(ctx, 'Play cards. Douse flames. Save the city.', 640, 24, 16, '#ffe082');
  text(ctx, `⭐ ${state.score}   🛟 ${state.saved} saved   💔 ${state.lost} lost`, 1262, 24, 16, '#ffffff', 'right');
}

export function drawBanner(ctx, state, time) {
  if (!state.banner || Date.now() > state.banner.until) return;
  const remain = state.banner.until - Date.now();
  const scale = remain > 1900 ? 1.12 : 1;
  // banner rides the top bar so it never covers buildings, flames or citizens
  ctx.save(); ctx.translate(640, 24); ctx.scale(scale, scale);
  panel(ctx, -252, -21, 504, 42, '#ffb300', '#ffffff', 3.5, 14);
  outlinedText(ctx, `⭐ ${state.banner.text} ⭐`, 0, 1, 27, '#ffffff');
  ctx.restore();
}

export function drawToast(ctx, ui) {
  if (!ui.toast || Date.now() > ui.toast.until) return;
  const w = Math.min(760, 30 + ui.toast.text.length * 9.5);
  panel(ctx, 640 - w / 2, 486, w, 40, 'rgba(183,28,28,0.95)', '#ffffff', 3, 14);
  text(ctx, ui.toast.text, 640, 507, 16.5, '#ffffff');
}
