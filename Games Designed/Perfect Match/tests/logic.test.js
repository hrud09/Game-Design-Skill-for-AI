// Run: node tests/logic.test.js [phase 0-4]   Without a phase, checks all of them.
const assert = require('assert');
const { evaluate, createGame } = require('../js/logic.js');
const { PHASES, TUNING, TEXT, ROWS, ALWAYS, NEWS } = require('../js/data.js');
const vals = { temperament: ['fiery', 'calm', 'playful'], profession: ['demanding', 'flexible'], age: [22, 30, 38], family: ['close', 'independent'], money: ['saver', 'spender', 'giver'], rhythm: ['early', 'late'], freetime: ['quiet', 'social', 'travel'], children: ['yes', 'no', 'unsure'] };
let all = [{}];
for (const [k, vs] of Object.entries(vals)) all = all.flatMap(c => vs.map(v => ({ ...c, [k]: v })));
const any = () => all[Math.floor(Math.random() * all.length)];
const only = process.argv[2];
for (const ph of only === undefined ? PHASES : [PHASES[only]]) {
  const count = { perfect: 0, good: 0, bad: 0, worst: 0 }, N = 150000;
  for (let i = 0; i < N; i++) {
    const a = any(), b = any(), r = evaluate(a, b, ph), back = evaluate(b, a, ph); count[r.tier]++;
    assert.strictEqual(r.total, back.total); // order never matters
    if (r.tier === 'worst') assert(r.failsAt >= 1 && r.failsAt <= 3);
    if (r.tier === 'bad') assert(r.failsAt >= 1 && r.failsAt <= 5);
    if (r.parts.children === -2) assert(r.failsAt);
  }
  console.log(`from day ${ph.from}:`, Object.entries(count).map(([k, v]) => `${k} ${(100 * v / N).toFixed(1)}%`).join(', '));
  // Nobody is universally good or hopeless (before wishes).
  for (const a of all) { assert(all.some(b => evaluate(a, b, ph).failsAt)); assert(all.some(b => evaluate(a, b, ph).tier === 'perfect')); }
}
for (const ph of PHASES) assert.strictEqual(new Set([...ph.details, ...ALWAYS]).size, ph.details.length + ALWAYS.length);
assert(PHASES.at(-1).details.concat(ALWAYS).every(k => ROWS.includes(k)));
const g = createGame(), s = g.state; assert.strictEqual(s.brides.length + s.grooms.length, 30);
assert(s.brides.every(c => ROWS.every(k => c.text[k])));
const m = g.marry(s.brides[0].id, s.grooms[0].id);
assert(m && s.money === TUNING.startMoney + m.fee); assert.strictEqual(g.marry(m.bride.id, m.groom.id), null);
while (g.weddingsLeft()) assert(g.marry(s.brides[0].id, s.grooms[0].id));
assert.strictEqual(g.marry(s.brides[0].id, s.grooms[0].id), null); // daily limit
// The marriage clock: one minute is one day of marriage, whatever the workday says.
assert.strictEqual(g.advance(59).length, 0); assert.strictEqual(m.lasted, 0);
assert.strictEqual(g.advance(1).length, 4); assert.strictEqual(m.lasted, 1); assert.strictEqual(s.day, 1);
const news = g.endDay().news; // nothing unspent, so only the first stage has surfaced assert.strictEqual(news.length, 4);
for (const n of news) {
  // Day-one news is always about temperament, and a failure always gives a real clue.
  assert(NEWS.temperament[Math.sign(n.m.parts.temperament)].includes(n.line));
  if (n.failed) assert(n.m.parts.temperament < 0);
}
// Ending the day early still lets the unspent minutes pass for the couples.
{ const h = createGame(), x = h.marry(h.state.brides[0].id, h.state.grooms[0].id);
  const r = h.endDay(TUNING.daySeconds); assert.strictEqual(r.news.length, 1); assert.strictEqual(x.lasted, x.failsAt && x.failsAt < 4 ? x.failsAt : 4);
  assert.strictEqual(r.news[0].rep, x.repEffect); h.nextDay(); h.advance(600);
  assert(x.lasted <= 5 && x.status !== 'strong'); assert.strictEqual(h.endDay().news.length, x.failsAt && x.failsAt < 5 ? 0 : 1); }
