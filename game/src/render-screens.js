// render-screens.js — title, draft, win, loss and help screens.

import { SUITS, FIRE_CARDS } from './cards.js';
import { MISSIONS } from './missions.js';
import { starRating } from './state.js';
import { NAVY, panel, roundRect, text, outlinedText, drawSky, drawRobot, drawFlame, drawCitizen, drawAmbulance, drawHydrant } from './render-city.js';
import { drawPlayerCard, drawSuitShape } from './render-cards.js';

export const PLAY_BTN = { x: 490, y: 560, w: 300, h: 72 };
export const AGAIN_BTN = { x: 490, y: 596, w: 300, h: 68 };
export const DRAFT_CENTERS = [400, 640, 880];

const SUIT_CARDS = [
  { id: 't-water', suit: 'water', name: 'HOSE JET', value: 2, cost: 1, kind: 'douse', rarity: 'common', text: 'FOCUSED: -2 fire\none building, can finish' },
  { id: 't-foam', suit: 'foam', name: 'FOAM BLAST', value: 1, cost: 1, kind: 'foam', rarity: 'common', text: 'SAFE: -1 + SHIELD\nblocks intent, slick!' },
  { id: 't-rain', suit: 'rain', name: 'RAIN SHOWER', value: 1, cost: 2, kind: 'rain', rarity: 'common', text: 'WIDE: -1 ALL\nleaves 1 ember' },
  { id: 't-evac', suit: 'evacuate', name: 'RESCUE LADDER', value: 0, cost: 1, kind: 'evacuate', rarity: 'common', text: 'Save ALL citizens\n(fire must be 0)' },
];

function miniCity(ctx, time, mood = 'sunset', fireLevel = 1) {
  drawSky(ctx, time, mood);
  // background skyline: layered towers so no frame reads empty
  const skyline = [
    [36, 150, 92, '#5e35b1'], [150, 110, 76, '#3949ab'], [430, 128, 84, '#6a1b9a'],
    [760, 118, 80, '#283593'], [1064, 142, 96, '#4527a0'], [1180, 104, 72, '#3949ab'],
  ];
  for (const [x, h, w, color] of skyline) {
    panel(ctx, x, 452 - h, w, h, color, NAVY, 2.5, 8);
    for (let row = 0; row < Math.floor(h / 34); row++) for (let col = 0; col < 2; col++)
      panel(ctx, x + 12 + col * (w / 2), 452 - h + 14 + row * 34, 18, 20, (row + col) % 3 ? '#fff9c4' : '#ff7043', NAVY, 1.6, 4);
  }
  // street lamps + trees along the island
  for (const x of [150, 470, 810, 1130]) {
    ctx.strokeStyle = NAVY; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, 500); ctx.lineTo(x, 448); ctx.stroke();
    ctx.fillStyle = '#ffe082'; ctx.beginPath(); ctx.arc(x, 442, 10, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2.5; ctx.stroke();
  }
  for (const x of [300, 620, 980]) {
    ctx.fillStyle = '#6d4c41'; ctx.fillRect(x - 5, 472, 10, 30);
    ctx.fillStyle = '#2e7d32'; ctx.beginPath(); ctx.arc(x, 452, 26, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = NAVY; ctx.stroke();
  }
  // island strip
  panel(ctx, 90, 452, 1100, 96, '#57b25e', NAVY, 3.5, 20);
  ctx.fillStyle = '#455a7a'; ctx.fillRect(102, 500, 1076, 36);
  ctx.fillStyle = '#ffd54f';
  for (let x = 130; x < 1150; x += 56) ctx.fillRect(x, 515, 28, 5);
  // three chunky buildings
  const specs = [
    { x: 216, w: 176, h: 200, color: '#ff8a65', roof: '#c62828', sign: 'BAKERY', fire: 2 * fireLevel },
    { x: 892, w: 186, h: 238, color: '#4db6ac', roof: '#00695c', sign: 'HOTEL', fire: 1 * fireLevel },
  ];
  for (const b of specs) {
    const top = 500 - b.h;
    panel(ctx, b.x, top, b.w, b.h, b.color, NAVY, 3.5, 10);
    ctx.fillStyle = b.roof;
    ctx.beginPath();
    ctx.moveTo(b.x - 8, top + 8); ctx.lineTo(b.x + 24, top - 22);
    ctx.lineTo(b.x + b.w + 10, top - 22); ctx.lineTo(b.x + b.w + 8, top + 8);
    ctx.closePath(); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = NAVY; ctx.stroke();
    panel(ctx, b.x + b.w / 2 - 58, top + 12, 116, 28, '#fff8e1', NAVY, 3, 8);
    text(ctx, b.sign, b.x + b.w / 2, top + 27, 18, NAVY);
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
      panel(ctx, b.x + 20 + col * 56, top + 54 + row * 46, 38, 36, (row + col) % 3 === 0 ? '#ff7043' : '#fff9c4', NAVY, 2.2, 5);
    }
    for (let i = 0; i < b.fire; i++) drawFlame(ctx, b.x + 52 + i * 76, top - 16, 40, time, i + b.x);
    drawCitizen(ctx, b.x - 20, 498, b.x % 7, 0.9, time / 300);
    drawCitizen(ctx, b.x + b.w + 20, 498, (b.x % 7) + 2, 0.9, time / 300 + 2);
  }
  drawAmbulance(ctx, 1096, 548, 0.85);
  drawHydrant(ctx, 428, 540);
}

