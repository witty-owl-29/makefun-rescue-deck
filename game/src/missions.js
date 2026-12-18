// missions.js — the 6 rescue districts, each a row of 3 toy buildings (18 total).

export const MISSIONS = [
  {
    name: 'MISSION 1 · MAPLE STREET',
    short: 'MAPLE ST',
    turns: 8,
    fireCards: 2,
    buildings: [
      { name: 'BAKERY', sign: 'BAKERY', color: '#ff8a65', roof: '#c62828', height: 0.72, citizens: 2, fire: 2, integrity: 3 },
      { name: 'HOTEL', sign: 'HOTEL', color: '#4db6ac', roof: '#00695c', height: 1.0, citizens: 3, fire: 1, integrity: 3 },
      { name: 'SCHOOL', sign: 'SCHOOL', color: '#ffd54f', roof: '#e65100', height: 0.82, citizens: 2, fire: 0, integrity: 3 },
    ],
  },
  {
    name: 'MISSION 2 · HARBOR ROW',
    short: 'HARBOR ROW',
    turns: 8,
    fireCards: 3,
    buildings: [
      { name: 'CAFE', sign: 'CAFE', color: '#f48fb1', roof: '#ad1457', height: 0.78, citizens: 3, fire: 2, integrity: 3 },
      { name: 'LIBRARY', sign: 'LIBRARY', color: '#64b5f6', roof: '#1565c0', height: 1.05, citizens: 3, fire: 3, integrity: 3 },
      { name: 'MARKET', sign: 'MARKET', color: '#aed581', roof: '#558b2f', height: 0.85, citizens: 2, fire: 1, integrity: 3 },
    ],
  },
  {
    name: 'MISSION 3 · SUNSET TOWERS',
    short: 'SUNSET TWR',
    turns: 9,
    fireCards: 3,
    buildings: [
      { name: 'THEATRE', sign: 'THEATRE', color: '#ba68c8', roof: '#6a1b9a', height: 0.9, citizens: 3, fire: 3, integrity: 3 },
      { name: 'HOSPITAL', sign: 'HOSPITAL', color: '#e0f2f1', roof: '#00838f', height: 1.12, citizens: 4, fire: 2, integrity: 3 },
      { name: 'STATION', sign: 'STATION', color: '#ffb74d', roof: '#bf360c', height: 0.8, citizens: 3, fire: 2, integrity: 3 },
    ],
  },
  {
    name: 'MISSION 4 · LANTERN MARKET',
    short: 'LANTERN MKT',
    turns: 9,
    fireCards: 3,
    buildings: [
      { name: 'NOODLE BAR', sign: 'NOODLES', color: '#ffcc80', roof: '#d84315', height: 0.8, citizens: 3, fire: 2, integrity: 3 },
      { name: 'TEA HOUSE', sign: 'TEA HOUSE', color: '#a5d6a7', roof: '#2e7d32', height: 0.95, citizens: 3, fire: 3, integrity: 3 },
      { name: 'TOY SHOP', sign: 'TOY SHOP', color: '#90caf9', roof: '#283593', height: 0.84, citizens: 3, fire: 1, integrity: 3 },
    ],
  },
  {
    name: 'MISSION 5 · CLOCKTOWER SQUARE',
    short: 'CLOCK SQ',
    turns: 9,
    fireCards: 4,
    buildings: [
      { name: 'CLOCKTOWER', sign: 'CLOCK', color: '#d7ccc8', roof: '#4e342e', height: 1.14, citizens: 3, fire: 2, integrity: 4 },
      { name: 'POST OFFICE', sign: 'POST', color: '#ef9a9a', roof: '#b71c1c', height: 0.86, citizens: 4, fire: 3, integrity: 3 },
      { name: 'AQUARIUM', sign: 'AQUARIUM', color: '#80deea', roof: '#006064', height: 0.92, citizens: 3, fire: 2, integrity: 3 },
    ],
  },
  {
    name: 'MISSION 6 · EMBER HEIGHTS BOSS',
    short: 'BOSS FINALE',
    turns: 10,
    fireCards: 4,
    buildings: [
      { name: 'OBSERVATORY', sign: 'OBSERVE', color: '#b39ddb', roof: '#311b92', height: 1.08, citizens: 3, fire: 3, integrity: 4 },
      { name: 'INFERNO BOSS HOTEL', sign: '👑 BOSS', color: '#ffe082', roof: '#bf360c', height: 1.16, citizens: 5, fire: 3, integrity: 4 },
      { name: 'FIRE STATION', sign: 'FIRE STN', color: '#ffab91', roof: '#c62828', height: 0.9, citizens: 3, fire: 2, integrity: 4 },
    ],
  },
];

export const CITIZEN_COLORS = ['#ef5350', '#42a5f5', '#66bb6a', '#ab47bc', '#ffa726', '#26c6da', '#ec407a', '#9ccc65'];
export const SKIN_TONES = ['#ffd9b3', '#f1c27d', '#c68642', '#8d5524', '#ffdbac'];
