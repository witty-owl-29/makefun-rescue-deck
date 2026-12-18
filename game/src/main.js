// main.js — RESCUE DECK entry point: game loop, particles, water arcs, screen routing.
// Play cards. Douse flames. Save the city.

import { createGame, startRun, playCard, endTurn, chooseDraft, validTargets, previewPlay } from './state.js';
import { drawSky, drawCity, drawRobot, buildingRect, BUILDING_CENTERS } from './render-city.js';
import { drawTopBar, drawLeftHud, drawRightHud, drawFireHand, drawPlayerHand, drawBottomPanels, drawBanner, drawToast } from './render-cards.js';
import { drawTitleScreen, drawDraftScreen, drawWinScreen, drawLossScreen, drawHelpOverlay } from './render-screens.js';
import { attachInput, handCardAt, buildingAt, buttonAt, draftCardAt } from './input.js';
import { applyShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const state = createGame();
const ui = {
  selected: -1, hoverCard: -1, hoverTarget: -1, hoverButton: null, hoverDraft: -1,
  preview: '', toast: null, help: false, playBtn: null, waterArc: null, shakeUntil: 0,
};
const particles = [];
window.__rescueDeck = { state, ui };

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  applyShot(state, shot, ui);
  document.querySelector('.hint').style.display = 'none'; // canvas fills the frame exactly
}

function toast(text) { ui.toast = { text, until: Date.now() + 2600 }; }

function spawnParticles(x, y, count, colors, speed = 130, gravity = 260, size = 5) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    particles.push({
      x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 70,
      life: 0.7 + Math.random() * 0.6, age: 0,
      color: colors[i % colors.length], size: size * (0.6 + Math.random() * 0.9), gravity,
    });
  }
}

function buildingTop(id) {
  const b = state.buildings[id];
  const r = buildingRect(b);
  return { x: BUILDING_CENTERS[id], y: r.y + 6 };
}

function handleEvents(events, cardSuit = null) {
  for (const ev of events) {
    if (ev.type === 'douse') { const p = buildingTop(ev.buildingId); spawnParticles(p.x, p.y, 26, ['#4fc3f7', '#b3e5fc', '#ffffff'], 170, 340, 5); }
    if (ev.type === 'extinguished') { const p = buildingTop(ev.buildingId); spawnParticles(p.x, p.y - 24, 22, ['#69f0ae', '#ffffff'], 120, 120, 5); }
    if (ev.type === 'evacuate') { const p = buildingTop(ev.buildingId); spawnParticles(p.x, p.y + 60, 24, ['#ffd54f', '#ff8a80', '#69f0ae'], 150, 200, 6); sfx.rescue(); }
    if (ev.type === 'perfect') { spawnParticles(640, 300, 70, ['#ffd54f', '#ef5350', '#42a5f5', '#66bb6a', '#ab47bc'], 260, 300, 6); sfx.perfect(); }
    if (ev.type === 'fireHit' || ev.type === 'grow') { const p = buildingTop(ev.buildingId); spawnParticles(p.x, p.y - 20, 18, ['#fb8c00', '#e64a19', '#fdd835'], 110, -60, 6); sfx.fire(); }
    if (ev.type === 'countered') { const p = buildingTop(ev.buildingId); spawnParticles(p.x, p.y - 30, 24, ['#69f0ae', '#ffffff'], 140, 80, 5); sfx.counter(); }
    if (ev.type === 'collapse') { ui.shakeUntil = Date.now() + 450; const p = buildingTop(ev.buildingId); spawnParticles(p.x, 460, 46, ['#8d6e63', '#5d4037', '#b0bec5'], 190, 260, 7); sfx.fire(); }
    if (ev.type === 'win') sfx.win();
    if (ev.type === 'loss') sfx.loss();
    if (ev.type === 'draft') sfx.draft();
  }
  if (cardSuit === 'water') sfx.splash();
  else if (cardSuit === 'foam') sfx.foam();
  else if (cardSuit === 'rain') sfx.rain();
}

function selectedCard() { return ui.selected >= 0 ? state.hand[ui.selected] : null; }

function displayTargetIds() {
  const card = selectedCard();
  if (!card) return [];
  const targets = validTargets(state, card);
  if (targets.includes(-1)) return state.buildings.filter((b) => b.fire > 0 && !b.collapsed && !b.evacuated).map((b) => b.id);
  return targets;
}