export function drawTitleScreen(ctx, state, time, ui) {
  miniCity(ctx, time);
  // title block
  outlinedText(ctx, 'RESCUE DECK', 640, 96, 92, '#ffd54f');
  panel(ctx, 310, 148, 660, 42, 'rgba(18,28,52,0.92)', '#ffffff', 3, 14);
  text(ctx, '48 Cards  ·  6 Districts  ·  55 Citizens  ·  👑 Boss Finale', 640, 170, 22, '#ffffff');
  text(ctx, 'Beat the face-up Fire Deck. Chain Perfect Rescues!', 640, 214, 21, '#ffffff');
  // robot hero centre, fan of the 4 suit cards in front
  drawRobot(ctx, 640, 484, 0.88, time, -0.55, false);
  SUIT_CARDS.forEach((card, i) => {
    const cx = 640 + (i - 1.5) * 152;
    drawPlayerCard(ctx, card, cx, 624, 140, 154, { angle: (i - 1.5) * 0.06 });
  });
  // how-to chips left/right, clear of the buildings
  const chips = [
    ['💧 TRADE-OFFS', 'water finishes · foam\nshields · rain = ember', 112, 272],
    ['⛓ RESCUE CHAIN', 'Perfect Rescues in a\nrow multiply +150 xN', 112, 356],
    ['🔥 FIRE DECK', 'intent face-up —\nOUT or SHIELD to beat', 1168, 272],
    ['🌪 FIRE STORM + BOSS', 'district 6: Inferno Boss\n5 citizens — save them!', 1168, 356],
  ];
  for (const [title, sub, cx, cy] of chips) {
    panel(ctx, cx - 100, cy - 36, 200, 72, 'rgba(255,255,255,0.94)', NAVY, 3, 14);
    text(ctx, title, cx, cy - 16, 18, NAVY);
    sub.split('\n').forEach((line, i) => text(ctx, line, cx, cy + 8 + i * 18, 14.5, '#37474f', 'center', 700));
  }
  // district map (6 missions)
  MISSIONS.forEach((m, i) => {
    const cx = 340 + i * 120;
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath(); ctx.arc(cx, 242, 17, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = NAVY; ctx.stroke();
    text(ctx, String(i + 1), cx, 243, 17, NAVY);
    if (i < 5) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.setLineDash([7, 6]); ctx.beginPath(); ctx.moveTo(cx + 19, 242); ctx.lineTo(cx + 101, 242); ctx.stroke(); ctx.setLineDash([]); }
  });
  // play button at the robot's feet, above the card fan
  const b = { x: 516, y: 492, w: 248, h: 58 };
  ui.playBtn = b;
  panel(ctx, b.x, b.y, b.w, b.h, ui.hoverButton === 'play' ? '#43a047' : '#2e7d32', '#ffffff', 4, 18);
  text(ctx, '▶  PLAY', 640, b.y + 30, 30, '#ffffff');
}

