// shots.js — deterministic screenshot states via ?shot=cover|title|win|loss|draft.
// Each one builds a real game state through the same logic the player uses.

import { startRun, startMission, refreshFireCounters, previewPlay } from './state.js';

function handCard(suit, name, value, cost, kind, rarity, text) {
  return { id: `shot-${name}`, suit, name, value, cost, kind, rarity, text };
}
const COVER_HAND = [
  handCard('water', 'FIRE CANNON', 3, 2, 'douse', 'rare', 'FOCUSED: -3 fire\none building, can finish'),
  handCard('foam', 'FOAM BLAST', 1, 1, 'foam', 'common', 'SAFE: -1 + SHIELD\nblocks intent, slick!'),
  handCard('rain', 'RAIN SHOWER', 1, 2, 'rain', 'common', 'WIDE: -1 ALL\nleaves 1 ember'),
  handCard('evacuate', 'RESCUE LADDER', 0, 1, 'evacuate', 'common', 'Save ALL citizens\n(fire must be 0)'),
  handCard('water', 'GOLDEN HYDRANT', 2, 2, 'hydrant', 'gold', 'ONCE/RUN: -2 ALL\nfinishes + rinses foam'),
];

export function applyShot(state, name, ui) {
  if (name === 'title') { state.screen = 'title'; return true; }
  if (name === 'cover') {
    startRun(state);
    startMission(state, 1); // HARBOR ROW, mid-action
    state.score = 1540; state.saved = 10; state.lost = 0;
    state.turn = 3; state.energy = 3; state.combo = 2; state.lastSuit = 'water';
    state.perfectRescues = 3; state.rescueChain = 2; state.bestChain = 2; state.lastPerfectTurn = 3;
    const [cafe, library, market] = state.buildings;
    cafe.fire = 2; cafe.citizensLeft = 3; cafe.integrity = 3;
    library.fire = 0; library.citizensLeft = 0; library.evacuated = true; // just Perfect-Rescued
    market.fire = 1; market.citizensLeft = 2; market.shield = true;
    state.hand = structuredClone(COVER_HAND);
    state.deck = state.deck.slice(0, 42);
    state.discard = [structuredClone(COVER_HAND[1])]; // 42 deck + 5 hand + 1 discard = 48-card deck
    state.fireHand = [
      { kind: 'blaze', targetId: 0, targetName: 'CAFE', countered: false },
      { kind: 'gust', targetId: 2, targetName: 'MARKET', countered: false },
      { kind: 'smoke', targetId: 1, targetName: 'LIBRARY', countered: false },
    ];
    refreshFireCounters(state);
    state.log = [
      { text: '⛓ RESCUE CHAIN x2 +300!', kind: 'perfect' },
      { text: '3 citizens saved from LIBRARY +300', kind: 'good' },
      { text: 'FOAM SHIELD blocks GUST + SMOKE', kind: 'good' },
      { text: 'BLAZE → CAFE: counter it!', kind: 'fire' },
    ];
    state.banner = { text: '⛓ RESCUE CHAIN x2 +300', until: Date.now() + 60000 };
    ui.selected = 0; ui.hoverTarget = 0;
    ui.preview = previewPlay(state, state.hand[0], 0);
    ui.waterArc = { buildingId: 0, until: Date.now() + 60000 };
    return true;
  }
  if (name === 'win') {
    startRun(state);
    state.screen = 'win';
    state.score = 7450; state.saved = 54; state.lost = 1;
    state.perfectRescues = 9; state.bestCombo = 5; state.bestChain = 3; state.rescueChain = 3;
    state.stats = { cardsPlayed: 64, countered: 14, citizensSaved: 54, stormHeld: 3 };
    return true;
  }
  if (name === 'loss') {
    startRun(state);
    startMission(state, 4);
    state.screen = 'loss';
    state.score = 2460; state.saved = 31; state.lost = 4;
    state.perfectRescues = 1; state.bestCombo = 2;
    state.stats = { cardsPlayed: 21, countered: 2, citizensSaved: 9 };
    state.message = '4 citizens lost — the city mourns';
    return true;
  }
  if (name === 'draft') {
    startRun(state);
    state.screen = 'draft';
    state.score = 1180; state.saved = 7; state.lost = 0;
    state.draftChoices = [
      handCard('water', 'GOLDEN HOSE', 4, 2, 'douse', 'gold', 'Douse 4 fire\non one building'),
      handCard('rain', 'STORM RAIN', 3, 3, 'rain', 'gold', 'Douse 3 fire\non ALL buildings'),
      handCard('foam', 'FOAM WALL', 1, 2, 'foamAll', 'gold', 'Douse 1 + SHIELD\non ALL buildings'),
    ];
    return true;
  }
  return false;
}
