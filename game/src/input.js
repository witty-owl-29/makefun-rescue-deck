// input.js — mouse + keyboard, converted to the game's 1280x720 coordinate space.

import { W, H, buildingRect } from './render-city.js';
import { HAND_CENTERS, HAND_Y, CARD_W, CARD_H, END_TURN_BTN, HELP_BTN, RESTART_BTN } from './render-cards.js';
import { DRAFT_CENTERS, AGAIN_BTN } from './render-screens.js';

export function attachInput(canvas, handlers) {
  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * W,
      y: ((event.clientY - rect.top) / rect.height) * H,
    };
  }
  canvas.addEventListener('pointermove', (e) => handlers.onMove(toGameCoords(e)));
  canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); handlers.onClick(toGameCoords(e)); });
  window.addEventListener('keydown', (e) => {
    const keys = ['1', '2', '3', '4', '5', 'ArrowLeft', 'ArrowRight', 'Enter', 'e', 'E', 'r', 'R', 'h', 'H', 'Escape', ' '];
    if (keys.includes(e.key)) e.preventDefault();
    handlers.onKey(e.key);
  });
}

export function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

// Which hand card is under the pointer? (topmost = last drawn wins)
export function handCardAt(point, handLength) {
  for (let i = handLength - 1; i >= 0; i--) {
    const cx = HAND_CENTERS[i] ?? (324 + i * 158);
    if (Math.abs(point.x - cx) <= CARD_W / 2 && Math.abs(point.y - (HAND_Y + 84)) <= CARD_H / 2 + 14) return i;
  }
  return -1;
}

export function buildingAt(point, buildings) {
  for (const b of buildings) {
    const r = buildingRect(b);
    if (point.x >= r.x - 16 && point.x <= r.x + r.w + 42 && point.y >= r.y - 78 && point.y <= 512) return b.id;
  }
  return -1;
}

export function buttonAt(point, ui) {
  if (inside(point, END_TURN_BTN)) return 'end';
  if (inside(point, HELP_BTN)) return 'help';
  if (inside(point, RESTART_BTN)) return 'restart';
  if (ui.playBtn && inside(point, ui.playBtn)) return 'play';
  if (inside(point, AGAIN_BTN)) return 'again';
  if (inside(point, { x: 540, y: 588, w: 200, h: 48 })) return 'closeHelp';
  return null;
}

export function draftCardAt(point) {
  for (let i = 0; i < DRAFT_CENTERS.length; i++) {
    if (Math.abs(point.x - DRAFT_CENTERS[i]) <= 100 && Math.abs(point.y - 408) <= 116) return i;
  }
  return -1;
}
