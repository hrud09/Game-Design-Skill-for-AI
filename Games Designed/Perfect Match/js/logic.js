/* Perfect Match - rules only. No DOM, so it can be tested in Node. */
(function (root) {
  const D = typeof module !== 'undefined' ? require('./data.js') : root.PM_DATA;
  const T = D.TUNING;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const pair = (a, b) => [a, b].sort().join('+');

  const RULES = {
    temperament: (a, b) => ({ 'calm+fiery': 1, 'playful+playful': 1, 'calm+calm': 0, 'fiery+playful': 0, 'fiery+fiery': -1, 'calm+playful': -1 })[pair(a.temperament, b.temperament)],
    profession: (a, b) => a.profession !== b.profession ? 1 : a.profession === 'flexible' ? 0 : -1,
    family: (a, b) => a.family === b.family ? 1 : -1,
    age: (a, b) => { const g = Math.abs(a.age - b.age); return g <= 4 ? 1 : g <= 8 ? 0 : -1; },
    money: (a, b) => ({ 'saver+saver': 1, 'giver+spender': 1, 'spender+spender': 0, 'giver+giver': 0, 'saver+spender': -1, 'giver+saver': -1 })[pair(a.money, b.money)],
    rhythm: (a, b) => a.rhythm === b.rhythm ? 1 : -1,
    freetime: (a, b) => ({ 'quiet+social': 1, 'travel+travel': 1, 'quiet+quiet': 0, 'social+travel': 0, 'social+social': -1, 'quiet+travel': -1 })[pair(a.freetime, b.freetime)],
    children: (a, b) => a.children === 'unsure' || b.children === 'unsure' ? 0 : a.children === b.children ? 1 : -2
  };

  const wishMet = (w, self, other) => w.key !== 'age' ? other[w.key] === w.value
    : w.value === 'near' ? Math.abs(other.age - self.age) <= 5 : w.value === 'older' ? other.age - self.age >= 5 : self.age - other.age >= 5;
  const wishesOf = (self, other, phase) => (self.wishes || []).slice(0, phase.wishes).map(w => ({ side: self.side, name: self.name, text: w.text, met: wishMet(w, self, other) }));

  // Wishes count but aren't everything. Met wishes can make up for broken ones or lift a sound match to perfect,
  // but they never rescue a pair whose patterns don't fit. Broken wishes can tip a strained pair into failure,
  // but never end a marriage that has no other strain.
  function evaluate(a, b, phase = D.PHASES[3]) {
    const parts = {};
    phase.details.forEach(k => { parts[k] = RULES[k](a, b); });
    if (phase.twist && parts.profession === -1 && pair(a.temperament, b.temperament) === 'calm+fiery') parts.profession = 0;
    const wishes = [...wishesOf(a, b, phase), ...wishesOf(b, a, phase)];
    const fit = phase.details.reduce((s, k) => s + parts[k], 0), wished = wishes.reduce((s, w) => s + (w.met ? 1 : -1), 0);
    const total = fit + wished, sound = fit + Math.min(0, wished);
    const strains = phase.details.filter(k => parts[k] < 0).map(k => D.STAGE[k]);
    let tier;
    if (!strains.length) tier = total >= phase.perfect ? 'perfect' : 'good';
    else if (sound <= phase.worst) tier = 'worst';
    else if (sound < phase.good || parts.children === -2) tier = 'bad';
    else tier = 'good';
    const failsAt = tier === 'worst' ? Math.min(...strains) : tier === 'bad' ? Math.max(...strains) : null;
    return { parts, wishes, total, tier, failsAt };
  }

  const phaseFor = day => D.PHASES.filter(p => p.from <= day).pop();

  function createGame(rng = Math.random) {
    const pick = arr => arr[Math.floor(rng() * arr.length)];
    const g = { day: 1, money: T.startMoney, reputation: T.startReputation, brides: [], grooms: [], marriages: [], feesToday: 0, matchesToday: 0, withdrawn: 0, news: [], returned: 0, over: null };
    let nextId = 1;
    const fee = () => Math.round(T.feeBase + g.reputation * T.feePerReputation);

    function candidate(side) {
      const hard = g.reputation >= T.hardReputation;
      const c = {
        id: nextId++, side,
        temperament: pick(hard ? ['fiery', 'fiery', 'calm', 'playful'] : ['fiery', 'calm', 'playful']),
        profession: pick(hard ? ['demanding', 'demanding', 'flexible'] : ['demanding', 'flexible']),
        family: pick(['close', 'independent']),
        money: pick(['saver', 'spender', 'giver']),
        rhythm: pick(['early', 'late']),
        freetime: pick(['quiet', 'social', 'travel']),
        age: 22 + Math.floor(rng() * 17),
        children: pick(hard ? ['yes', 'no'] : ['yes', 'no', 'unsure']),
        look: [0, 1, 2, 3].map(() => Math.floor(rng() * 1000))
      };
      const used = new Set([...g.brides, ...g.grooms, ...g.marriages.flatMap(m => [m.bride, m.groom])].map(x => x.name));
      for (let i = 0; i < 80; i++) { c.name = pick(side === 'bride' ? D.BRIDES : D.GROOMS) + ' ' + pick(D.SURNAMES); if (!used.has(c.name)) break; }
      c.text = { age: c.age + ' years old' };
      Object.keys(D.TEXT).forEach(k => { c.text[k] = pick(c[k] ? D.TEXT[k][c[k]] : D.TEXT[k]); });
      // The second wish is only shown once CVs hold two, so it may use details that appear by then.
      const now = D.PHASES.indexOf(phaseFor(g.day)), first = makeWish(c, D.PHASES[now].details, null);
      c.wishes = [first];
      if (rng() < 0.7) c.wishes.push(makeWish(c, D.PHASES[Math.max(1, now)].details, first.key));
      return c;
    }
    // People may ask for a partner who would not suit them. Home and children wishes always match their own.
    function makeWish(c, details, taken) {
      const key = pick(details.filter(k => k !== taken && !(k === 'children' && c.children === 'unsure')));
      const value = key === 'family' || key === 'children' ? c[key]
        : pick(Object.keys(D.WISHES[key]).filter(v => !(v === 'older' && c.age > 31) && !(v === 'younger' && c.age < 29)));
      return { key, value, text: pick(D.WISHES[key][value]) };
    }
    // Families only leave CVs with a Ghotok they trust. When reputation falls, some take theirs back.
    function refill() {
      const trust = T.trustFloor + (1 - T.trustFloor) * Math.min(1, g.reputation / T.trustFull);
      const half = Math.round(phaseFor(g.day).pile / 2 * trust);
      g.withdrawn = 0;
      for (const [side, list] of [['bride', g.brides], ['groom', g.grooms]]) {
        // People you separated have nowhere else to go, so only other families withdraw.
        for (let fresh; list.length > half && (fresh = list.filter(c => !c.past)).length;) { list.splice(list.indexOf(pick(fresh)), 1); g.withdrawn++; }
        while (list.length < half) list.push(candidate(side));
      }
    }
    // Separated people come back the next morning, carrying what happened to them.
    function comeBack() {
      g.returned = 0;
      for (const m of g.marriages) {
        if (m.status !== 'failed' || m.returned) continue;
        m.returned = true;
        for (const [c, ex, list] of [[m.bride, m.groom, g.brides], [m.groom, m.bride, g.grooms]]) {
          if (timesReturned(c) >= T.maxReturns) continue;
          list.unshift({ ...c, id: nextId++, past: { ex: ex.name, lasted: m.lasted, hint: m.hint, times: timesReturned(c) + 1 } });
          g.returned++;
        }
      }
    }
    const timesReturned = c => c.past ? c.past.times : 0;
    // What became of the signed reason, on the day it is tested or the day the marriage ends.
    function judgeReason(m, failed, ended) {
      if (!m.reason) return null;
      const stage = m.details.includes(m.reason) ? D.STAGE[m.reason] : null, part = Math.sign(m.parts[m.reason]);
      if (!stage) return ended ? 'nothing' : null;
      if (failed) return stage > m.lasted ? 'early' : part > 0 ? 'notEnough' : part < 0 ? 'broke' : 'neutral';
      return stage !== m.lasted ? null : part > 0 ? 'right' : part < 0 ? 'strain' : 'neutral';
    }
    function marry(brideId, groomId, reason = null) {
      if (g.over || g.matchesToday >= T.weddingsPerDay) return null;
      const bride = g.brides.find(c => c.id === brideId), groom = g.grooms.find(c => c.id === groomId);
      if (!bride || !groom) return null;
      const ph = phaseFor(g.day), paid = fee();
      const m = { bride, groom, day: g.day, reason, verdict: null, details: ph.details, fee: paid, age: 0, lasted: 0, status: 'strong', repEffect: 0, ...evaluate(bride, groom, ph) };
      g.brides = g.brides.filter(c => c !== bride); g.grooms = g.grooms.filter(c => c !== groom);
      g.marriages.push(m); g.money += paid; g.feesToday += paid; g.matchesToday++;
      return m;
    }
    function changeReputation(m, amount) {
      const before = g.reputation;
      g.reputation = clamp(before + amount, 0, 100);
      m.repEffect += g.reputation - before;
      return g.reputation - before;
    }
    // Moves one marriage forward a day and describes what surfaced.
    function step(m) {
      m.lasted++;
      const now = m.details.filter(k => D.STAGE[k] === m.lasted), strained = now.filter(k => m.parts[k] < 0);
      const say = k => pick(D.NEWS[k][Math.sign(m.parts[k])]);
      const heard = strained.length ? strained : now.length ? [pick(now)] : [];
      const line = heard.length ? heard.map(say).join(' ') : pick(D.NEWS.quiet);
      // On the first day, the couple finds out whether they got what they asked for.
      const broken = m.lasted === 1 ? m.wishes.filter(w => !w.met) : [];
      const wishLine = m.lasted > 1 || !m.wishes.length ? '' : broken.length ? broken.map(w => `${w.name} had asked for “${w.text.replace(/^(Someone|An?|No|At)\b/, x => x.toLowerCase())}”.`).join(' ') : 'Both got what they asked for.';
      if (m.failsAt === m.lasted) {
        m.status = 'failed'; m.hint = line; m.verdict = judgeReason(m, true, true);
        const again = m.bride.past || m.groom.past ? T.repeatFailure : 1;
        return { m, failed: true, line, wishLine, verdict: m.verdict, rep: changeReputation(m, -Math.round(T.penalty[m.lasted] * again)) };
      }
      if (m.lasted >= T.timelineDays) m.status = 'settled';
      const verdict = judgeReason(m, false, m.status === 'settled');
      if (verdict) m.verdict = verdict;
      const rep = changeReputation(m, (T.gain[m.tier] || 0) + (verdict === 'right' ? T.reasonBonus : 0));
      return { m, failed: false, line, wishLine, verdict, rep };
    }
    // Marriages age on their own clock, not by workdays. Returns whatever surfaced in this time.
    function advance(seconds) {
      const events = [];
      if (g.over) return events;
      for (let left = seconds; left > 0; left -= 1) for (const m of g.marriages) {
        if (m.status !== 'strong') continue;
        m.age += Math.min(1, left);
        if (m.age >= (m.lasted + 1) * T.marriageDaySeconds) events.push(step(m));
      }
      g.news.push(...events);
      return events;
    }
    // One entry per couple, covering everything heard since the last evening.
    function gatherNews() {
      const byCouple = new Map();
      for (const n of g.news) {
        const e = byCouple.get(n.m);
        if (!e) { byCouple.set(n.m, { ...n }); continue; }
        if (!e.line.includes(n.line)) e.line += ' ' + n.line;
        if (n.verdict) e.verdict = n.verdict;
        e.rep += n.rep; e.failed = n.failed;
      }
      g.news = [];
      return [...byCouple.values()];
    }
    function billList() {
      const extra = D.PHASES.indexOf(phaseFor(g.day)) * T.billsRisePerPhase;
      return T.bills.map(([name, cost]) => [name, name === 'Medicine' ? cost + extra : cost]);
    }
    // unspent = seconds left on the desk clock. They still pass for the couples, so ending early never dodges a failure.
    function endDay(unspent = 0) {
      if (g.over) return null;
      advance(unspent);
      const news = gatherNews();
      const billRows = billList(), bills = billRows.reduce((s, b) => s + b[1], 0);
      g.money -= bills;
      const report = { day: g.day, fees: g.feesToday, matches: g.matchesToday, bills, billRows, news, money: g.money, reputation: g.reputation };
      if (g.money < 0) g.over = 'broke'; else if (g.day >= T.days) g.over = 'finished';
      if (g.over) g.marriages.forEach(m => { while (m.status === 'strong') step(m); });
      return report;
    }
    function nextDay() { if (g.over) return; g.day++; g.feesToday = 0; g.matchesToday = 0; comeBack(); refill(); }
    refill();
    return { state: g, fee, marry, weddingsLeft: () => T.weddingsPerDay - g.matchesToday, advance, endDay, nextDay, billList, phase: () => phaseFor(g.day) };
  }
  const api = { evaluate, createGame, phaseFor };
  if (typeof module !== 'undefined') module.exports = api; else root.PM_LOGIC = api;
})(this);