function refreshPreview() {
  const card = selectedCard();
  if (!card) { ui.preview = ''; return; }
  const target = ui.hoverTarget >= 0 ? ui.hoverTarget : displayTargetIds()[0];
  ui.preview = previewPlay(state, card, target ?? -1);
}

function tryPlay(buildingId) {
  const card = selectedCard();
  if (!card) return;
  const isArea = card.kind === 'rain' || card.kind === 'foamAll';
  const result = playCard(state, ui.selected, isArea ? -1 : buildingId);
  if (!result.ok) { toast(result.reason); sfx.error(); return; }
  if (card.kind === 'douse' || card.kind === 'foam') ui.waterArc = { buildingId, until: Date.now() + 750 };
  if (isArea) ui.waterArc = { buildingId: 1, until: Date.now() + 750, rain: true };
  handleEvents(result.events, card.suit);
  ui.selected = -1; ui.hoverTarget = -1; ui.preview = '';
}

function doEndTurn() {
  const result = endTurn(state);
  if (result.ok) {
    handleEvents(result.events);
    ui.selected = -1; ui.hoverTarget = -1; ui.preview = '';
    if (state.screen === 'playing') toast(`Turn ${state.turn} — Fire Deck shows its hand!`);
  }
}

function selectCard(index) {
  if (index < 0 || index >= state.hand.length) return;
  ui.selected = ui.selected === index ? -1 : index;
  ui.hoverTarget = displayTargetIds()[0] ?? -1;
  sfx.select();
  refreshPreview();
  const card = selectedCard();
  if (card && card.cost > state.energy) toast(`${card.name} needs ${card.cost} energy — you have ${state.energy}`);
  else if (card && displayTargetIds().length === 0) toast(`No valid target for ${card.name} right now`);
}

const handlers = {
  onMove(point) {
    ui.hoverButton = buttonAt(point, ui);
    if (state.screen === 'playing' && !ui.help) {
      ui.hoverCard = handCardAt(point, state.hand.length);
      const b = buildingAt(point, state.buildings);
      if (b >= 0 && selectedCard()) { ui.hoverTarget = b; refreshPreview(); }
    }
    if (state.screen === 'draft') ui.hoverDraft = draftCardAt(point);
    canvas.style.cursor = (ui.hoverButton || ui.hoverCard >= 0 || ui.hoverDraft >= 0) ? 'pointer' : 'default';
  },
  onClick(point) {
    if (ui.help) { ui.help = false; return; }
    const button = buttonAt(point, ui);
    if (state.screen === 'title') {
      if (button === 'play') { startRun(state); sfx.play(); }
      return;
    }
    if (state.screen === 'win' || state.screen === 'loss') {
      if (button === 'again') { startRun(state); sfx.play(); }
      return;
    }
    if (state.screen === 'draft') {
      const idx = draftCardAt(point);
      if (idx >= 0) { const r = chooseDraft(state, idx); if (r.ok) { sfx.draft(); toast(`${r.card.name} added to your deck!`); } }
      return;
    }
    if (state.screen !== 'playing') return;
    if (button === 'end') { doEndTurn(); return; }
    if (button === 'help') { ui.help = true; return; }
    if (button === 'restart') { startRun(state); ui.selected = -1; toast('New rescue run started!'); return; }
    const cardIndex = handCardAt(point, state.hand.length);
    if (cardIndex >= 0) { selectCard(cardIndex); return; }
    const buildingId = buildingAt(point, state.buildings);
    if (buildingId >= 0 && selectedCard()) tryPlay(buildingId);
  },
  onKey(key) {
    if (key === 'h' || key === 'H') { ui.help = !ui.help; return; }
    if (ui.help) { if (key === 'Escape' || key === 'Enter') ui.help = false; return; }
    if (state.screen === 'title' && (key === 'Enter' || key === ' ')) { startRun(state); sfx.play(); return; }
    if ((state.screen === 'win' || state.screen === 'loss') && (key === 'Enter' || key === 'r' || key === 'R')) { startRun(state); return; }
    if (state.screen === 'draft' && ['1', '2', '3'].includes(key)) { chooseDraft(state, Number(key) - 1); sfx.draft(); return; }
    if (state.screen !== 'playing') return;
    if (['1', '2', '3', '4', '5'].includes(key)) selectCard(Number(key) - 1);
    else if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const targets = displayTargetIds();
      if (!targets.length) return;
      const dir = key === 'ArrowRight' ? 1 : -1;
      const at = targets.indexOf(ui.hoverTarget);
      ui.hoverTarget = targets[(at + dir + targets.length) % targets.length];
      refreshPreview(); sfx.select();
    } else if (key === 'Enter') {
      const targets = displayTargetIds();
      if (selectedCard() && targets.length) tryPlay(ui.hoverTarget >= 0 ? ui.hoverTarget : targets[0]);
    } else if (key === 'e' || key === 'E') doEndTurn();
    else if (key === 'r' || key === 'R') { startRun(state); ui.selected = -1; }
    else if (key === 'Escape') { ui.selected = -1; ui.preview = ''; }
  },
};
attachInput(canvas, handlers);