export function drawDraftScreen(ctx, state, time, ui) {
  drawSky(ctx, time);
  panel(ctx, 140, 70, 1000, 580, 'rgba(18,28,52,0.94)', '#ffd54f', 4, 24);
  outlinedText(ctx, 'MISSION CLEAR! 🎉', 640, 130, 48, '#69f0ae');
  text(ctx, `Score ${state.score} · ${state.saved} citizens saved · ${state.lost} lost`, 640, 176, 20, '#ffffff');
  text(ctx, 'Choose 1 upgrade card to add to your deck:', 640, 216, 21, '#ffe082');
  state.draftChoices.forEach((card, i) => {
    const hover = ui.hoverDraft === i;
    drawPlayerCard(ctx, card, DRAFT_CENTERS[i], 408 + (hover ? -14 : 0), 196, 224, { glow: hover });
    ctx.fillStyle = NAVY;
    ctx.beginPath(); ctx.arc(DRAFT_CENTERS[i], 556, 17, 0, Math.PI * 2); ctx.fill();
    text(ctx, String(i + 1), DRAFT_CENTERS[i], 557, 17, '#ffffff');
  });
  text(ctx, `Next: ${MISSIONS[state.missionIndex + 1].name} — the Fire Deck gets meaner…`, 640, 606, 18, '#ffab91');
}

function scoreBreakdown(ctx, state, cx, topY) {
  const rows = [
    ['⭐ Final score', String(state.score)],
    ['🛟 Citizens saved', `${state.saved}  (+${state.saved * 100})`],
    ['💔 Citizens lost', String(state.lost)],
    ['🏆 Perfect Rescues', String(state.perfectRescues)],
    ['⛓ Best Rescue Chain', `x${Math.max(1, state.bestChain || 1)}`],
    ['🔥 Fire intents beaten', String(state.stats.countered)],
    ['🌪 Storms held', String(state.stats.stormHeld || 0)],
    ['🃏 Cards played', String(state.stats.cardsPlayed)],
    ['⚡ Best combo', `x${Math.max(1, state.bestCombo)}`],
  ];
  panel(ctx, cx - 210, topY, 420, rows.length * 34 + 24, 'rgba(255,255,255,0.95)', NAVY, 3.5, 18);
  rows.forEach(([label, value], i) => {
    text(ctx, label, cx - 186, topY + 30 + i * 34, 17, NAVY, 'left', 700);
    text(ctx, value, cx + 186, topY + 30 + i * 34, 17, NAVY, 'right');
  });
}

export function drawWinScreen(ctx, state, time, ui) {
  miniCity(ctx, time, 'sunset', 0); // every flame is out
  // confetti
  const colors = ['#ffd54f', '#ef5350', '#42a5f5', '#66bb6a', '#ab47bc', '#ffa726'];
  for (let i = 0; i < 90; i++) {
    const x = (i * 149 + Math.sin(time / 600 + i) * 22 + 1280) % 1280;
    const y = ((i * 83 + time / 14) % 760) - 20;
    ctx.save(); ctx.translate(x, y); ctx.rotate(time / 300 + i);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(-6, -3, 12, 6);
    ctx.restore();
  }
  outlinedText(ctx, 'CITY SAVED!', 640, 84, 76, '#69f0ae');
  const stars = starRating(state);
  for (let i = 0; i < 3; i++) {
    outlinedText(ctx, '★', 640 + (i - 1) * 84, 158, 64, i < stars ? '#ffd54f' : 'rgba(255,255,255,0.35)');
  }
  drawRobot(ctx, 188, 520, 1.05, time, -2.2, true);
  for (let i = 0; i < 6; i++) drawCitizen(ctx, 306 + i * 44, 556, i, 1, time / 240 + i);
  scoreBreakdown(ctx, state, 700, 206);
  // fan of suit cards bottom-right (small, fully readable; spaced wider
  // than the card width so no name or rules line is clipped by a neighbour)
  SUIT_CARDS.forEach((card, i) => {
    drawPlayerCard(ctx, card, 904 + i * 102, 622, 100, 114, { angle: (i - 1.5) * 0.05 });
  });
  const b = AGAIN_BTN;
  panel(ctx, b.x, b.y, b.w, b.h, ui.hoverButton === 'again' ? '#43a047' : '#2e7d32', '#ffffff', 4, 18);
  text(ctx, '▶  PLAY AGAIN', 640, b.y + 35, 27, '#ffffff');
}

