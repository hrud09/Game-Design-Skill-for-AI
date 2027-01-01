import './style.css';
import { gsap } from 'gsap';
import { ROWS } from '../../shared/engine.ts';
import type { ForceKind, FreeSpin, RoundView, SessionView, SpinResult } from '../../shared/types.ts';
import { api, ApiError } from './api.ts';
import { PEOPLE, type Pose } from './art.ts';
import { openAnimationPreview } from './preview.ts';
import { Scene } from './scene.ts';
import { symbolPath } from './sheets.ts';
import { sfx, sound } from './sound.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const ui = { spin: $<HTMLButtonElement>('spin'), label: $('spinLabel'), down: $<HTMLButtonElement>('betDown'), up: $<HTMLButtonElement>('betUp'), toast: $('toast') };
const scene = new Scene();
type Phase = 'loading' | 'title' | 'guide' | 'ready' | 'spinning' | 'showing' | 'choosing';
let phase: Phase = 'loading', S: SessionView, balance = 0, bet = 0, force: ForceKind | undefined, cycling = 0;
const seen = { spins: 0, sinceBonus: 0, bonuses: 0, staked: 0, won: 0, longest: 0 };

/* ---------- saved preferences ---------- */
const prefs = { sound: true, music: true, fast: false, guided: false, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, bet: 0, ...JSON.parse(localStorage.getItem('jhoomka.prefs') ?? '{}') };
const save = () => localStorage.setItem('jhoomka.prefs', JSON.stringify(prefs));
function applyPrefs() { sound.on = prefs.sound; sound.music = prefs.music; sound.apply(); scene.calm = prefs.calm; document.body.classList.toggle('calm', prefs.calm); }

/* ---------- waiting that the player can skip ---------- */
let skips = new Set<() => void>(), hurry = false;
function wait(ms: number) { if (hurry) return Promise.resolve(); return new Promise<void>(ok => { const end = () => { clearTimeout(t); skips.delete(end); ok(); }; const t = setTimeout(end, ms); skips.add(end); }); }
function skip() { hurry = true; for (const s of [...skips]) s(); }

/* ---------- HUD ---------- */
function setPhase(p: Phase) {
  phase = p; const idle = p === 'ready', i = S.bets.indexOf(bet);
  ui.down.disabled = !idle || i <= 0; ui.up.disabled = !idle || i >= S.bets.length - 1 || S.bets[i + 1] > balance;
  ui.spin.disabled = p === 'choosing' || p === 'guide' || p === 'title' || p === 'loading'; $<HTMLButtonElement>('replay').disabled = !idle; ui.spin.classList.toggle('busy', p === 'spinning' || p === 'showing');
  ui.label.textContent = p === 'spinning' ? 'Stop' : p === 'showing' ? 'Skip' : 'Spin';
  for (const id of ['forceBonus', 'forceBig', 'addCoins']) $<HTMLButtonElement>(id).disabled = !idle;
}
const setBalance = (n: number) => { balance = n; $('balance').textContent = fmt(n); };
const bump = (id: string) => { if (!prefs.calm) $(id).animate([{ scale: 1.22 }, { scale: 1 }], { duration: 180, easing: 'ease-out' }); };
const setWin = (n: number, label = 'Win') => { $('win').textContent = fmt(n); $('winLabel').textContent = label; };
function setBet(n: number) { bet = n; prefs.bet = n; save(); $('bet').textContent = fmt(n); setPhase(phase); }
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
let toastTimer = 0;
function toast(msg: string, action?: [string, () => void], ms = 3500) {
  clearTimeout(toastTimer); ui.toast.textContent = msg;
  if (action) { const b = document.createElement('button'); b.textContent = action[0]; b.onclick = () => { ui.toast.classList.remove('on'); action[1](); }; ui.toast.append(b); }
  ui.toast.classList.add('on'); if (ms) toastTimer = window.setTimeout(() => ui.toast.classList.remove('on'), ms);
}
const say = (t: string) => { $('sr').textContent = t; };
async function count(from: number, to: number, ms: number, show: (n: number) => void) {
  const o = { n: from }; let last = 0;
  const tw = gsap.to(o, { n: to, duration: ms / 1000, ease: 'power1.out', onUpdate: () => { show(o.n); if (performance.now() - last > 70) { last = performance.now(); sfx.coin(); } } });
  await wait(ms); tw.kill(); show(to);
}

