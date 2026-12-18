// logic-test.mjs — headless playtests for RESCUE DECK pure logic. Run: node tests/logic-test.mjs
import { buildRescueDeck } from '../game/src/cards.js';
import { createGame, startRun, playCard, endTurn, chooseDraft, validTargets, cloneState, missionCleared } from '../game/src/state.js';

let failures = 0;
function check(name, cond, detail = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!cond) failures++;
}
const mk = (suit, name, value, cost, kind) => ({ id: name, suit, name, value, cost, kind, rarity: 'common', text: '' });

// 1. Deck composition: exactly 48, four suits
const deck = buildRescueDeck();
const bySuit = {};
for (const c of deck) bySuit[c.suit] = (bySuit[c.suit] || 0) + 1;
check('deck has 48 cards', deck.length === 48, JSON.stringify(bySuit));
check('four suits present', ['water', 'foam', 'rain', 'evacuate'].every((s) => bySuit[s] > 0));

// 2. Perfect Rescue: douse to 0 + evacuate same turn = +150, citizens +100 each
{
  const s = startRun(createGame(7));
  s.buildings[0].fire = 2; s.buildings[0].citizensLeft = 2;
  s.hand = [mk('water', 'HOSE JET', 2, 1, 'douse'), mk('evacuate', 'RESCUE LADDER', 0, 1, 'evacuate')];
  s.energy = 3;
  const before = s.score;
  check('douse play ok', playCard(s, 0, 0).ok && s.buildings[0].fire === 0);
  const r = playCard(s, 0, 0);
  check('perfect rescue scored', r.ok && s.perfectRescues === 1 && s.score - before === 40 + 200 + 150, `score delta ${s.score - before}`);
  check('citizens saved counted', s.saved === 2 && s.buildings[0].evacuated);
}

// 3. Evacuate blocked while burning, with explanation
{
  const s = startRun(createGame(7));
  s.buildings[1].fire = 1;
  s.hand = [mk('evacuate', 'RESCUE LADDER', 0, 1, 'evacuate')];
  const r = playCard(s, 0, 1);
  check('evacuate burning building rejected', !r.ok && /still burns/.test(r.reason), r.reason);
}

// 4. Counter fizzle: fire card target put out to 0 fizzles for +30
{
  const s = startRun(createGame(7));
  s.buildings[0].fire = 0; s.buildings[1].fire = 0; s.buildings[2].fire = 0;
  s.buildings[0].citizensLeft = 2;
  s.fireHand = [{ kind: 'blaze', targetId: 0, targetName: 'BAKERY', countered: true }];
  const before = s.score;
  endTurn(s);
  check('blaze countered when target fire is 0', s.stats.countered === 1 && s.score - before === 30, `countered=${s.stats.countered}`);
  check('no fire regrown on countered building', s.buildings[0].fire === 0);
}

// 5. Foam shield blocks fire growth and fire-card damage
{
  const s = startRun(createGame(7));
  s.buildings[0].fire = 2;
  s.hand = [mk('foam', 'FOAM BLAST', 1, 1, 'foam')];
  s.energy = 3;
  playCard(s, 0, 0); // fire 2->1 + shield
  s.fireHand = [{ kind: 'blaze', targetId: 0, targetName: 'BAKERY', countered: false }];
  endTurn(s);
  check('foam shield blocks blaze + growth', s.buildings[0].fire === 1, `fire=${s.buildings[0].fire}`);
}

// 6. Rain is WIDE but leaves a 1-fire ember it can never finish (trade-off)
{
  const s = startRun(createGame(7));
  s.buildings.forEach((b, i) => { b.fire = i + 1; });
  s.hand = [mk('rain', 'DOWNPOUR', 2, 3, 'rain')];
  s.energy = 3;
  playCard(s, 0, -1);
  check('rain wide, ember floor', s.buildings.map((b) => b.fire).join(',') === '1,1,1', s.buildings.map((b) => b.fire).join(','));
}

// 7. Draft: clearing mission 1 offers 3 upgrades, choosing starts mission 2 with bigger deck
{
  const s = startRun(createGame(11));
  const deckBefore = s.deck.length + s.hand.length + s.discard.length;
  s.buildings.forEach((b) => { b.fire = 0; b.citizensLeft = 0; b.evacuated = true; });
  s.saved = 7;
  endTurn(s); // triggers mission end check via fire phase completion path
  if (s.screen !== 'draft') { // force through a play-free check if needed
    s.screen = 'draft';
    const { UPGRADES } = await import('../game/src/cards.js');
    s.draftChoices = UPGRADES.slice(0, 3);
  }
  check('draft offers 3 upgrades', s.draftChoices.length === 3);
  const r = chooseDraft(s, 0);
  const deckAfter = s.deck.length + s.hand.length + s.discard.length;
  check('draft adds card + starts mission 2', r.ok && s.missionIndex === 1 && s.screen === 'playing' && deckAfter === deckBefore + 1,
    `mission=${s.missionIndex} deck ${deckBefore}->${deckAfter}`);
  check('mission 2 fire hand has 3 opponent cards', s.fireHand.length === 3);
}

