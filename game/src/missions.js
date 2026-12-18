// missions.js — the 3 rescue missions, each a row of 3 toy buildings.

export const MISSIONS = [
  {
    name: 'MISSION 1 · MAPLE STREET',
    short: 'MAPLE ST',
    turns: 7,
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
    turns: 7,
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
    turns: 8,
    fireCards: 3,
    buildings: [
      { name: 'THEATRE', sign: 'THEATRE', color: '#ba68c8', roof: '#6a1b9a', height: 0.9, citizens: 3, fire: 3, integrity: 3 },
      { name: 'HOSPITAL', sign: 'HOSPITAL', color: '#e0f2f1', roof: '#00838f', height: 1.12, citizens: 4, fire: 2, integrity: 3 },
      { name: 'STATION', sign: 'STATION', color: '#ffb74d', roof: '#bf360c', height: 0.8, citizens: 3, fire: 2, integrity: 3 },
    ],
  },
];

export const CITIZEN_COLORS = ['#ef5350', '#42a5f5', '#66bb6a', '#ab47bc', '#ffa726', '#26c6da', '#ec407a', '#9ccc65'];
export const SKIN_TONES = ['#ffd9b3', '#f1c27d', '#c68642', '#8d5524', '#ffdbac'];