/* ---------- reels ---------- */
const V = () => (prefs.fast ? 46 : 32);
function startReels() { scene.clearWins(); scene.spinning(); sfx.spin(); scene.reels.forEach((r, i) => r.start(V(), prefs.fast ? 0 : i * 0.035)); }
async function land(r: SpinResult, strips: string[][], since: number) {
  await wait(Math.max(0, (prefs.fast ? 260 : 620) - (performance.now() - since)));
  const last: Promise<void>[] = []; let bells = 0;
  for (let i = 0; i < 6; i++) {
    // Suspense only when two earrings have really landed and a third is still possible.
    const tense = bells >= 2 && bells < 6 && !hurry;
    if (tense) { await last[i - 1]; scene.hot(i); scene.react('wow', 3); sound.duck(1.2); sfx.heart(); await wait(prefs.fast ? 250 : 480); sfx.heart(); await wait(prefs.fast ? 150 : 480); }
    const strip = strips[i], above = strip[(r.stops[i] + strip.length - 1) % strip.length], row = r.grid[i].indexOf('SCAT');
    const n = row >= 0 ? ++bells : 0;
    last.push(scene.reels[i].stop(r.grid[i], above, hurry ? 70 : V()).then(() => { sfx.stop(i); scene.landed(i); if (n) { sfx.scatter(n); scene.ring(i, row); } const love = r.grid[i].indexOf('WILD'); if (love >= 0) { sfx.wild(); scene.ring(i, love, true); } }));
    if (!hurry) await wait(prefs.fast ? 45 : 130);
  }
  await Promise.all(last); scene.hot(null); scene.settled();
}

/* ---------- showing wins ---------- */
const TIERS: [number, string][] = [[250, 'Jackpot moment!'], [60, 'Epic win!'], [30, 'Mega win!'], [15, 'Big win!']];
const tierName = (x: number) => TIERS.find(t => x >= t[0])?.[1];
const star = (r: SpinResult) => [...r.wins].sort((a, b) => b.amount - a.amount).find(w => PEOPLE.includes(w.symbol))?.symbol;
const NAMES: Record<string, string> = { HER: 'heroine', FLO: 'hero', CUR: 'charmer', FAT: 'father', MOT: 'mother', CAR: 'car', PHO: 'telephone', CAS: 'cassette', ROS: 'rose' };

