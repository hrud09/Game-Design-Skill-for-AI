/* Perfect Match - screens, clock and input. Rules are in logic.js. */
(function () {
  const D = PM_DATA, T = D.TUNING, $ = id => document.getElementById(id);
  let game, s, timeLeft, running = false, reading = false, busy = false, chosen = {}, reason = null, kept = new Set(), last = 0;
  const TIER = { perfect: 'Perfect match', good: 'Good match', bad: 'Bad match', worst: 'Worst match' };
  const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
  const days = n => n + (n === 1 ? ' day' : ' days');

  function fit() {
    const k = Math.min(innerWidth / 1280, innerHeight / 720), st = $('stage');
    st.style.transform = `scale(${k})`;
    st.style.left = (innerWidth - 1280 * k) / 2 + 'px'; st.style.top = (innerHeight - 720 * k) / 2 + 'px';
  }

  function portrait(c) {
    const pick = (arr, i) => arr[c.look[i] % arr.length];
    const skin = pick(['#8a5a3c', '#a06c48', '#b98058', '#74492f'], 0), cloth = pick(['#8c2f45', '#28666e', '#c07b1c', '#4c5a9a', '#4f7a3d', '#7b4a8a'], 1), hair = '#1f1817';
    const bride = c.side === 'bride';
    const back = bride ? `<path d="M19 38Q17 12 39 12T59 38L63 76H15Z" fill="${pick([hair, cloth], 2)}"/>` : '';
    const top = bride ? `<path d="M23 38Q24 19 39 18Q54 19 55 38Q48 28 39 24Q30 28 23 38Z" fill="${hair}"/><circle cx="39" cy="29" r="1.9" fill="#b3202e"/>`
      : `<path d="M22 36Q20 13 39 13T56 36L53 28Q${pick([39, 30, 48], 2)} 20 25 28Z" fill="${hair}"/>` + (c.look[3] % 3 ? `<path d="M31 47Q39 42 47 47Q39 46 31 47Z" fill="${hair}"/>` : '') + (c.look[3] % 4 === 0 ? `<path d="M23 43Q26 63 39 63T55 43Q50 53 39 53T23 43Z" fill="${hair}"/>` : '');
    return `<svg viewBox="0 0 78 92" aria-hidden="true"><rect width="78" height="92" fill="#fff8"/>${back}<path d="M8 92Q10 68 39 67T70 92Z" fill="${cloth}"/><rect x="33" y="54" width="12" height="17" fill="${skin}"/><ellipse cx="39" cy="40" rx="16" ry="20" fill="${skin}"/>${top}<circle cx="33" cy="39" r="1.8" fill="${hair}"/><circle cx="45" cy="39" r="1.8" fill="${hair}"/><path d="M34 50Q39 53 44 50" stroke="#4a2018" stroke-width="1.6" fill="none"/></svg>`;
  }
  // results: after the wedding, each wish also says whether it was met.
  function cv(c, details, wishCount, fresh = [], results = null, signing = false) {
    const rows = D.ROWS.filter(k => details.includes(k) || D.ALWAYS.includes(k)).map(k => `<div class="${fresh.includes(k) ? 'new' : ''}"><dt>${signing ? `<button class="why" data-why="${k}" aria-pressed="false">${D.LABELS[k]}</button>` : D.LABELS[k]}</dt><dd>${c.text[k]}</dd></div>`).join('');
    const wishes = c.wishes.slice(0, wishCount).map((w, i) => `<p>${w.text}${results ? `<b class="${results[i].met ? 'met' : 'unmet'}">${results[i].met ? 'Met' : 'Not met'}</b>` : ''}</p>`).join('');
    const past = c.past ? `<p class="past">Separated from ${c.past.ex} after ${days(c.past.lasted)}. <b>You arranged it.</b> ${c.past.hint}</p>` : '';
    return `<article class="cv ${c.side} ${c.past ? 'back' : ''}"><header>${portrait(c)}<div class="name">${c.name}</div></header>${past}<dl>${rows}</dl>
      <div class="wishes"><h3>Looking for</h3>${wishes}</div></article>`;
  }
  const pairCVs = m => `<div class="pair">${['bride', 'groom'].map(side => { const r = m.wishes.filter(w => w.side === side); return cv(m[side], m.details, r.length, [], r); }).join('')}</div>`;
  const quote = k => `“${D.REASONS[k]} will hold them together.”`;
  const yourWords = (m, verdict = m.verdict) => m.reason ? `You wrote: ${quote(m.reason)}${verdict ? ' ' + D.VERDICT[verdict] : ''}` : '';
  const names = m => `${m.bride.name} and ${m.groom.name}`;

  function drawBar() {
    $('day').textContent = `Day ${s.day} of ${T.days}`; $('money').textContent = s.money;
    $('rep').textContent = s.reputation; $('repFill').style.width = s.reputation + '%'; $('fee').textContent = game.fee(); $('left').textContent = game.weddingsLeft();
    drawTime();
  }
  function drawTime() {
    const t = Math.max(0, Math.ceil(timeLeft));
    $('time').textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
    $('timeFill').style.width = 100 * t / T.daySeconds + '%';
    document.querySelector('.clock').classList.toggle('low', t <= 20);
  }
  const ordered = side => { const l = s[side + 's']; return [...l.filter(c => kept.has(c.id)), ...l.filter(c => !kept.has(c.id))]; };
  function drawPiles() {
    for (const side of ['bride', 'groom']) {
      const list = ordered(side);
      $(side + 'Count').textContent = list.length;
      $(side + 's').innerHTML = list.map(c => `<button class="tab ${chosen[side] === c ? 'on' : ''} ${kept.has(c.id) ? 'kept' : ''}" data-id="${c.id}" aria-pressed="${chosen[side] === c}">${portrait(c)}<span><span class="name">${c.name}</span>${c.past ? '<small class="sep">Separated. Your match.</small>' : `<small>${c.age}, ${c.text.profession.split(',')[0].toLowerCase()}</small>`}</span></button>`).join('') || '<p>No CVs left today.</p>';
    }
  }
  function drawSlot(side) {
    const ph = game.phase(), i = D.PHASES.indexOf(ph);
    const fresh = ph.from === s.day && i > 0 ? ph.details.filter(k => !D.PHASES[i - 1].details.includes(k)) : [];
    $(side + 'Slot').innerHTML = chosen[side] ? cv(chosen[side], ph.details, ph.wishes, fresh, null, true) + `<button class="keep" data-side="${side}">${kept.has(chosen[side].id) ? 'Put back in pile' : 'Keep on top'}</button>` : `<div class="empty">Choose a ${side}'s CV from the pile</div>`;
    drawReason();
  }
  // The Ghotok signs a reason by clicking any CV line, including the ones that do not matter.
  function drawReason() {
    const none = game.weddingsLeft() === 0, both = chosen.bride && chosen.groom;
    $('slots').querySelectorAll('.why').forEach(b => { const on = b.dataset.why === reason; b.setAttribute('aria-pressed', on); b.closest('dl div').classList.toggle('trusted', on); });
    $('reason').textContent = none || !both ? '' : reason ? quote(reason) : 'Click the CV line that will hold them together';
    $('reason').classList.toggle('signed', !!reason);
    $('stamp').textContent = none ? 'No weddings left' : 'Marry them';
    $('stamp').disabled = busy || none || !both || !reason;
  }
  function sign(key) {
    if (busy || !running) return;
    if (!chosen.bride || !chosen.groom) { $('memo').textContent = 'Choose both a bride and a groom before you sign your reason.'; return; }
    reason = reason === key ? null : key; PM_AUDIO.paper(); drawReason();
  }
  function drawDesk() { drawBar(); drawPiles(); drawSlot('bride'); drawSlot('groom'); }

  function choose(side, id) {
    if (busy || !running) return;
    const c = s[side + 's'].find(x => x.id === id); if (!c) return;
    chosen[side] = chosen[side] === c ? null : c; reason = null; PM_AUDIO.paper();
    drawPiles(); drawSlot(side);
    const again = $(side + 's').querySelector(`[data-id="${id}"]`); if (again) again.focus({ preventScroll: true });
  }
  function flip(side, by) {
    if (busy || !running) return;
    const list = ordered(side); if (!list.length) return;
    const i = list.indexOf(chosen[side]);
    chosen[side] = list[i < 0 ? (by > 0 ? 0 : list.length - 1) : (i + by + list.length) % list.length];
    reason = null; PM_AUDIO.paper(); drawPiles(); drawSlot('bride'); drawSlot('groom');
    $(side + 's').querySelector('.on').scrollIntoView({ block: 'nearest' });
  }
  function keep(side) {
    const id = chosen[side].id; if (!kept.delete(id)) kept.add(id);
    drawPiles(); drawSlot(side); $(side + 'Slot').querySelector('.keep').focus({ preventScroll: true });
  }
  // The clock stops while the seal is on the page: a moment to look at what was decided.
  function stamp() {
    if (busy || !running || !chosen.bride || !chosen.groom || !reason) return;
    const m = game.marry(chosen.bride.id, chosen.groom.id, reason); if (!m) return;
    busy = true; $('stamp').disabled = true; $('endBtn').disabled = true;
    PM_AUDIO.stamp(); $('seal').classList.add('show'); $('stage').classList.add('hit');
    $('memo').innerHTML = `<b>${names(m)}</b> are married. You were paid ${m.fee}. ${yourWords(m)}`;
    setTimeout(() => {
      $('seal').classList.remove('show'); $('stage').classList.remove('hit');
      busy = false; $('endBtn').disabled = false; chosen = {}; reason = null; drawDesk();
    }, 1500);
  }

  function show(html, actions) {
    const o = $('overlay'); running = false; reading = false; $('desk').inert = true; $('bar').inert = true;
    o.innerHTML = html; o.hidden = false; o.scrollTop = 0; o.focus();
    o.querySelectorAll('[data-go]').forEach(b => { b.onclick = actions[b.dataset.go]; });
  }
  function hide() { $('overlay').hidden = true; $('desk').inert = false; $('bar').inert = false; reading = false; running = true; last = performance.now(); }

  function title() {
    show(`<div class="title"><h1>Perfect Match</h1>
      <p>You are the Ghotok, the matchmaker. Search the piles, choose one bride and one groom, and marry them. Nobody can refuse you. You can hold four weddings a day.</p>
      <p>Before you stamp, sign your reason: click the one CV line you believe will hold them together. If they separate, they come back to your desk.</p>
      <p>You are paid the moment they marry. Whether the marriage lasts will be known later, and your name will be on it.</p>
      <p>Every CV is true, but nobody will tell you what makes a marriage last. Watch your couples and learn. For them time runs fast: every minute is a day of marriage.</p>
      <p>Your family's bills are due each evening.</p>
      <button class="go" data-go="start">Open the first CVs</button></div>`, { start });
  }
  function start() { kept = new Set(); game = PM_LOGIC.createGame(); s = game.state; morning(); }
  function morning() {
    chosen = {}; reason = null; timeLeft = T.daySeconds; const ph = game.phase();
    $('memo').innerHTML = (ph.from === s.day ? ph.memo : 'Every CV is true. Once you marry them, it is final.')
      + (s.returned ? ` <b>${s.returned} ${s.returned === 1 ? 'person' : 'people'} you married ${s.returned === 1 ? 'is' : 'are'} back in the pile, separated.</b>` : '')
      + (s.withdrawn ? ` <b>${s.withdrawn} families no longer trust you and took their CVs back.</b>` : '');
    hide(); drawDesk(); $('brides').scrollTop = $('grooms').scrollTop = 0; PM_AUDIO.bell();
  }
  // Someone who has now separated twice does not come back.
  const farewell = m => { const gone = [m.bride, m.groom].filter(c => c.past && c.past.times >= T.maxReturns).map(c => c.name); return gone.length ? `<p>${gone.join(' and ')} will not come back to your desk.</p>` : ''; };
  function evening() {
    if (busy || !running) return;
    const r = game.endDay(Math.max(0, timeLeft));
    const failed = r.news.filter(n => n.failed), fine = r.news.filter(n => !n.failed);
    const rep = n => n.rep ? `<span class="${n.rep < 0 ? 'neg' : 'pos'}">Reputation ${signed(n.rep)}</span>` : '';
    const news = failed.map(n => `<div class="failed"><h3>${names(n.m)} have separated</h3>
        <p>You married them on day ${n.m.day}. It lasted ${days(n.m.lasted)}. ${rep(n)}</p><p class="hint">${n.m.wishes.every(w => w.met) ? '' : n.wishLine} ${n.line}</p>${n.m.wishes.every(w => w.met) ? '<p>You gave them both what they asked for. You had also read both CVs.</p>' : ''}<p>${yourWords(n.m, n.verdict)}</p>${farewell(n.m)}${pairCVs(n.m)}</div>`).join('')
      + fine.map(n => `<div class="item">${rep(n)}<span class="who">${names(n.m)}</span><br>${n.wishLine} ${n.line}${n.verdict ? ` <em>${yourWords(n.m, n.verdict)}</em>` : ''}</div>`).join('');
    const lines = [['Matches made', r.matches], ['Fees', signed(r.fees)], ...r.billRows.map(b => [b[0], signed(-b[1])])];
    show(`<h1>Evening of day ${r.day}</h1><div class="evening"><section><h2>Your family's accounts</h2>
      ${lines.map(l => `<div class="bill"><span>${l[0]}</span><span>${l[1]}</span></div>`).join('')}
      <div class="bill sum"><span>Money left</span><span class="${r.money < 0 ? 'neg' : ''}">${signed(r.money).replace('+', '')}</span></div>
      <div class="bill sum"><span>Reputation</span><span>${r.reputation}</span></div>
      <button class="go" data-go="next">${s.over ? 'See what became of them' : 'Start day ' + (r.day + 1)}</button></section>
      <section><h2>News of the couples</h2>${news || '<p>No news yet. The couples have only just begun their lives together.</p>'}</section></div>`,
      { next() { if (s.over) review(); else { game.nextDay(); morning(); } } });
    if (failed.length) PM_AUDIO.fail();
  }
  // How long a couple has been married, on the marriage clock.
  function together(m) {
    const h = Math.floor(m.age / T.marriageDaySeconds * 24 + 1e-6), d = Math.floor(h / 24);
    return `${days(d)}, ${h % 24} ${h % 24 === 1 ? 'hour' : 'hours'}`;
  }
  function registerList(reveal) {
    return `<div class="register">${s.marriages.map((m, i) => `<div><p class="state"><b>${m.status === 'failed' ? `<span class="neg">Separated after ${days(m.lasted)}</span>` : m.status === 'settled' ? '<span class="pos">Still together</span>' : `Together for <span class="age" data-i="${i}">${together(m)}</span>`}</b>, married on day ${m.day}${reveal ? '. ' + TIER[m.tier] : ''}</p>${m.reason ? `<p class="state">${yourWords(m)}</p>` : ''}${pairCVs(m)}${m.hint ? `<p class="state"><em>${m.hint}</em></p>` : ''}</div>`).join('')}</div>`;
  }
  function register() {
    if (busy || !running) return;
    show(`<h1>Marriage register</h1><p>Every marriage carries your name. Your workday stops while you read, but their lives go on: every minute is a day of marriage.</p><button class="go" data-go="back">Back to the desk</button>
      <div id="couples">${s.marriages.length ? registerList(false) : '<p>You have not married anyone yet.</p>'}</div>`, { back: hide });
    reading = true;
  }
  function review() {
    const all = s.marriages.length, kept = s.marriages.filter(m => m.status === 'settled').length;
    show(`<h1>${s.over === 'broke' ? 'You could not pay the bills' : 'Ten days as the Ghotok'}</h1>
      <p>${all ? `You married ${all} ${all === 1 ? 'couple' : 'couples'}. ${kept} stayed together. ${all - kept} did not.` : 'You married nobody.'} Nobody else made these decisions.</p>
      <p>Final reputation: ${s.reputation}. Money: ${signed(s.money).replace('+', '')}.</p>
      <button class="go" data-go="again">Play again</button>${registerList(true)}`, { again: start });
  }

  function passTime(dt) {
    const events = game.advance(dt), failed = events.filter(n => n.failed);
    if (events.length) drawBar();
    if (failed.length) {
      PM_AUDIO.fail();
      $('memo').innerHTML = failed.map(n => `<b>${names(n.m)}</b> have separated after ${days(n.m.lasted)}.${failed.length === 1 ? ' ' + yourWords(n.m) : ''}`).join(' ') + ' The register has their CVs.';
    }
    if (!reading) return;
    if (events.length) $('couples').innerHTML = registerList(false);
    else $('couples').querySelectorAll('.age').forEach(e => { const t = together(s.marriages[e.dataset.i]); if (e.textContent !== t) e.textContent = t; });
  }
  function tick(now) {
    const dt = Math.min(2, Math.max(0, (now - last) / 1000)); last = now;
    if ((running || reading) && !busy && !document.hidden) passTime(dt);
    if (running && !busy && !document.hidden) { timeLeft -= dt; drawTime(); if (timeLeft <= 0) evening(); }
    requestAnimationFrame(tick);
  }
  for (const side of ['bride', 'groom']) $(side + 's').addEventListener('click', e => { const b = e.target.closest('.tab'); if (b) choose(side, +b.dataset.id); });
  $('slots').addEventListener('click', e => { const y = e.target.closest('.why'); if (y) return sign(y.dataset.why); const b = e.target.closest('.keep'); if (b && !busy && running) keep(b.dataset.side); });
  addEventListener('keydown', e => {
    const back = !$('overlay').hidden && $('overlay').querySelector('[data-go=back]');
    if (e.key === 'Escape' && back) return back.click();
    const move = { w: ['bride', -1], s: ['bride', 1], ArrowUp: ['groom', -1], ArrowDown: ['groom', 1] }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (move && running && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); flip(...move); }
  });
  $('stamp').onclick = stamp; $('endBtn').onclick = evening; $('registerBtn').onclick = register;
  document.addEventListener('visibilitychange', () => { last = performance.now(); }); // time away from the tab never counts
  addEventListener('resize', fit); fit(); title(); requestAnimationFrame(tick);
  window.PM = { get game() { return game; }, setTime(t) { timeLeft = t; } }; // for testing from the console
})();
