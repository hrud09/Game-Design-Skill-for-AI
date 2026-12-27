// Run: node tests/simulate.js [skill ...]   Add "wishes" to simulate a player who only follows wishes.
//    Weddings are spread evenly over the workday, and marriages age a day per minute.
//    Balance check with simulated players (skill 0 to 1).
// Each match, the player reads only 6 CVs per side. "skill" = chance of judging them correctly instead of at random.
const { evaluate, createGame } = require('../js/logic.js');
const { TUNING, ROWS, ALWAYS } = require('../js/data.js');
const N = 500, READ = 6, onlyWishes = process.argv.includes('wishes'), skills = process.argv.slice(2).filter(x => x !== 'wishes').map(Number);
const some = (arr, n) => Array.from({ length: Math.min(n, arr.length) }, () => arr[Math.floor(Math.random() * arr.length)]);
function run(perDay, skill) {
  const g = createGame(), s = g.state, gap = TUNING.daySeconds / (perDay + 1);
  while (!s.over) {
    for (let i = 0; i < perDay; i++) {
      g.advance(gap);
      const B = some(s.brides, READ), M = some(s.grooms, READ); let best = [B[0], M[0]];
      if (Math.random() < skill) {
        let top = -99;
        for (const b of B) for (const m of M) { const r = evaluate(b, m, g.phase()), v = onlyWishes ? r.wishes.filter(w => w.met).length - r.wishes.filter(w => !w.met).length : r.total - (r.failsAt ? 20 : 0); if (v > top) { top = v; best = [b, m]; } }
        if (top < -9) continue; // would rather wait than make a doomed match
      }
      // Signs a reason: a skilled player knows one that works, others guess a line.
      const works = g.phase().details.filter(k => evaluate(best[0], best[1], g.phase()).parts[k] > 0), lines = ROWS.filter(k => ALWAYS.includes(k) || g.phase().details.includes(k));
      g.marry(best[0].id, best[1].id, Math.random() < skill && !onlyWishes && works.length ? works[0] : some(lines, 1)[0]);
    }
    g.endDay(gap); if (!s.over) g.nextDay();
  }
  return s;
}
if (require.main !== module) module.exports = { run };
else for (const skill of skills.length ? skills : [0, 0.5, 0.8, 1]) for (const perDay of [1, 2, 3, 4]) {
  let win = 0, rep = 0, money = 0, day = 0;
  for (let i = 0; i < N; i++) { const s = run(perDay, skill); win += s.over === 'finished'; rep += s.reputation; money += s.money; day += s.day; }
  console.log(`skill ${skill} | ${perDay}/day | survive ${(100 * win / N).toFixed(0).padStart(3)}% | reputation ${(rep / N).toFixed(0)} | money ${(money / N).toFixed(0)} | last day ${(day / N).toFixed(1)}`);
}