const LINES = { small: ['Nice one!', 'Oh, lovely!', 'That suits you.', 'Look at that!'], medium: ['Now we are dancing!', 'Turn the music up!', 'What a spin!'], start: ['Ready when you are.', 'Let us have some fun.', 'I like this song.'] };
async function bigWin(amount: number, who: string, others: string[]) {
  const x = amount / bet, names = [...TIERS].reverse().filter(t => x >= t[0]), cast = [...new Set([who, ...others])]; sfx.big(); sound.duck(2.5); scene.shake(16); scene.fountain(40);
  while (cast.length < Math.min(5, 1 + names.length)) cast.push(PEOPLE.find(p => !cast.includes(p))!);
  const b = scene.show(names[0][1], cast.slice(0, 5), '0'); let step = 0, drip = 0;
  await count(0, amount, Math.min(8000, 2200 + x * 60), n => {
    b.set(fmt(n)); if (performance.now() - drip > 420) { drip = performance.now(); scene.fountain(10); }
    while (step + 1 < names.length && n >= names[step + 1][0] * bet) { step++; b.title(names[step][1], step); scene.fountain(36); }
  });
  b.title(names.at(-1)![1], names.length - 1); scene.petals(50); hurry = false; await wait(1700); b.close(); restUntil = performance.now() + 900;
}
/** Shows one result. `before` is what the win counter already holds. */
async function present(r: SpinResult, before: number, label: string, mult = 1) {
  if (!r.win) return;
  const x = r.win / bet, paysBet = x >= 1, who = star(r), all = [...new Set(r.wins.map(w => w.symbol).filter(s => PEOPLE.includes(s)))];
  scene.highlight(r.wins, r.scatterWin > 0, r.grid, paysBet, x); scene.trace(r.wins, '', true);
  if (!paysBet) { setWin(before + r.win, label); await wait(prefs.fast ? 200 : 450); return; } // less than the bet: no celebration
  scene.react(x >= 5 ? 'laugh' : 'happy', 3, who); (x >= 5 ? sfx.medium : sfx.small)();
  if (x >= 5 || Math.random() < 0.3) scene.say(pick(x >= 5 ? LINES.medium : LINES.small));
  let from = before;
  if (mult > 1) { // show the plain win first, then stamp the multiplier on it
    from = before + r.win / mult; await count(before, from, prefs.fast ? 250 : 500, n => setWin(n, label));
    if (!hurry) { await scene.stamp(`×${mult}`); bump('win'); }
  }
  if (x >= 15) { await wait(650); await bigWin(r.win, who ?? 'HER', all); setWin(before + r.win, label); return; }
  if (x >= 5) { scene.petals(26); scene.shake(6); }
  if (!hurry) scene.coins(Math.min(22, 5 + Math.round(x * 1.5)), () => { bump('win'); sfx.coin(); });
  await wait(prefs.fast ? 250 : 520);
  await count(from, before + r.win, (x >= 5 ? 1200 : 550) * (prefs.fast ? 0.6 : 1), n => setWin(n, label));
}
/** After the spin is over, step through the lines until the next spin. Never blocks play. */
function cycle(r: SpinResult) {
  clearInterval(cycling); if (r.wins.length + (r.scatterWin ? 1 : 0) < 1) return;
  const items = [...r.wins].sort((a, b) => b.amount - a.amount); let i = 0;
  const next = () => {
    const k = i++ % (items.length + (r.scatterWin ? 1 : 0)), w = items[k];
    scene.only(w ?? null); scene.trace(w ? [w] : [], w ? `${w.count} × ${NAMES[w.symbol] ?? w.symbol}  +${fmt(w.amount)}` : `${r.scatters} × earring  +${fmt(r.scatterWin)}`);
  };
  next(); cycling = window.setInterval(next, 1500);
}

/* ---------- a round ---------- */
async function play() {
  if (phase !== 'ready') return;
  if (balance < bet) return tooPoor();
  const id = crypto.randomUUID(), f = force; force = undefined; clearInterval(cycling); ui.toast.classList.remove('on');
  hurry = false; setPhase('spinning'); setWin(0); startReels(); scene.react(pick(['glance', 'smug', 'calm', 'cool'] as Pose[]), 1.2);
  const t0 = performance.now(), old = shown;
  let round: RoundView;
  try { round = await api.spin(id, bet, f, () => toast('Reconnecting. Checking your spin.', undefined, 0)); }
  catch (e) {
    await Promise.all(scene.reels.map((r, i) => r.stop(old[i], old[i][0], 70)));
    setPhase('ready');
    if (e instanceof ApiError && e.code === 'not_enough_coins') return tooPoor();
    return toast(e instanceof Error ? e.message : 'Something went wrong.', ['Reload', () => location.reload()], 0);
  }
  ui.toast.classList.remove('on'); setBalance(round.balance - round.base.win); // the bet leaves now, the win arrives when shown
  await land(round.base, S.config.strips_base, t0); shown = round.base.grid;
  seen.spins++; seen.sinceBonus++; seen.longest = Math.max(seen.longest, seen.sinceBonus); seen.staked += bet; seen.won += round.base.win;
  hurry = false; setPhase('showing');
  await present(round.base, 0, 'Win'); setBalance(round.balance);
  say(round.base.win ? `You won ${fmt(round.base.win)} coins.` : 'No win.');
  if (round.status === 'awaiting_choice') { seen.bonuses++; seen.sinceBonus = 0; return bonus(round); }
  if (!round.base.win && ++dry % 6 === 0) changeHost(); if (round.base.win >= bet) dry = 0;
  setPhase('ready'); cycle(round.base); if (balance < S.bets[0]) tooPoor();
}

