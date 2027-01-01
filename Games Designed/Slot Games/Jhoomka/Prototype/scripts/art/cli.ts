// npm run art:next | art:check | art:approve | art:redo | art:status. Progress lives in Art/progress.json, so any session can carry on.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boardPalette } from './board.ts';
import sharp from 'sharp';
import { JOBS, type Job } from './jobs.ts';
import { cutBackground, inspectSheet, inspectStatic, pack, palette, preview, read, tidy, toSharp, type Report } from './sheet.ts';
const ROOT = process.env.ART_ROOT ?? fileURLToPath(new URL('../../../', import.meta.url)), SRC = fileURLToPath(new URL('../../../', import.meta.url)), ART = join(ROOT, 'Art'), OUT = process.env.ART_ROOT ? join(ROOT, 'anim') : join(ROOT, 'Prototype/client/public/anim'), STATE = join(ART, 'progress.json');
type Entry = { status: 'done' | 'failed' | 'redo'; tries: number; version: number; problems?: string[]; note?: string };
interface State { approved: number[]; jobs: Record<string, Entry> }
const S: State = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : { approved: [], jobs: {} };
const INDEX = join(OUT, 'index.json'), index: { statics: string[]; sheets: Record<string, object> } = existsSync(INDEX) ? JSON.parse(readFileSync(INDEX, 'utf8')) : { statics: [], sheets: {} };
const put = (f: string, d: string | Buffer) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, d); }, abs = (f: string) => [join(ROOT, f), join(SRC, f)].find(existsSync) ?? join(ROOT, f);
const save = () => { put(STATE, JSON.stringify(S, null, 1)); put(INDEX, JSON.stringify(index)); gallery(); };
const MAX = 3, GATES: Record<number, string> = { 1: 'the 15 new master symbols', 2: 'the 3 trial animation sheets' };
const isDone = (j: Job) => S.jobs[j.id]?.status === 'done', open = (j: Job) => !isDone(j) && !(S.jobs[j.id]?.status === 'failed' && S.jobs[j.id].tries >= MAX);