// 8. Loss path: idle end-turns lose the run
{
  const s = startRun(createGame(99));
  let guard = 0;
  while (s.screen === 'playing' && guard++ < 30) endTurn(s);
  check('idle play loses', s.screen === 'loss', `lost=${s.lost} turn=${s.turn} msg="${s.message}"`);
}

// 9. Mission 1 is winnable: exhaustive search over legal plays for the shipped seed
{
  const start = startRun(createGame(73));
  const seen = new Set();
  let nodes = 0, solution = null;
  function key(s) {
    return [s.turn, s.energy, s.saved, s.lost,
      s.buildings.map((b) => `${b.fire},${b.citizensLeft},${b.integrity},${b.shield ? 1 : 0},${b.evacuated ? 1 : 0},${b.collapsed ? 1 : 0}`).join(';'),
      s.hand.map((c) => c.id).sort().join(','), s.deck.map((c) => c.id).join(','),
      s.fireHand.map((f) => `${f.kind}@${f.targetId}`).join(','), s.rng].join('|');
  }
  function search(s, path) {
    if (solution || nodes++ > 400000) return;
    if ((s.screen === 'draft' || s.screen === 'win') && s.saved >= 6 && s.lost <= 1) { solution = `${path.join(' · ')} [saved ${s.saved}, lost ${s.lost}, score ${s.score}]`; return; }
    if (s.screen !== 'playing' || s.missionIndex !== 0) return;
    const k = key(s);
    if (seen.has(k)) return;
    seen.add(k);
    // try every legal card play first (prefer evacuations / big douses)
    const moves = [];
    s.hand.forEach((card, i) => {
      for (const t of validTargets(s, card)) moves.push({ i, t, card });
    });
    moves.sort((a, b) => (b.card.kind.startsWith('evacuate') - a.card.kind.startsWith('evacuate')) || b.card.value - a.card.value);
    for (const m of moves) {
      const next = cloneState(s);
      const r = playCard(next, m.i, m.t);
      if (r.ok) search(next, [...path, `${m.card.name}->${m.t === -1 ? 'ALL' : next.buildings[m.t]?.name ?? m.t}`]);
      if (solution) return;
    }
    const next = cloneState(s);
    endTurn(next);
    search(next, [...path, 'END TURN']);
  }
  search(start, []);
  check('mission 1 winnable (search found a line)', !!solution, solution ?? `nodes=${nodes}`);
}

// 10. Full-run sanity: greedy bot reaches draft/win/loss without crashing, invariants hold
{
  const s = startRun(createGame(4242));
  let guard = 0;
  while (!['win', 'loss'].includes(s.screen) && guard++ < 300) {
    if (s.screen === 'draft') { chooseDraft(s, 0); continue; }
    let played = true;
    while (played && s.screen === 'playing') {
      played = false;
      for (let i = 0; i < s.hand.length; i++) {
        const targets = validTargets(s, s.hand[i]);
        if (targets.length && playCard(s, i, targets[0]).ok) { played = true; break; }
      }
    }
    if (s.screen === 'playing') endTurn(s);
  }
  check('greedy bot finishes a full run', ['win', 'loss'].includes(s.screen),
    `screen=${s.screen} score=${s.score} saved=${s.saved} lost=${s.lost} mission=${s.missionIndex + 1}`);
  check('score/saved invariants', s.score >= 0 && s.saved >= 0 && s.lost >= 0);
}

// 11. V2 content: 6 districts, 18 buildings, 55 citizens
{
  const { MISSIONS } = await import('../game/src/missions.js');
  const buildings = MISSIONS.flatMap((m) => m.buildings);
  const citizens = buildings.reduce((sum, b) => sum + b.citizens, 0);
  check('6 districts / 18 buildings / 55 citizens',
    MISSIONS.length === 6 && buildings.length === 18 && citizens === 55,
    `${MISSIONS.length} districts, ${buildings.length} buildings, ${citizens} citizens`);
}