export function drawLossScreen(ctx, state, time, ui) {
  miniCity(ctx, time, 'smoke');
  // smoke puffs
  ctx.fillStyle = 'rgba(55,71,79,0.55)';
  for (let i = 0; i < 14; i++) {
    const x = 120 + (i * 173) % 1060, y = 210 + ((i * 61) % 150) + Math.sin(time / 900 + i) * 8;
    ctx.beginPath(); ctx.arc(x, y, 34 + (i % 4) * 12, 0, Math.PI * 2); ctx.fill();
  }
  outlinedText(ctx, 'CITY LOST', 640, 84, 76, '#ff8a80');
  panel(ctx, 340, 128, 600, 42, 'rgba(18,28,52,0.92)', '#ff8a80', 3, 14);
  text(ctx, state.message || 'The fire wins this time', 640, 150, 19, '#ffffff');
  drawRobot(ctx, 188, 530, 1.0, time, -0.4, false);
  scoreBreakdown(ctx, state, 700, 196);
  // the Fire Deck gloats, face-up
  text(ctx, '🔥 THE FIRE DECK WINS', 1024, 578, 16, '#ffab91');
  ['blaze', 'gust', 'ember'].forEach((kind, i) => {
    const def = FIRE_CARDS[kind];
    const cx = 946 + i * 78, cy = 652;
    panel(ctx, cx - 36, cy - 52, 72, 104, '#3e2723', '#ff7043', 3, 10);
    drawFlame(ctx, cx, cy - 12, 22, time, i * 2);
    text(ctx, def.name, cx, cy + 22, 14, '#ffe082');
    text(ctx, def.text.split('\n')[0], cx, cy + 40, 12, '#ffccbc', 'center', 700);
  });
  const b = AGAIN_BTN;
  panel(ctx, b.x, b.y, b.w, b.h, ui.hoverButton === 'again' ? '#ef5350' : '#c62828', '#ffffff', 4, 18);
  text(ctx, '↻  TRY AGAIN', 640, b.y + 35, 27, '#ffffff');
}

export function drawHelpOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(10,16,34,0.78)'; ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 240, 64, 800, 592, '#fff8e1', NAVY, 4, 24);
  outlinedText(ctx, 'HOW TO PLAY', 640, 112, 42, '#e64a19');
  const lines = [
    ['🎯 GOAL', 'Save 55 citizens across 6 districts. Lose 4 citizens (or run out of turns) and the city falls.'],
    ['💧 WATER FOCUSED', 'Finishes one building.  🫧 FOAM SAFE shields intent but slick delays evac a turn.'],
    ['🌧 RAIN WIDE', 'Hits ALL buildings but leaves 1 ember.  🪜 EVACUATE only at fire 0, not slick.'],
    ['⛓ RESCUE CHAIN', 'Douse to 0 + evacuate same turn = Perfect +150. Consecutive turns multiply x2, x3…'],
    ['🔥 FIRE DECK', 'Opponent intent is face-up, counter printed on it. Resolves at END TURN.'],
    ['🛡 COUNTER', 'OUT or SHIELD the target to beat intent (+30). Foam also filters SMOKE.'],
    ['⭐🌪 EVENTS', 'GOLDEN HYDRANT once per run: -2 ALL. Final districts: FIRE STORM extra intent.'],
    ['⚡ ENERGY', '3 per turn. Card cost is the gold orb. SMOKE steals 1 energy next turn.'],
    ['🏠 INTEGRITY', 'Fire at 3 eats a heart each turn. 0 hearts = collapse, citizens inside are lost.'],
    ['🃏 DRAFT', 'Clear a district, draft 1 of 3 gold upgrades into your 48-card deck. FOAM then WATER = STEAM BURST, RAIN then EVACUATE = RAINBOW RESCUE.'],
    ['⌨ KEYS', '1-5 select card · ←/→ choose building · Enter play · E end turn · R restart · H help'],
  ];
  lines.forEach(([title, body], i) => {
    const y = 156 + i * 40;
    text(ctx, title, 282, y, 16.5, NAVY, 'left');
    // wrap body to two lines max, right of the title
    ctx.font = '700 15px "Trebuchet MS", sans-serif';
    const words = body.split(' ');
    let line1 = '', line2 = '';
    for (const word of words) {
      if (ctx.measureText(`${line1} ${word}`).width < 520 && !line2) line1 = line1 ? `${line1} ${word}` : word;
      else line2 = line2 ? `${line2} ${word}` : word;
    }
    text(ctx, line1, 520, y - (line2 ? 9 : 0), 15, '#37474f', 'left', 700);
    if (line2) text(ctx, line2, 520, y + 10, 15, '#37474f', 'left', 700);
  });
  panel(ctx, 540, 588, 200, 48, '#2e7d32', '#ffffff', 3, 14);
  text(ctx, 'CLOSE (H)', 640, 613, 19, '#ffffff');
}