async function refs() { // clean cut-outs of the approved designs, already made by `npm run art`
  for (const sym of new Set(JOBS.map(j => j.sym))) { const f = join(ART, 'refs', sym + '.png'); if (existsSync(f)) continue; mkdirSync(dirname(f), { recursive: true }); const i = await read(join(SRC, 'Prototype/client/public/art', sym + '.webp')); tidy(i, sym === 'WILD'); await toSharp(i).resize(1024, 1024, { kernel: 'lanczos3' }).png().toFile(f); }
}
function next() {
  const phase = ([1, 2, 3] as const).find(p => JOBS.some(j => j.phase === p && open(j)) || (GATES[p] && !S.approved.includes(p)));
  if (!phase) { const bad = JOBS.filter(j => !isDone(j)); return console.log(bad.length ? `ALL JOBS TRIED. These still need a person: ${bad.map(j => j.id).join(', ')}` : 'ALL JOBS DONE.'); }
  const j = JOBS.find(j => j.phase === phase && open(j));
  if (!j) return console.log(`STOP. Ask the user to look at ${GATES[phase]} in Art/review.html.\nDo not continue until the user says they approve. Then run: npm run art:approve -- ${phase}\nIf they want changes: npm run art:redo -- <JOB-ID> "what to change"`);
  const e = S.jobs[j.id];
  console.log(`JOB ${JOBS.indexOf(j) + 1} of ${JOBS.length}: ${j.id}${e ? ` (attempt ${e.tries + 1} of ${MAX})` : ''}\n\n1. Open these with view_image, in this order:\n${j.refs.map(f => '   ' + abs(f)).join('\n')}\n\n2. Call image_gen once with this prompt:\n-----\n${j.prompt}${e?.problems?.length ? `\nThe last attempt was rejected. Fix this: ${e.problems.join(' ')}` : ''}${e?.note ? `\nThe art director asked for: ${e.note}` : ''}\n-----\n\n3. Run: npm run art:check -- ${j.id} "<full path of the new picture>"`);
}
async function check(id: string, file: string) {
  const j = JOBS.find(x => x.id === id); if (!j) throw new Error(`Unknown job ${id}`); if (!file || !existsSync(file)) throw new Error(`Picture not found: ${file}`);
  const e: Entry = (S.jobs[id] ??= { status: 'failed', tries: 0, version: 0 }); if (e.status === 'done') throw new Error(`${id} is already done. To replace it: npm run art:redo -- ${id} "reason"`);
  await refs(); const m = JOBS.find(x => x.sym === j.sym && x.kind === 'static')!, masterFile = join(ROOT, m.file), img = await read(file);
  const base = await read(j.kind === 'sheet' && existsSync(masterFile) ? masterFile : join(ART, 'refs', j.sym + '.png')); if (j.kind === 'sheet') cutBackground(base);
  const r: Report = j.kind === 'sheet' ? await inspectSheet(img, j, palette(base)) : await inspectStatic(img, await boardPalette(abs('Art/Bombay_Pop_B.png'), j.sym) ?? palette(base), j.sym);
  for (const n of r.notes) console.log('Note: ' + n); console.log('Measured: ' + Object.entries(r.numbers).map(([k, v]) => `${k} ${v.toFixed(3)}`).join(', '));
  if (r.problems.length) {
    e.tries++; e.status = 'failed'; e.problems = r.problems; const keep = join(ART, 'rejected', `${id}_try${Date.now()}.png`); mkdirSync(dirname(keep), { recursive: true }); copyFileSync(file, keep); save();
    console.log(`REJECTED ${id}:\n- ${r.problems.join('\n- ')}\n${e.tries >= MAX ? 'That was the last attempt. It is set aside for the user. ' : ''}Run npm run art:next`); return;
  }
  const v = e.version + 1, target = join(ROOT, j.file), pre = join(ART, 'previews', id + (j.kind === 'sheet' ? '.gif' : '.png'));
  for (const f of [target, pre, join(OUT, 'x')]) mkdirSync(dirname(f), { recursive: true });
  if (existsSync(target)) { mkdirSync(join(ART, 'old'), { recursive: true }); copyFileSync(target, join(ART, 'old', `${id}_v${String(e.version).padStart(3, '0')}.png`)); }
  if (j.kind === 'static') {
    await toSharp(img).png().toFile(target); const still = await toSharp(r.frames[0]).resize(288, 288, { fit: 'contain', background: '#0000' }).png().toBuffer(), smear = await sharp(still).resize(288, 9, { fit: 'fill' }).png().toBuffer();
    await sharp(still).webp({ quality: 88 }).toFile(join(OUT, j.sym + '.webp')); await sharp(smear).resize(144, 176, { fit: 'fill', kernel: 'cubic' }).webp({ quality: 80 }).toFile(join(OUT, j.sym + '-blur.webp')); await sharp(still).flatten({ background: '#311877' }).toFile(pre);
    if (!index.statics.includes(j.sym)) index.statics.push(j.sym);
  } else {
    await toSharp(img).png().toFile(target); await pack(r.frames).webp({ quality: 84, alphaQuality: 90 }).toFile(join(OUT, id + '.webp')); await preview(r.frames, j.ms).toFile(pre);
    const person = /^A\d/.test(j.state), info = { asset_id: id, character_id: person ? j.sym : null, animation_id: j.state, frame_count: 16, columns: 4, rows: 4, frame_width: 256, frame_height: 256, frame_order: 'row-major, zero-based', frame_duration_ms: j.ms / 16, loop: j.loop, pivot_x: r.rest!.x + r.rest!.w / 2, pivot_y: r.rest!.y + r.rest!.h, rest: r.rest, alpha_mode: 'straight', version: v };
    put(target.replace(/\.png$/, '.json'), JSON.stringify(info, null, 1)); index.sheets[id] = { ms: j.ms, loop: j.loop, rest: r.rest, v };
  }
  S.jobs[id] = { status: 'done', tries: 0, version: v }; save(); console.log(`ACCEPTED ${id}. It is now in the game. Look at ${pre} yourself: if the face or costume is wrong, run npm run art:redo -- ${id} "what is wrong".\nRun npm run art:next`);
}
function gallery() {
  const label = (j: Job) => { const e = S.jobs[j.id]; return !e ? 'waiting' : e.status === 'done' ? 'in the game' : e.status === 'redo' ? 'to redo' : e.tries >= MAX ? 'needs you' : 'retrying'; };
  const phase = (p: number, t: string) => `<h2>${t}</h2><div class="g">${JOBS.filter(j => j.phase === p).map(j => `<figure>${isDone(j) ? `<img loading="lazy" src="previews/${j.id}.${j.kind === 'sheet' ? 'gif' : 'png'}?v=${S.jobs[j.id].version}" alt="">` : '<div></div>'}<figcaption><b>${j.id}</b> ${label(j)}${S.jobs[j.id]?.status === 'failed' ? `<small>${S.jobs[j.id].problems?.join(' ')}</small>` : ''}</figcaption></figure>`).join('')}</div>`;
  put(join(ART, 'review.html'), `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Jhoomka art review</title><style>body{background:#1c0f45;color:#fff4dc;font:16px system-ui;margin:24px}.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:14px}figure{margin:0}img,figure>div{width:100%;aspect-ratio:1;background:#311877;border-radius:12px;display:block}figcaption{margin-top:6px}small{display:block;color:#ffb3c8}</style><h1>Jhoomka art: ${JOBS.filter(isDone).length} of ${JOBS.length} done</h1>${phase(1, '1. New master symbols')}${phase(2, '2. Trial sheets')}${phase(3, '3. Full production')}`);
}
const [cmd, a, b] = process.argv.slice(2);
try {
  if (cmd === 'next') { await refs(); save(); next(); }
  else if (cmd === 'check') await check(a, b);
  else if (cmd === 'approve') { const p = +a; if (!GATES[p]) throw new Error('Use 1 or 2.'); const left = JOBS.filter(j => j.phase === p && !isDone(j)); if (left.length) throw new Error(`Not finished yet: ${left.map(j => j.id).join(', ')}`); if (!S.approved.includes(p)) S.approved.push(p); save(); console.log(`Approved ${GATES[p]}.`); }
  else if (cmd === 'redo') { const e = S.jobs[a]; if (!e) throw new Error(`${a} has not been made yet.`); S.jobs[a] = { status: 'redo', tries: 0, version: e.version, note: b }; save(); console.log(`${a} will be redone next.`); }
  else { const n = (p: number) => `${JOBS.filter(j => j.phase === p && isDone(j)).length}/${JOBS.filter(j => j.phase === p).length}`; console.log(`Masters ${n(1)}, trial sheets ${n(2)}, production ${n(3)}. Approved stages: ${S.approved.join(', ') || 'none'}.`); }
} catch (e) { console.error((e as Error).message); process.exitCode = 1; }