function drawWaterArc(nozzle, time) {
  if (!ui.waterArc || Date.now() > ui.waterArc.until) return;
  const target = buildingTop(ui.waterArc.buildingId);
  const midX = (nozzle.x + target.x) / 2, midY = Math.min(nozzle.y, target.y) - 130;
  ctx.strokeStyle = 'rgba(79,195,247,0.85)';
  ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(nozzle.x, nozzle.y);
  ctx.quadraticCurveTo(midX, midY, target.x, target.y - 16); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(nozzle.x, nozzle.y);
  ctx.quadraticCurveTo(midX, midY, target.x, target.y - 16); ctx.stroke();
  // droplets racing along the arc
  for (let i = 0; i < 16; i++) {
    const t = ((time / 620) + i / 16) % 1;
    const x = (1 - t) * (1 - t) * nozzle.x + 2 * (1 - t) * t * midX + t * t * target.x;
    const y = (1 - t) * (1 - t) * nozzle.y + 2 * (1 - t) * t * midY + t * t * (target.y - 16);
    ctx.fillStyle = '#b3e5fc';
    ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  if (ui.waterArc.rain) {
    ctx.strokeStyle = 'rgba(179,157,219,0.8)'; ctx.lineWidth = 3;
    for (let i = 0; i < 42; i++) {
      const x = 240 + ((i * 97) % 820);
      const y = 190 + ((i * 61 + time / 4) % 250);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17); ctx.stroke();
    }
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    if (p.age >= p.life) { particles.splice(i, 1); continue; }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
}
function drawParticles() {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  updateParticles(dt);
  ctx.save();
  if (Date.now() < ui.shakeUntil) ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 7);

  if (state.screen === 'title') drawTitleScreen(ctx, state, now, ui);
  else if (state.screen === 'draft') drawDraftScreen(ctx, state, now, ui);
  else if (state.screen === 'win') drawWinScreen(ctx, state, now, ui);
  else if (state.screen === 'loss') drawLossScreen(ctx, state, now, ui);
  else {
    drawSky(ctx, now);
    drawCity(ctx, state, now, { targetIds: displayTargetIds(), hoverTarget: ui.hoverTarget });
    // robot hero in the street, right of centre so the LIBRARY OPEN pill
    // stays fully readable; hose aimed at the current target
    const aimId = ui.hoverTarget >= 0 ? ui.hoverTarget : (displayTargetIds()[0] ?? 1);
    const aimPoint = buildingTop(aimId);
    const aimAngle = Math.atan2(aimPoint.y - 410, aimPoint.x - 736);
    const nozzle = drawRobot(ctx, 692, 526, 0.92, now, aimAngle, false);
    drawWaterArc(nozzle, now);
    drawParticles();
    drawFireHand(ctx, state, now);
    drawTopBar(ctx, state);
    drawLeftHud(ctx, state);
    drawRightHud(ctx, state, ui);
    drawPlayerHand(ctx, state, ui, now);
    drawBottomPanels(ctx, state, ui);
    drawBanner(ctx, state, now);
    drawToast(ctx, ui);
  }
  if (state.screen !== 'playing') drawParticles();
  ctx.restore();
  if (ui.help) drawHelpOverlay(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
