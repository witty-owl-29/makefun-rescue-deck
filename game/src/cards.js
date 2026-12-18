// cards.js — the 48-card Rescue Deck, the Fire Deck, and draft upgrades.
// Four suits, each with its own colour AND shape so it reads at thumbnail size:
// WATER = blue droplet, FOAM = mint bubbles, RAIN = violet cloud, EVACUATE = amber ladder.

export const SUITS = {
  water:    { name: 'WATER',    shape: 'droplet', color: '#1e90e8', dark: '#0b4f8a', light: '#bfe6ff' },
  foam:     { name: 'FOAM',     shape: 'bubbles', color: '#12b886', dark: '#0a6e52', light: '#c8f7e8' },
  rain:     { name: 'RAIN',     shape: 'cloud',   color: '#7c4dff', dark: '#4527a0', light: '#e2d8ff' },
  evacuate: { name: 'EVACUATE', shape: 'ladder',  color: '#f59e0b', dark: '#9a5b00', light: '#ffe9bf' },
};

// kind: douse (one building), foam (douse + shield), rain (all buildings), evacuate, upgrade variants
function card(id, suit, name, value, cost, kind, rarity, text) {
  return { id, suit, name, value, cost, kind, rarity, text };
}

// The 48-card deck: 15 water, 11 foam, 11 rain, 11 evacuate.
export function buildRescueDeck() {
  const deck = [];
  let n = 0;
  const add = (count, suit, name, value, cost, kind, rarity, text) => {
    for (let i = 0; i < count; i++) deck.push(card(`${suit}-${++n}`, suit, name, value, cost, kind, rarity, text));
  };
  add(8, 'water', 'HOSE JET', 2, 1, 'douse', 'common', 'Douse 2 fire\non one building');
  add(4, 'water', 'FIRE CANNON', 3, 2, 'douse', 'rare', 'Douse 3 fire\non one building');
  add(8, 'foam', 'FOAM BLAST', 1, 1, 'foam', 'common', 'Douse 1 + SHIELD\nblocks fire growth');
  add(5, 'rain', 'RAIN SHOWER', 1, 2, 'rain', 'common', 'Douse 1 fire\non ALL buildings');
  add(3, 'rain', 'DOWNPOUR', 2, 3, 'rain', 'rare', 'Douse 2 fire\non ALL buildings');
  add(8, 'evacuate', 'RESCUE LADDER', 0, 1, 'evacuate', 'common', 'Save ALL citizens\n(fire must be 0)');
  add(3, 'water', 'WATER BALLOON', 1, 0, 'douse', 'common', 'Douse 1 fire\nFREE (0 energy)');
  add(3, 'foam', 'FOAM CANNON', 2, 2, 'foam', 'rare', 'Douse 2 + SHIELD\nblocks fire growth');
  add(3, 'rain', 'CLOUD BURST', 2, 2, 'rain', 'rare', 'Douse 2 fire\non ALL buildings');
  add(3, 'evacuate', 'SAFETY NET', 0, 1, 'evacuateDraw', 'rare', 'Save ALL citizens\n+ draw 2 cards');
  return deck; // exactly 48
}

// The opponent: Fire Deck cards telegraph the next fire phase, face-up.
export const FIRE_CARDS = {
  ember: { kind: 'ember', name: 'EMBER', value: 1, text: '+1 fire', color: '#e64a19', icon: 'flame' },
  blaze: { kind: 'blaze', name: 'BLAZE', value: 2, text: '+2 fire', color: '#c62828', icon: 'flame' },
  gust:  { kind: 'gust',  name: 'GUST',  value: 1, text: 'spread +1\nnext door', color: '#ef6c00', icon: 'wind' },
  smoke: { kind: 'smoke', name: 'SMOKE', value: 1, text: '-1 energy\nnext turn', color: '#546e7a', icon: 'smoke' },
  spark: { kind: 'spark', name: 'SPARK', value: 1, text: '+1 fire\n+1 to neighbour', color: '#d84315', icon: 'spark' },
  backdraft: { kind: 'backdraft', name: 'BACKDRAFT', value: 1, text: '+1 fire\nboth neighbours', color: '#b71c1c', icon: 'flame' },
  heatwave: { kind: 'heatwave', name: 'HEATWAVE', value: 1, text: '+1 to every\nburning building', color: '#ff6f00', icon: 'flame' },
};

// Draft upgrades offered between missions (choose 1 of 3, added to the deck).
export const UPGRADES = [
  card('up-golden-hose', 'water', 'GOLDEN HOSE', 4, 2, 'douse', 'gold', 'Douse 4 fire\non one building'),
  card('up-storm-rain', 'rain', 'STORM RAIN', 3, 3, 'rain', 'gold', 'Douse 3 fire\non ALL buildings'),
  card('up-swift-ladder', 'evacuate', 'SWIFT LADDER', 0, 1, 'evacuateDraw', 'gold', 'Save ALL citizens\n+ draw 2 cards'),
  card('up-foam-wall', 'foam', 'FOAM WALL', 1, 2, 'foamAll', 'gold', 'Douse 1 + SHIELD\non ALL buildings'),
  card('up-turbo-pump', 'water', 'TURBO PUMP', 2, 0, 'douse', 'gold', 'Douse 2 fire\nFREE (0 energy)'),
  card('up-angel-rain', 'rain', 'ANGEL RAIN', 1, 1, 'rain', 'gold', 'Douse 1 fire\non ALL, cheap!'),
  card('up-hydrant-king', 'water', 'HYDRANT KING', 3, 1, 'douse', 'gold', 'Douse 3 fire\ncheap pressure!'),
  card('up-bubble-dome', 'foam', 'BUBBLE DOME', 2, 2, 'foamAll', 'gold', 'Douse 2 + SHIELD\non ALL buildings'),
  card('up-sky-lift', 'evacuate', 'SKY LIFT', 0, 0, 'evacuateDraw', 'gold', 'Save ALL citizens\nFREE + draw 2'),
];

export function describeCard(c) {
  const s = SUITS[c.suit];
  return `${c.name} (${s.name}) cost ${c.cost}: ${c.text.replace(/\n/g, ' ')}`;
}