/** Every so often someone else comes to sit beside the reels. It says nothing about the odds. */
let dry = 0;
function changeHost() { const who = pick(PEOPLE.filter(p => p !== scene.host.who)); sfx.pop(); scene.react('wink', 2, who); scene.say(pick(['My turn to sit here.', 'Room for one more?', 'I heard music.'])); }

async function bonus(round: RoundView) {
  setPhase('choosing'); scene.highlight([], true, round.base.grid, true); scene.trace([]); scene.react('wow', 4); scene.say('Mixtape time!', 2); sfx.bonus(); sound.duck(1.6); scene.shake(12); scene.petals(40);
  hurry = false; await wait(1700);
  let b: RoundView;
  for (;;) {
    const path = await choose();
    try { b = await api.bonus(round.roundId, path, () => toast('Reconnecting. Your free spins are safe.', undefined, 0)); ui.toast.classList.remove('on'); break; }
    catch (e) { toast(`${e instanceof Error ? e.message : 'Connection lost.'} Your free spins are safe.`); }
  }
  const res = b.bonus!, who = ['CUR', 'FLO', 'FAT'][res.path], first = S.config.free_spin_paths[res.path].spins;
  let total = first, won = 0; const start = balance;
  setWin(0, 'Bonus win'); setPhase('showing'); hurry = false; scene.clearWins();
  await scene.tape(`The ${NAMES[who]}’s mix`, `${first} free spins, every win ×${res.multiplier}`, who, wait, () => { scene.mode(true); scene.setBadge(0, first, res.multiplier); });
  scene.react('yes', 3, who); scene.say('This one is for you!'); hurry = false; await wait(900);
  for (let i = 0; i < res.spins.length; i++) {
    const s: FreeSpin = res.spins[i]; hurry = false; setPhase('spinning'); scene.setBadge(i + 1, total, res.multiplier);
    startReels(); scene.react('cool', 1, who); await land(s, S.config.strips_free, performance.now()); shown = s.grid; hurry = false; setPhase('showing');
    await present(s, won, 'Bonus win', res.multiplier); won += s.win;
    if (s.extraSpins) { total += s.extraSpins; sfx.bonus(); scene.react('wow'); scene.petals(40); const x = scene.show(`+${s.extraSpins} spins`, [who], 'The tape keeps rolling'); scene.setBadge(i + 1, total, res.multiplier); hurry = false; await wait(1700); x.close(); }
    await wait(prefs.fast ? 120 : 350);
  }
  scene.clearWins(); hurry = false;
  const good = res.win >= bet, end = scene.show('What a night', good ? [who, ...PEOPLE.filter(p => p !== who)].slice(0, 5) : [who], '0'); if (good) { sfx.big(); scene.fountain(50, ['coin', 'petal']); } sound.duck(2);
  await count(0, res.win, res.win ? 2200 : 200, n => end.set(`+${fmt(n)}`)); if (good) scene.petals(50); hurry = false; await wait(2400); end.close();
  seen.won += res.win; setBalance(b.balance); bump('balance'); setWin(round.base.win + res.win, 'Round win'); scene.mode(false); scene.react('happy', 2, 'HER');
  say(`Free spins finished. You won ${fmt(res.win)} coins.`); restUntil = performance.now() + 900; setPhase('ready');
}
function choose(): Promise<number> {
  const d = $<HTMLDialogElement>('choice'), box = $('cards'); box.replaceChildren();
  return new Promise(ok => {
    S.config.free_spin_paths.forEach((p, i) => {
      const b = document.createElement('button'); b.className = 'card'; b.style.setProperty('--c', ['#0c8f8b', '#c2126a', '#b8570a'][i]);
      const who = ['CUR', 'FLO', 'FAT'][i];
      b.innerHTML = `<img src="${symbolPath(who)}" alt=""><div class="tape"><div class="label">The ${NAMES[who]}’s mix</div><div class="window"><i></i><i></i></div></div><strong>${p.spins} spins</strong><span>every win ×${p.multiplier}</span><em>${['Steady', 'Lively', 'Wild'][i]}</em>`;
      b.onmouseenter = b.onfocus = () => { sfx.pop(); };
      b.onclick = () => { sfx.stamp(); d.close(); ok(i); }; box.append(b);
    });
    d.oncancel = e => e.preventDefault(); d.showModal();
  });
}
function tooPoor() {
  if (balance >= S.bets[0]) { toast('Not enough coins for this bet.', ['Use a lower bet', () => setBet(S.bets.filter(b => b <= balance).at(-1)!)], 0); return; }
  toast('You are out of coins.', ['Get free coins', async () => { try { setBalance((await api.rescue()).balance); setBet(S.bets[0]); toast('5,000 free coins added.'); } catch (e) { toast((e as Error).message, undefined, 6000); } }], 0);
}