// Signed reasons: judged when that detail surfaces, or when the marriage ends.
{ const person = (side, o) => ({ id: side, side, name: side, wishes: [], look: [0, 0, 0, 0], text: {}, age: 30, profession: 'flexible', temperament: 'calm', ...o });
  const wed = (reason, a, b, past) => { const h = createGame(); h.state.brides = [person('bride', { ...a, past })]; h.state.grooms = [person('groom', b)]; return [h, h.marry('bride', 'groom', reason)]; };
  const fire = { temperament: 'fiery' }, clash = [{ ...fire, profession: 'demanding', age: 22 }, { ...fire, profession: 'demanding', age: 38 }];
  let [h, x] = wed('temperament', fire, {}); h.advance(60); assert.strictEqual(x.verdict, 'right'); assert.strictEqual(x.repEffect, TUNING.gain[x.tier] + TUNING.reasonBonus);
  [h, x] = wed('food', fire, {}); h.advance(299); assert.strictEqual(x.verdict, null); h.advance(1); assert.strictEqual(x.verdict, 'nothing');
  for (const [why, v] of [['temperament', 'broke'], ['age', 'early'], ['food', 'nothing']]) { [h, x] = wed(why, ...clash); h.advance(300); assert.strictEqual(x.status, 'failed'); assert.strictEqual(x.lasted, 1); assert.strictEqual(x.verdict, v); }
  // Separated people come back once, with their story, and failing them again costs more.
  assert.strictEqual(x.repEffect, -20); h.endDay(); h.nextDay();
  const back = h.state.brides.find(c => c.past); assert.strictEqual(h.state.returned, 2); assert.strictEqual(back.past.ex, 'groom'); assert(!x.bride.past); assert(h.state.grooms[0].past);
  h.state.reputation = 80; const y = h.marry(back.id, h.state.grooms[0].id, 'age'); h.advance(300); assert.strictEqual(y.repEffect, -30);
  h.endDay(); h.nextDay(); assert.strictEqual(h.state.returned, 0); assert(![...h.state.brides, ...h.state.grooms].some(c => c.past)); }
// Wishes: they count, but they aren't everything.
const day1 = PHASES[0], base = { age: 30, profession: 'flexible', temperament: 'calm' };
const wish = (key, value) => ({ key, value, text: 'x' });
const A = w => ({ ...base, side: 'bride', wishes: w }), B = { ...base, side: 'groom', profession: 'demanding', age: 36 };
assert.strictEqual(evaluate(A([]), B, day1).total, 1);
assert.strictEqual(evaluate(A([wish('profession', 'demanding')]), B, day1).total, 2);
assert.strictEqual(evaluate(A([wish('profession', 'flexible')]), B, day1).total, 0);
assert.strictEqual(evaluate(A([wish('profession', 'flexible')]), B, day1).tier, 'good'); // a broken wish alone never ends a marriage
for (const [v, met] of [['near', false], ['older', true], ['younger', false]]) assert.strictEqual(evaluate(A([wish('age', v)]), B, day1).wishes[0].met, met);
assert.strictEqual(evaluate(A([wish('age', 'older'), wish('profession', 'demanding')]), B, day1).wishes.length, 1); // day 1 shows one
let conflicts = 0, pairs = 0; const share = {};
for (const ph of PHASES) { const t = { perfect: 0, good: 0, bad: 0, worst: 0 }; let n = 0, perfectDays = 0;
  for (let i = 0; i < 40; i++) {
    const h = createGame(); h.state.brides = []; h.state.grooms = []; h.state.day = ph.from - 1; h.nextDay();
    let any = false;
    for (const b of h.state.brides) for (const m of h.state.grooms) {
      const r = evaluate(b, m, ph); t[r.tier]++; n++; any = any || r.tier === 'perfect';
      assert(r.wishes.length >= 2 && r.wishes.length <= 2 * ph.wishes);
      assert([b, m].every(c => c.wishes.slice(0, ph.wishes).every(w => ph.details.includes(w.key))));
      if (r.parts.children === -2) assert(r.failsAt);
      if (r.wishes.every(w => w.met)) { pairs++; if (r.failsAt) conflicts++; }
    }
    perfectDays += any;
  }
  console.log(`with wishes, from day ${ph.from}:`, Object.entries(t).map(([k, v]) => `${k} ${(100 * v / n).toFixed(1)}%`).join(', '), `| piles holding a perfect pair ${perfectDays}/40`);
}
console.log(`pairs with every wish met that still fail: ${(100 * conflicts / pairs).toFixed(0)}%`); assert(conflicts > 0);
console.log('All logic tests passed.');
