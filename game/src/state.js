// state.js — pure game logic for RESCUE DECK (no DOM, fully testable in Node).
// Robot firefighter vs the Fire Deck: douse, shield, evacuate, draft, repeat.

import { buildRescueDeck, FIRE_CARDS, UPGRADES } from './cards.js';
import { MISSIONS } from './missions.js';

export const MAX_FIRE = 3;
export const HAND_SIZE = 5;
export const ENERGY_PER_TURN = 3;
export const LOSS_LIMIT = 4; // citizens lost that ends the run

// --- seeded RNG (mulberry32 step kept inside state, so games are reproducible) ---
export function nextRandom(state) {
  state.rng = (state.rng + 0x6d2b79f5) >>> 0;
  let t = state.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function shuffle(state, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom(state) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
export function cloneState(state) { return structuredClone(state); }

// --- game setup ---
export function createGame(seed = 73) { // seed 73: solver-verified, mission 1 clears with all 7 saved
  const state = {
    screen: 'title', seed, rng: seed >>> 0,
    missionIndex: 0, turn: 1, energy: ENERGY_PER_TURN, energyPenalty: 0,
    score: 0, saved: 0, lost: 0, combo: 0, lastSuit: null, bestCombo: 0,
    deck: [], hand: [], discard: [], fireHand: [], buildings: [],
    log: [], banner: null, draftChoices: [], perfectRescues: 0,
    extinguishedThisTurn: [], rescueChain: 0, bestChain: 0, lastPerfectTurn: -9,
    hydrantUsed: false, storm: false,
    stats: { cardsPlayed: 0, countered: 0, citizensSaved: 0, stormHeld: 0 },
    message: '',
  };
  state.deck = shuffle(state, buildRescueDeck());
  return state;
}

export function startRun(state) {
  const fresh = createGame(state.seed);
  Object.assign(state, fresh);
  state.screen = 'playing';
  startMission(state, 0);
  return state;
}

export function startMission(state, index) {
  const mission = MISSIONS[index];
  state.missionIndex = index;
  // FIRE STORM event: the last two districts, the Fire Deck plays an extra
  // simultaneous intent — you cannot answer everything, choose what to save
  state.storm = index >= 4;
  state.turn = 1;
  state.energyPenalty = 0;
  state.buildings = mission.buildings.map((b, i) => ({
    ...b, id: i, shield: false, slick: false, evacuated: false, collapsed: false,
    citizensLeft: b.citizens, maxIntegrity: b.integrity,
  }));
  state.extinguishedThisTurn = [];
  state.combo = 0; state.lastSuit = null;
  drawUpToHand(state);
  state.energy = ENERGY_PER_TURN;
  dealFireHand(state);
  pushLog(state, `${mission.name} — save everyone!`);
  if (state.storm) pushLog(state, '🌪 FIRE STORM! Extra intent every turn — choose what to save', 'fire');
}

export function currentMission(state) { return MISSIONS[state.missionIndex]; }

function pushLog(state, text, kind = 'info') {
  state.log.unshift({ text, kind });
  if (state.log.length > 7) state.log.pop();
}

function drawCards(state, count) {
  for (let i = 0; i < count; i++) {
    if (state.deck.length === 0) {
      if (state.discard.length === 0) return;
      state.deck = shuffle(state, state.discard);
      state.discard = [];
      pushLog(state, 'Deck reshuffled');
    }
    state.hand.push(state.deck.pop());
  }
}
function drawUpToHand(state) { drawCards(state, Math.max(0, HAND_SIZE - state.hand.length)); }

// The Fire Deck shows its hand face-up: next fire phase, telegraphed.
export function dealFireHand(state) {
  const mission = currentMission(state);
  const kinds = state.missionIndex === 0
    ? ['ember', 'gust', 'ember', 'gust']
    : state.missionIndex < 3
      ? ['ember', 'blaze', 'gust', 'smoke', 'spark', 'blaze']
      : ['ember', 'blaze', 'gust', 'smoke', 'spark', 'backdraft', 'heatwave', 'blaze'];
  state.fireHand = [];
  const alive = state.buildings.filter((b) => !b.collapsed && !b.evacuated);
  const intentCount = mission.fireCards + (state.storm ? 1 : 0);
  for (let i = 0; i < intentCount; i++) {
    const kind = kinds[Math.floor(nextRandom(state) * kinds.length)];
    const targetPool = alive.length ? alive : state.buildings;
    const target = targetPool[Math.floor(nextRandom(state) * targetPool.length)];
    state.fireHand.push({ kind, targetId: target.id, targetName: target.name, countered: false });
  }
  refreshFireCounters(state);
}

// Counterplay is explicit and readable: every Fire Deck intent shows how to
// beat it. Put the target OUT, or FOAM-shield it, and the intent is beaten.
// SMOKE is filtered by any foam shield; HEATWAVE needs every flame out/shielded.
export function refreshFireCounters(state) {
  for (const fc of state.fireHand) {
    const b = state.buildings[fc.targetId];
    const standing = state.buildings.filter((x) => !x.collapsed && !x.evacuated);
    fc.blocked = false;
    if (!b) { fc.countered = false; fc.counterHint = ''; continue; }
    if (fc.kind === 'smoke') {
      fc.blocked = standing.some((x) => x.shield);
      fc.countered = fc.blocked;
      fc.counterHint = fc.blocked ? 'foam filters it' : 'counter: SHIELD any building';
    } else if (fc.kind === 'heatwave') {
      const burning = standing.filter((x) => x.fire > 0);
      fc.countered = burning.length === 0;
      fc.blocked = burning.length > 0 && burning.every((x) => x.shield);
      fc.counterHint = fc.countered ? 'nothing burning'
        : fc.blocked ? 'all flames shielded' : 'counter: OUT or SHIELD every flame';
    } else if (fc.kind === 'gust') {
      fc.countered = b.collapsed || b.evacuated || b.fire === 0;
      fc.blocked = !fc.countered && !!b.shield;
      fc.counterHint = fc.countered ? 'no flames to spread'
        : fc.blocked ? 'shield holds the gust' : `counter: OUT or SHIELD ${b.name}`;
    } else {
      fc.countered = b.collapsed || b.evacuated || b.fire === 0;
      fc.blocked = !fc.countered && !!b.shield;
      fc.counterHint = fc.countered ? 'fire already out'
        : fc.blocked ? 'shield blocks it' : `counter: OUT or SHIELD ${b.name}`;
    }
    fc.targetName = b.name;
  }
}
export function fireIntentBeaten(fc) { return !!(fc.countered || fc.blocked); }

// --- playing cards ---
export function validTargets(state, card) {
  if (!card || card.cost > state.energy) return [];
  const standing = state.buildings.filter((b) => !b.collapsed && !b.evacuated);
  switch (card.kind) {
    case 'douse': case 'foam': return standing.filter((b) => b.fire > 0).map((b) => b.id);
    case 'evacuate': case 'evacuateDraw':
      // slick foam trade-off: a building foamed this turn cannot be evacuated
      // until next turn (WATER rinses the foam off and re-opens the ladder)
      return standing.filter((b) => b.fire === 0 && !b.slick && b.citizensLeft > 0).map((b) => b.id);
    case 'rain': return standing.some((b) => b.fire > 1) ? [-1] : []; // ember floor: useless vs 1-fire
    case 'foamAll': return standing.some((b) => b.fire > 0) ? [-1] : [];
    case 'hydrant': return !state.hydrantUsed && standing.some((b) => b.fire > 0) ? [-1] : [];
    default: return [];
  }
}

export function previewPlay(state, card, targetId) {
  if (!card) return '';
  if (card.cost > state.energy) return `Not enough energy (needs ${card.cost}, you have ${state.energy})`;
  const b = state.buildings[targetId];
  if (card.kind === 'rain') {
    const hits = state.buildings.filter((x) => !x.collapsed && !x.evacuated && x.fire > 1).length;
    const embers = state.buildings.filter((x) => !x.collapsed && !x.evacuated && x.fire === 1).length;
    return `${card.name} WIDE: -${card.value} on ALL, but leaves 1 ember (hits ${hits}, ${embers} at ember) — finish with WATER/FOAM`;
  }
  if (card.kind === 'foamAll')
    return `${card.name} SAFE: -${card.value} + SHIELD on ALL (blocks Fire Deck intent, slick delays evac)`;
  if (card.kind === 'hydrant')
    return state.hydrantUsed ? 'GOLDEN HYDRANT already spent this run'
      : '⭐ GOLDEN HYDRANT (once per run): -2 fire on ALL, finishes fires, rinses foam — save it for the storm?';
  if (!b) return 'Pick a building';
  if (card.kind === 'evacuate' || card.kind === 'evacuateDraw') {
    if (b.fire > 0) return `${b.name} still burns (fire ${b.fire}) — douse it to 0 first!`;
    if (b.slick) return `${b.name} is slick with foam — ladder slips! Rinse with WATER or evacuate next turn`;
    const perfect = state.extinguishedThisTurn.includes(b.id);
    return `Save ${b.citizensLeft} citizens from ${b.name} (+${b.citizensLeft * 100})${perfect ? ' + PERFECT RESCUE +150!' : ''}`;
  }
  const after = Math.max(0, b.fire - card.value);
  const intents = state.fireHand.filter((fc) => fc.targetId === b.id && !fireIntentBeaten(fc));
  const beats = card.kind === 'foam' ? intents.length : (after === 0 ? intents.length : 0);
  const role = card.kind === 'foam' ? 'SAFE' : 'FOCUSED';
  return `${card.name} ${role} on ${b.name}: fire ${b.fire} → ${after}${beats ? ` · BEATS ${beats} Fire Deck intent${beats > 1 ? 's' : ''}!` : ''}${card.kind === 'foam' ? ' + SHIELD (slick: no evac this turn)' : ' (can finish → Perfect Rescue)'}`;
}

function douseBuilding(state, building, amount, events, floor = 0) {
  if (building.collapsed || building.evacuated || building.fire === 0) return 0;
  const before = building.fire;
  // RAIN floor=1: wide but weak, it leaves a 1-fire ember it can never finish
  building.fire = Math.max(Math.min(floor, before), building.fire - amount);
  const removed = before - building.fire;
  state.score += removed * 20;
  events.push({ type: 'douse', buildingId: building.id, amount: removed });
  if (building.fire === 0 && before > 0) {
    if (!state.extinguishedThisTurn.includes(building.id)) state.extinguishedThisTurn.push(building.id);
    pushLog(state, `${building.name} fire OUT! Evacuate now for Perfect Rescue`, 'good');
    events.push({ type: 'extinguished', buildingId: building.id });
  }
  return removed;
}

export function playCard(state, handIndex, targetId) {
  const events = [];
  const card = state.hand[handIndex];
  if (!card || state.screen !== 'playing') return { ok: false, reason: 'No card selected', events };
  if (card.cost > state.energy) return { ok: false, reason: `Not enough energy for ${card.name}`, events };
  const targets = validTargets(state, card);
  const needsTarget = card.kind !== 'rain' && card.kind !== 'foamAll' && card.kind !== 'hydrant';
  if (needsTarget && !targets.includes(targetId)) {
    const b = state.buildings[targetId];
    let reason = 'Invalid target';
    if (b && (card.kind === 'evacuate' || card.kind === 'evacuateDraw') && b.fire > 0)
      reason = `${b.name} still burns — douse to 0 before evacuating`;
    else if (b && (card.kind === 'evacuate' || card.kind === 'evacuateDraw') && b.slick)
      reason = `${b.name} is slick with foam — rinse with WATER or wait a turn`;
    else if (b && b.fire === 0) reason = `${b.name} has no fire to douse`;
    return { ok: false, reason, events };
  }
  if (!needsTarget && targets.length === 0)
    return { ok: false, reason: card.kind === 'rain' ? 'RAIN cannot finish a 1-fire ember — use WATER/FOAM' : 'No building is burning', events };

  state.energy -= card.cost;
  state.hand.splice(handIndex, 1);
  if (card.kind !== 'hydrant') state.discard.push(card); // once per run: never reshuffles back
  state.stats.cardsPlayed++;
  // named cross-suit combos: FOAM then WATER = STEAM BURST (+1 douse),
  // RAIN then EVACUATE = RAINBOW RESCUE (+50 on the evacuation)
  const prevSuit = state.lastSuit;
  const steamBurst = prevSuit === 'foam' && card.suit === 'water' && card.kind === 'douse';
  const rainbowRescue = prevSuit === 'rain' && card.suit === 'evacuate';
  // chain combo: consecutive plays of the same suit build a bonus
  state.combo = state.lastSuit === card.suit ? state.combo + 1 : 1;
  state.lastSuit = card.suit;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  if (state.combo >= 2) {
    const bonus = state.combo * 10;
    state.score += bonus;
    events.push({ type: 'combo', combo: state.combo, bonus });
    pushLog(state, `COMBO x${state.combo} ${card.suit.toUpperCase()} +${bonus}`, 'good');
  }

  const building = state.buildings[targetId];
  if (steamBurst) {
    state.score += 25;
    events.push({ type: 'steamBurst', buildingId: building.id });
    pushLog(state, 'STEAM BURST! Foam + Water douses +1 extra (+25)', 'perfect');
  }
  if (card.kind === 'douse') {
    douseBuilding(state, building, card.value + (steamBurst ? 1 : 0), events);
    if (building.slick) { building.slick = false; pushLog(state, `WATER rinses foam off ${building.name} — ladder open`, 'good'); }
  } else if (card.kind === 'foam') {
    douseBuilding(state, building, card.value, events);
    building.shield = true; building.slick = true;
    events.push({ type: 'shield', buildingId: building.id });
  } else if (card.kind === 'rain') {
    for (const b of state.buildings) douseBuilding(state, b, card.value, events, 1);
    pushLog(state, 'RAIN leaves 1 ember on each roof — finish with WATER/FOAM', 'info');
  } else if (card.kind === 'hydrant') {
    state.hydrantUsed = true;
    for (const b of state.buildings) { douseBuilding(state, b, card.value, events); b.slick = false; }
    state.banner = { text: '⭐ GOLDEN HYDRANT! -2 ALL ⭐', until: Date.now() + 2200 };
    events.push({ type: 'hydrant' });
    pushLog(state, '⭐ GOLDEN HYDRANT unleashed — every roof -2 fire!', 'perfect');
  } else if (card.kind === 'foamAll') {
    for (const b of state.buildings) {
      douseBuilding(state, b, card.value, events);
      if (!b.collapsed && !b.evacuated) { b.shield = true; b.slick = true; }
    }
  }
  else if (card.kind === 'evacuate' || card.kind === 'evacuateDraw') {
    const rescued = building.citizensLeft;
    building.citizensLeft = 0;
    building.evacuated = true;
    state.saved += rescued;
    state.stats.citizensSaved += rescued;
    state.score += rescued * 100;
    events.push({ type: 'evacuate', buildingId: building.id, count: rescued });
    pushLog(state, `${rescued} citizens saved from ${building.name} +${rescued * 100}`, 'good');
    if (rainbowRescue) {
      state.score += 50;
      events.push({ type: 'rainbowRescue', buildingId: building.id });
      pushLog(state, 'RAINBOW RESCUE! Rain + Evacuate bonus +50', 'perfect');
    }
    if (state.extinguishedThisTurn.includes(building.id)) {
      // RESCUE CHAIN: Perfect Rescues on consecutive turns multiply the bonus
      state.rescueChain = (state.turn - state.lastPerfectTurn <= 1) ? state.rescueChain + 1 : 1;
      state.lastPerfectTurn = state.turn;
      state.bestChain = Math.max(state.bestChain, state.rescueChain);
      const chainBonus = 150 * state.rescueChain;
      state.score += chainBonus;
      state.perfectRescues++;
      state.banner = {
        text: state.rescueChain >= 2
          ? `⛓ RESCUE CHAIN x${state.rescueChain} +${chainBonus}`
          : 'PERFECT RESCUE +150',
        until: Date.now() + 2400,
      };
      events.push({ type: 'perfect', buildingId: building.id, chain: state.rescueChain, bonus: chainBonus });
      pushLog(state, state.rescueChain >= 2
        ? `⛓ RESCUE CHAIN x${state.rescueChain} +${chainBonus}!` : 'PERFECT RESCUE +150!', 'perfect');
    }
    if (card.kind === 'evacuateDraw') drawCards(state, 2);
  }
  refreshFireCounters(state);
  checkMissionEnd(state, events);
  return { ok: true, events };
}

// --- fire phase (opponent turn) ---
export function endTurn(state) {
  const events = [];
  if (state.screen !== 'playing') return { ok: false, events };
  pushLog(state, `— FIRE PHASE (turn ${state.turn}) —`, 'fire');
  refreshFireCounters(state);
  const beatenCount = state.fireHand.filter(fireIntentBeaten).length;

  for (const fc of state.fireHand) {
    const def = FIRE_CARDS[fc.kind];
    const b = state.buildings[fc.targetId];
    if (!b || b.collapsed || b.evacuated) continue;
    if (fc.kind === 'smoke') {
      if (fc.blocked) {
        state.stats.countered++; state.score += 30;
        pushLog(state, 'SMOKE filtered by foam shield +30', 'good');
        events.push({ type: 'countered', buildingId: b.id, kind: fc.kind });
      } else {
        state.energyPenalty += 1;
        pushLog(state, `SMOKE chokes the hose: -1 energy next turn`, 'fire');
        events.push({ type: 'smoke' });
      }
      continue;
    }
    if (fc.kind === 'heatwave') {
      const burning = state.buildings.filter((x) => !x.collapsed && !x.evacuated && x.fire > 0);
      if (burning.length === 0) {
        state.stats.countered++;
        state.score += 30;
        pushLog(state, 'HEATWAVE COUNTERED (nothing burning) +30', 'good');
        events.push({ type: 'countered', buildingId: b.id, kind: fc.kind });
      } else {
        for (const x of burning) addFire(state, x, 1, `HEATWAVE feeds ${x.name} +1 fire`, events);
      }
      continue;
    }
    if ((fc.kind === 'ember' || fc.kind === 'blaze' || fc.kind === 'spark' || fc.kind === 'backdraft') && b.fire === 0) {
      state.stats.countered++;
      state.score += 30;
      pushLog(state, `${def.name} on ${b.name} COUNTERED (fire was out) +30`, 'good');
      events.push({ type: 'countered', buildingId: b.id, kind: fc.kind });
      continue;
    }
    if (fc.kind === 'gust') {
      if (b.fire === 0) {
        state.stats.countered++; state.score += 30;
        pushLog(state, `GUST from ${b.name} COUNTERED — no flames to spread +30`, 'good');
        continue;
      }
      if (b.shield) {
        state.stats.countered++; state.score += 30;
        pushLog(state, `FOAM SHIELD holds the GUST on ${b.name} +30`, 'good');
        events.push({ type: 'countered', buildingId: b.id, kind: fc.kind });
        continue;
      }
      const neighbour = state.buildings.find((x) => x.id !== b.id && !x.collapsed && !x.evacuated && Math.abs(x.id - b.id) === 1)
        || state.buildings.find((x) => x.id !== b.id && !x.collapsed && !x.evacuated);
      if (neighbour) addFire(state, neighbour, 1, `GUST spreads fire to ${neighbour.name}`, events);
      continue;
    }
    if (b.shield) {
      state.stats.countered++; state.score += 30;
      pushLog(state, `FOAM SHIELD blocks ${def.name} on ${b.name} +30`, 'good');
      events.push({ type: 'countered', buildingId: b.id, kind: fc.kind });
      continue;
    }
    addFire(state, b, def.value, `${def.name} hits ${b.name} +${def.value} fire`, events);
    if (fc.kind === 'backdraft') {
      for (const neighbour of state.buildings.filter((x) => Math.abs(x.id - b.id) === 1 && !x.collapsed && !x.evacuated))
        addFire(state, neighbour, 1, `BACKDRAFT licks ${neighbour.name} +1 fire`, events);
    }
    if (fc.kind === 'spark') {
      const neighbour = state.buildings.find((x) => x.id !== b.id && !x.collapsed && !x.evacuated);
      if (neighbour) addFire(state, neighbour, 1, `SPARK jumps to ${neighbour.name}`, events);
    }
  }

  if (state.storm && beatenCount >= 2) {
    state.stats.stormHeld++;
    state.score += 100;
    pushLog(state, `🌪 STORM HELD — beat ${beatenCount} intents +100`, 'perfect');
    events.push({ type: 'stormHeld', beaten: beatenCount });
  }
  // flames grow, shields block, max fire eats integrity
  for (const b of state.buildings) {
    if (b.collapsed || b.evacuated || b.fire === 0) { b.shield = false; b.slick = false; continue; }
    if (b.shield) {
      pushLog(state, `FOAM SHIELD blocks ${b.name} fire growth`, 'good');
      events.push({ type: 'shieldBlock', buildingId: b.id });
    } else if (b.fire < MAX_FIRE) {
      b.fire += 1;
      pushLog(state, `${b.name} flames grow to ${b.fire}`, 'fire');
      events.push({ type: 'grow', buildingId: b.id });
    }
    if (b.fire >= MAX_FIRE) {
      b.integrity -= 1;
      pushLog(state, `${b.name} integrity ${Math.max(0, b.integrity)}/${b.maxIntegrity}!`, 'fire');
      events.push({ type: 'integrity', buildingId: b.id });
      if (b.integrity <= 0) collapseBuilding(state, b, events);
    }
    b.shield = false; b.slick = false;
  }

  if (checkMissionEnd(state, events)) return { ok: true, events };

  state.turn += 1;
  if (state.turn > currentMission(state).turns) {
    loseRun(state, 'Out of turns — the fire wins this time', events);
    return { ok: true, events };
  }
  state.energy = Math.max(1, ENERGY_PER_TURN - state.energyPenalty);
  state.energyPenalty = 0;
  state.extinguishedThisTurn = [];
  state.combo = 0; state.lastSuit = null;
  drawUpToHand(state);
  dealFireHand(state);
  return { ok: true, events };
}

function addFire(state, building, amount, logText, events) {
  if (building.shield) {
    pushLog(state, `FOAM SHIELD blocks fire on ${building.name}`, 'good');
    events.push({ type: 'shieldBlock', buildingId: building.id });
    return;
  }
  building.fire = Math.min(MAX_FIRE, building.fire + amount);
  pushLog(state, logText, 'fire');
  events.push({ type: 'fireHit', buildingId: building.id, amount });
}

function collapseBuilding(state, building, events) {
  building.collapsed = true;
  building.fire = 0;
  const lostHere = building.citizensLeft;
  building.citizensLeft = 0;
  state.lost += lostHere;
  pushLog(state, `${building.name} COLLAPSED — ${lostHere} citizens lost`, 'bad');
  events.push({ type: 'collapse', buildingId: building.id, count: lostHere });
}

// --- mission / run endings + draft ---
export function missionCleared(state) {
  return state.buildings.every((b) => b.evacuated || b.collapsed || b.citizensLeft === 0);
}

function checkMissionEnd(state, events) {
  if (state.lost >= LOSS_LIMIT) { loseRun(state, `${LOSS_LIMIT} citizens lost — the city mourns`, events); return true; }
  if (!missionCleared(state)) return false;
  const turnsLeft = Math.max(0, currentMission(state).turns - state.turn);
  const bonus = turnsLeft * 50 + 200;
  state.score += bonus;
  pushLog(state, `${currentMission(state).short} CLEAR! Bonus +${bonus}`, 'perfect');
  events.push({ type: 'missionClear', bonus });
  if (state.missionIndex >= MISSIONS.length - 1) {
    state.screen = 'win';
    state.banner = { text: 'CITY SAVED!', until: Date.now() + 3000 };
    events.push({ type: 'win' });
  } else {
    state.screen = 'draft';
    const pool = shuffle(state, [...UPGRADES]);
    state.draftChoices = pool.slice(0, 3);
    events.push({ type: 'draft' });
  }
  return true;
}

function loseRun(state, reason, events) {
  state.screen = 'loss';
  state.message = reason;
  pushLog(state, reason, 'bad');
  events.push({ type: 'loss' });
}

export function chooseDraft(state, index) {
  const card = state.draftChoices[index];
  if (!card || state.screen !== 'draft') return { ok: false };
  state.deck.push({ ...card, id: `${card.id}-${state.missionIndex}` });
  state.deck = shuffle(state, state.deck);
  state.draftChoices = [];
  state.screen = 'playing';
  pushLog(state, `Drafted ${card.name} into your deck`, 'perfect');
  startMission(state, state.missionIndex + 1);
  return { ok: true, card };
}

export function citizensRemaining(state) {
  return state.buildings.reduce((sum, b) => sum + b.citizensLeft, 0);
}
export function starRating(state) {
  if (state.lost === 0 && state.perfectRescues >= 3) return 3;
  if (state.lost <= 1) return 3;
  if (state.lost <= 2) return 2;
  return 1;
}