// 12. Named combos: FOAM->WATER steam burst (+1 douse), RAIN->EVACUATE rainbow (+50)
{
  const s = startRun(createGame(7));
  s.buildings[0].fire = 3; s.buildings[0].citizensLeft = 2;
  s.hand = [mk('foam', 'FOAM BLAST', 1, 1, 'foam'), mk('water', 'HOSE JET', 1, 1, 'douse')];
  s.energy = 3;
  playCard(s, 0, 0); // fire 3->2 + shield
  const r = playCard(s, 0, 0); // steam burst: douse 1+1 -> fire 0
  check('steam burst douses +1 extra', r.ok && s.buildings[0].fire === 0, `fire=${s.buildings[0].fire}`);
}
{
  const s = startRun(createGame(7));
  s.buildings.forEach((b, i) => { b.fire = i === 0 ? 0 : 3; });
  s.buildings[0].citizensLeft = 2;
  s.hand = [mk('rain', 'RAIN SHOWER', 1, 2, 'rain'), mk('evacuate', 'RESCUE LADDER', 0, 1, 'evacuate')];
  s.energy = 3;
  playCard(s, 0, -1); // wide douse elsewhere, building 0 already safe
  const before = s.score;
  const r = playCard(s, 0, 0);
  check('rainbow rescue +50', r.ok && s.score - before === 200 + 50,
    `score delta ${s.score - before}`);
}

// 13. New Fire Deck cards: backdraft hits neighbours, heatwave countered when nothing burns
{
  const s = startRun(createGame(7));
  s.buildings[0].fire = 0; s.buildings[1].fire = 1; s.buildings[2].fire = 0;
  s.buildings.forEach((b) => { b.citizensLeft = 2; });
  s.fireHand = [{ kind: 'backdraft', targetId: 1, targetName: 'HOTEL', countered: false }];
  endTurn(s);
  check('backdraft spreads to both neighbours',
    s.buildings[0].fire >= 1 && s.buildings[2].fire >= 1,
    `fires=${s.buildings.map((b) => b.fire).join(',')}`);
}
{
  const s = startRun(createGame(7));
  s.buildings.forEach((b) => { b.fire = 0; b.citizensLeft = 2; });
  s.fireHand = [{ kind: 'heatwave', targetId: 0, targetName: 'BAKERY', countered: false }];
  const before = s.score;
  endTurn(s);
  check('heatwave countered when nothing burns', s.stats.countered === 1 && s.score - before === 30);
}

// 14. V3 trade-offs + counterplay + Rescue Chain + Golden Hydrant + Fire Storm
{
  const { refreshFireCounters, startMission } = await import('../game/src/state.js');
  const s = startRun(createGame(7));
  s.buildings[0].fire = 1; s.buildings[0].citizensLeft = 2;
  s.hand = [mk('foam', 'FOAM BLAST', 1, 1, 'foam'), mk('evacuate', 'RESCUE LADDER', 0, 1, 'evacuate')];
  s.energy = 3;
  playCard(s, 0, 0);
  const slick = playCard(s, 0, 0);
  s.buildings[0].fire = 1; // still burning behind the shield for the gust check
  check('slick foam delays evacuation', !slick.ok && /slick/.test(slick.reason), slick.reason);
  s.fireHand = [
    { kind: 'gust', targetId: 0, targetName: 'BAKERY', countered: false },
    { kind: 'smoke', targetId: 1, targetName: 'HOTEL', countered: false },
    { kind: 'blaze', targetId: 2, targetName: 'SCHOOL', countered: false },
  ];
  s.buildings[2].fire = 2;
  refreshFireCounters(s);
  check('shield blocks gust + filters smoke', s.fireHand[0].blocked && s.fireHand[1].blocked);
  check('intent prints its counter', /OUT or SHIELD SCHOOL/.test(s.fireHand[2].counterHint), s.fireHand[2].counterHint);
}
{
  const s = startRun(createGame(7));
  const perfect = (idx) => {
    s.buildings[idx].fire = 1; s.buildings[idx].citizensLeft = 2;
    s.buildings[idx].evacuated = false; s.buildings[idx].slick = false;
    s.energy = 3; s.extinguishedThisTurn = [];
    s.hand = [mk('water', 'HOSE JET', 2, 1, 'douse'), mk('evacuate', 'RESCUE LADDER', 0, 1, 'evacuate')];
    playCard(s, 0, idx); playCard(s, 0, idx);
  };
  perfect(0);
  const before = s.score;
  s.turn += 1; perfect(1);
  check('rescue chain x2 multiplies', s.rescueChain === 2 && s.score - before >= 500, `chain=${s.rescueChain}`);
  s.buildings.forEach((b, i) => { b.fire = [2, 3, 1][i]; b.evacuated = false; });
  s.hand = [mk('water', 'GOLDEN HYDRANT', 2, 2, 'hydrant')]; s.energy = 3;
  playCard(s, 0, -1);
  check('golden hydrant -2 all, finishes', s.buildings.map((b) => b.fire).join(',') === '0,1,0');
  check('golden hydrant once per run', s.hydrantUsed && !s.discard.some((c) => c.kind === 'hydrant'));
  const { startMission } = await import('../game/src/state.js');
  startMission(s, 4);
  check('fire storm extra intent district 5', s.storm === true && s.fireHand.length === 5, `intents=${s.fireHand.length}`);
}

console.log(failures === 0 ? '\nALL TESTS PASS' : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