/* ---------- help ---------- */
function paytable() {
  const c = S.config, line = bet / c.paylines.length, img = (s: string) => `<img src="${symbolPath(s)}" alt="${NAMES[s] ?? s}">`;
  const row = (s: string, v: [number, number][]) => `<div class="pay">${img(s)}<div>${v.map(([n, a]) => `<div>${n} × <b>${fmt(a)}</b></div>`).join('')}</div></div>`;
  $('paysBody').innerHTML = `<p>Choose a bet and spin. Three or more matching symbols in a row, starting from the left reel, win along any of the 25 lines. Prizes below are in coins for your current bet of ${fmt(bet)}.</p>
  <div class="pays">${c.paySymbols.map(s => row(s, c.paytable_x_line_bet[s].map((p, i) => [i + 3, p * line]))).join('')}</div>
  <h3>Special symbols</h3><div class="pay">${img('WILD')}<p>The love letter is wild. It stands in for any symbol except the earring, on reels 2 to 5.</p></div>
  <div class="pay">${img('SCAT')}<p>Three or more earrings anywhere start free spins and pay ${Object.entries(c.scatter_pays_x_total_bet).map(([n, p]) => `${fmt(p * bet)} for ${n}`).join(', ')}.</p></div>
  <h3>Free spins</h3><p>${c.free_spin_paths.map((p, i) => `The ${['charmer', 'hero', 'father'][i]}: ${p.spins} spins, wins ×${p.multiplier}`).join('. ')}. All three pay the same on average. Three more earrings add ${c.retrigger_spins} spins.</p>
  <h3>The 25 lines</h3><div class="lines">${c.paylines.map((l, i) => `<div><svg viewBox="0 0 60 50">${l.map((_, r) => Array.from({ length: ROWS }, (_, y) => `<rect x="${r * 10 + 1}" y="${y * 10 + 1}" width="8" height="8" rx="1.5" fill="${l[r] - 1 === y ? '#ffc933' : '#3a2178'}"/>`).join('')).join('')}</svg>Line ${i + 1}</div>`).join('')}</div>
  <h3>Good to know</h3><p>Over a very long time the game returns 96% of coins bet, so on average coins go down. Every spin is independent: a win is never due. The most one round can pay is ${fmt(c.max_win_x_total_bet)} times the bet. Coins have no cash value and cannot be withdrawn.</p>`;
}
function stats() {
  const x: [string, string][] = [['Spins this visit', fmt(seen.spins)], ['Spins since last bonus', fmt(seen.sinceBonus)], ['Longest wait for a bonus', fmt(seen.longest)], ['Bonuses', fmt(seen.bonuses)], ['Coins bet', fmt(seen.staked)], ['Coins won', fmt(seen.won)]];
  $('stats').innerHTML = x.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
}

/* ---------- guided first play ---------- */
const DEMO = [['ROS', 'SCAT', 'HER', 'K', 'CAR'], ['PHO', 'FLO', 'HER', 'MOT', 'Q'], ['J', 'SCAT', 'WILD', 'FAT', 'A'], ['CUR', 'K', 'HER', 'PHO', 'ROS'], ['Q', 'MOT', 'CAR', 'SCAT', 'K'], ['FAT', 'A', 'CAS', 'J', 'PHO']];
function guide(first: boolean): Promise<boolean> {
  setPhase('guide'); clearInterval(cycling); scene.clearWins(); scene.host.quiet(); const back = shown; scene.reels.forEach((r, i) => r.show(DEMO[i]));
  const box = $('guide'), hole = $('hole'), next = $<HTMLButtonElement>('guideNext'), rect = (id: string) => { const b = $(id).getBoundingClientRect(); return { x: b.x - 8, y: b.y - 8, w: b.width + 16, h: b.height + 16 }; };
  const betBox = () => { const a = $('betDown').getBoundingClientRect(), b = $('betUp').getBoundingClientRect(); return { x: a.x - 8, y: a.y - 12, w: b.right - a.x + 16, h: a.height + 24 }; };
  const steps: [string, string, () => { x: number; y: number; w: number; h: number }, () => void][] = [
    ['HER-happy', 'Match three or more from the left reel and you win. The love letter is wild, so it fills in for almost anything.', () => scene.boardRect(), () => { const w = [{ line: 0, symbol: 'HER', count: 4, amount: 0 }]; scene.highlight(w, false, DEMO, true); scene.trace(w, '', true); sfx.small(); }],
    ['CUR-wow', 'Three earrings anywhere start free spins. You choose who plays the music.', () => scene.boardRect(), () => { scene.highlight([], true, DEMO, true); scene.trace([]); sfx.scatter(3); }],
    ['FLO-wink', 'Choose your bet here. Help shows every prize for the bet you pick.', betBox, () => { scene.clearWins(); sfx.pop(); }],
    ['HER-yes', first ? `Press Spin, or the space bar. A spin at this bet costs ${fmt(bet)} coins.` : 'Press Spin, or the space bar. Press again to stop the reels early.', () => rect('spin'), () => sfx.pop()],
  ];
  return new Promise(done => {
    let i = 0; const place = () => { const q = steps[i][2](); Object.assign(hole.style, { left: q.x + 'px', top: q.y + 'px', width: q.w + 'px', height: q.h + 'px' }); hole.classList.toggle('round', i === 3); $('coach').classList.toggle('low', i < 2); };
    const show = () => { const [face, text, , go] = steps[i]; const sym = face.split('-')[0]; $<HTMLImageElement>('coachFace').src = symbolPath(sym); $('guideText').textContent = text; $('guideStep').textContent = `${i + 1} of ${steps.length}`; next.textContent = i < 3 ? 'Next' : first ? 'Spin' : 'Done'; place(); go(); next.focus(); if (!prefs.calm) $('coach').animate([{ translate: '0 26px', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,1.5,.5,1)' }); };
    const end = (go: boolean) => { box.hidden = true; removeEventListener('resize', place); scene.clearWins(); scene.reels.forEach((r, k) => r.show(back[k])); prefs.guided = true; save(); setPhase('ready'); done(go); };
    next.onclick = () => { if (i === 3) end(first); else { i++; show(); } }; $('guideSkip').onclick = () => end(false);
    box.onkeydown = e => { if (e.key === 'Escape') end(false); if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === next ? $('guideSkip') : next).focus(); } };
    addEventListener('resize', place); box.hidden = false; show();
  });
}

/* ---------- start ---------- */
let shown: string[][] = [];
/** The server already holds the true result, so reloading always recovers. */
function broken(e: unknown) { console.error(e); toast('Something went wrong on screen. Your coins are safe.', ['Reload', () => location.reload()], 0); }
/** After a bonus or big win, ignore Spin briefly, so mashing Skip never buys a spin by accident. */
let restUntil = 0;
function press() { sound.unlock(); if (phase === 'ready') { if (performance.now() > restUntil) play().catch(broken); } else if (phase === 'spinning' || phase === 'showing') skip(); }
function wire() {
  ui.spin.onclick = press; $('stage').onclick = () => { if (phase === 'showing') skip(); else if (phase === 'title') scene.cheer(); };
  const step = (d: number) => { sound.unlock(); sfx.click(); setBet(S.bets[S.bets.indexOf(bet) + d]); };
  ui.down.onclick = () => step(-1); ui.up.onclick = () => step(1);
  addEventListener('keydown', e => { if (e.code !== 'Space' || e.repeat || phase === 'title' || phase === 'guide' || phase === 'loading' || document.querySelector('dialog[open]') || (e.target instanceof HTMLButtonElement && e.target !== ui.spin)) return; e.preventDefault(); press(); });
  addEventListener('keyup', e => { if (e.code === 'Space' && e.target === ui.spin) e.preventDefault(); });
  $('openPays').onclick = () => { paytable(); $<HTMLDialogElement>('pays').showModal(); };
  $('openSettings').onclick = () => $<HTMLDialogElement>('settings').showModal();
  for (const [id, k] of [['optMusic', 'music'], ['optSound', 'sound'], ['optFast', 'fast'], ['optCalm', 'calm']] as const) { const i = $<HTMLInputElement>(id); i.checked = prefs[k]; i.onchange = () => { prefs[k] = i.checked; save(); applyPrefs(); }; }
  const test = $<HTMLDialogElement>('test'); $('openTest').hidden = !S.devTools; $('openTest').onclick = () => { stats(); test.showModal(); };
  for (const [id, k] of [['forceBonus', 'bonus'], ['forceBig', 'big']] as const) $(id).onclick = () => { force = k; test.close(); restUntil = 0; press(); };
  $('openPreview').onclick = () => { test.close(); openAnimationPreview(); };
  $('replay').onclick = () => { $<HTMLDialogElement>('settings').close(); void guide(false); };
  $('addCoins').onclick = async () => { setBalance((await api.testCoins()).balance); setPhase(phase); };
  if (new URLSearchParams(location.search).has('preview')) openAnimationPreview();
}
async function boot() {
  $('loading').hidden = false; $('retry').hidden = true; $('loadText').textContent = 'Loading Jhoomka';
  S = await api.session();
  await scene.init($('stage')); await scene.build(S.config, p => { ($('bar').firstElementChild as HTMLElement).style.width = `${p * 100}%`; }); applyPrefs();
  shown = S.pending?.base.grid ?? [['HER', 'ROS', 'CUR', 'A', 'CAR'], ['PHO', 'FLO', 'K', 'MOT', 'WILD'], ['J', 'CAS', 'FAT', 'SCAT', 'Q'], ['CUR', 'WILD', 'HER', 'PHO', 'ROS'], ['Q', 'MOT', 'CAR', 'FLO', 'K'], ['FAT', 'A', 'CAS', 'J', 'HER']];
  scene.reels.forEach((r, i) => r.show(shown[i]));
  setBalance(S.balance); setBet(S.pending?.bet ?? (S.bets.includes(prefs.bet) ? prefs.bet : S.defaultBet)); wire();
  setPhase('title'); scene.title(); $('loading').hidden = true; $('title').hidden = false; $('enter').focus({ preventScroll: true });
  await new Promise<void>(ok => { $('enter').onclick = () => { $('enter').onclick = null; sound.unlock(); sfx.bonus(); ok(); }; });
  $('title').hidden = true; setPhase('loading'); await scene.enter(); document.body.classList.add('in');
  setPhase('ready'); if (S.pending) { toast('Welcome back. Your free spins are waiting.'); return bonus(S.pending).catch(broken); }
  if (balance < bet) return tooPoor();
  if (!prefs.guided) { await wait(450); if (await guide(true)) press(); } else scene.say(pick(LINES.start));
}
$('retry').onclick = () => location.reload();
boot().catch(e => { console.error(e); $('loadText').textContent = e instanceof Error ? e.message : 'Jhoomka could not load.'; $('retry').hidden = false; });
