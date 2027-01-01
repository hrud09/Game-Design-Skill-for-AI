// Cuts, cleans, checks and packs one generated picture. Pure functions, so they can be tested without files.
import sharp from 'sharp';
import type { Job } from './jobs.ts';
export type Img = { d: Buffer; w: number; h: number };
export interface Box { x: number; y: number; w: number; h: number }
export const CELL = 256, FILL = 240;
export const read = async (src: string | Buffer): Promise<Img> => { const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height }; };
export const toSharp = (i: Img) => sharp(i.d, { raw: { width: i.w, height: i.h, channels: 4 } });

/** If the picture came back without transparency, remove the plain colour connected to its border. Returns false when there is no plain background. */
export function cutBackground(img: Img): 'had alpha' | 'removed' | 'failed' {
  const { d, w, h } = img; let clear = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 16) clear++;
  if (clear > w * h * 0.12) return 'had alpha';
  const edge: number[] = []; for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x); for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1);
  const mid = (c: number) => edge.map(i => d[i * 4 + c]).sort((a, b) => a - b)[edge.length >> 1], k = [mid(0), mid(1), mid(2)];
  const far = (i: number) => Math.max(Math.abs(d[i * 4] - k[0]), Math.abs(d[i * 4 + 1] - k[1]), Math.abs(d[i * 4 + 2] - k[2]));
  if (edge.filter(i => far(i) < 20).length < edge.length * 0.9) return 'failed';
  const limit = Math.min(...k) > 225 ? 7 : 60, seen = new Uint8Array(w * h), st = edge.filter(i => far(i) < limit); for (const i of st) seen[i] = 1;
  while (st.length) { const i = st.pop()!, x = i % w; d[i * 4 + 3] = 0; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && !seen[j] && far(j) < limit) { seen[j] = 1; st.push(j); } }
  return 'removed';
}
export function crop(s: Img, x0: number, y0: number, w: number, h: number): Img { const d = Buffer.alloc(w * h * 4); for (let y = 0; y < h; y++) s.d.copy(d, y * w * 4, ((y0 + y) * s.w + x0) * 4, ((y0 + y) * s.w + x0 + w) * 4); return { d, w, h }; }
export function box({ d, w, h }: Img): Box | null { let a = w, b = h, c = -1, e = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 60) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); e = Math.max(e, y); } return c < 0 ? null : { x: a, y: b, w: c - a + 1, h: e - b + 1 }; }
/** Deletes slivers of a neighbouring drawing. `bits` keeps loose pieces that belong, like the small hearts round the letter. Returns how much of the MAIN drawing touches the cell edge. */
export function tidy(f: Img, bits = false): number {
  const { d, w, h } = f, id = new Int32Array(w * h), list: { id: number; n: number; edge: number; px: number[] }[] = [];
  for (let s = 0; s < id.length; s++) if (!id[s] && d[s * 4 + 3] > 60) {
    const p = { id: list.length + 1, n: 0, edge: 0, px: [] as number[] }, st = [s]; id[s] = p.id;
    while (st.length) { const i = st.pop()!, x = i % w, y = (i / w) | 0; p.n++; p.px.push(i); if (x < 2 || y < 2 || x > w - 3 || y > h - 3) p.edge++; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && !id[j] && d[j * 4 + 3] > 60) { id[j] = p.id; st.push(j); } }
    list.push(p);
  }
  list.sort((a, b) => b.n - a.n); if (!list.length) return 0;
  for (const p of list.slice(1)) if (((p.edge || !bits) && p.n < list[0].n * 0.12) || p.n < 12) for (const i of p.px) d[i * 4 + 3] = 0;
  return list[0].edge / (2 * (w + h));
}
/** Coarse colour fingerprint, ignoring white borders. Same subject scores high whatever the pose. */
export function palette({ d }: Img) { const b = new Float64Array(64); let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && Math.min(d[i], d[i + 1], d[i + 2]) < 225) { b[(d[i] >> 6) * 16 + (d[i + 1] >> 6) * 4 + (d[i + 2] >> 6)]++; n++; } return b.map(v => v / (n || 1)); }
export const alike = (a: Float64Array, b: Float64Array) => a.reduce((t, v, i) => t + Math.min(v, b[i]), 0);
/** Average visible difference between two equal-size frames, 0 to 1, measured over the area either one covers. */
export function differ(a: Img, b: Img) { let t = 0, n = 0; for (let i = 0; i < a.d.length; i += 4) { const A = a.d[i + 3] / 255, B = b.d[i + 3] / 255; if (A < 0.2 && B < 0.2) continue; n++; for (let c = 0; c < 3; c++) t += Math.abs(a.d[i + c] * A - b.d[i + c] * B) / 765; } return n ? t / n : 0; }
const place = async (f: Img, k: number, dx: number, dy: number): Promise<Img> => {
  const w = Math.max(1, Math.round(f.w * k)), h = Math.max(1, Math.round(f.h * k)), s = await toSharp(f).resize(w, h, { fit: 'fill' }).raw().toBuffer(), d = Buffer.alloc(CELL * CELL * 4), X = Math.round(dx), Y = Math.round(dy);
  for (let y = 0; y < h; y++) { const ty = y + Y; if (ty < 0 || ty >= CELL) continue; for (let x = 0; x < w; x++) { const tx = x + X; if (tx >= 0 && tx < CELL) s.copy(d, (ty * CELL + tx) * 4, (y * w + x) * 4, (y * w + x) * 4 + 4); } } return { d, w: CELL, h: CELL };
};
export interface Report { problems: string[]; notes: string[]; frames: Img[]; rest: Box | null; numbers: Record<string, number> }

export async function inspectSheet(img: Img, job: Pick<Job, 'calm' | 'loop' | 'blank' | 'state' | 'sym'>, master: Float64Array | null): Promise<Report> {
  const problems: string[] = [], notes: string[] = [], numbers: Record<string, number> = {}, out = (frames: Img[] = [], rest: Box | null = null): Report => ({ problems, notes, frames, rest, numbers });
  if (img.w < 1000 || Math.abs(img.w / img.h - 1) > 0.03) { problems.push(`The picture is ${img.w} x ${img.h}. It must be square and at least 1000 pixels wide.`); return out(); }
  const bg = cutBackground(img); if (bg === 'failed') { problems.push('The background is neither transparent nor one plain colour.'); return out(); } if (bg === 'removed') notes.push('The background was not transparent, so the plain colour was removed automatically.');
  const cw = Math.floor(img.w / 4), ch = Math.floor(img.h / 4), cells = Array.from({ length: 16 }, (_, n) => crop(img, (n % 4) * cw, (n >> 2) * ch, cw, ch)), edges = cells.map(c => tidy(c, job.sym === 'WILD' || job.state === 'A12')), boxes = cells.map(box);
  const name = (a: number[]) => a.map(n => n + 1).join(', '), need = [...cells.keys()].filter(n => !job.blank.includes(n)), gone = need.filter(n => !boxes[n]); if (gone.length) { problems.push(`Frames ${name(gone)} are empty.`); return out(); }
  const leaves = job.state === 'A13' || job.state === 'A14', cut = need.filter(n => edges[n] > 0.012); if (cut.length && !leaves) problems.push(`The drawing touches or crosses the cell edge in frames ${name(cut)}. Make every drawing smaller, with clear space around it.`);
  const r0 = job.state === 'A13' ? 15 : 0, rest0 = boxes[r0]!;
  if (job.calm) { const off = need.filter(n => Math.abs(boxes[n]!.h / rest0.h - 1) > 0.16); if (off.length) problems.push(`The subject changes size in frames ${name(off)}. Keep the same scale in every cell.`); }
  if (master) { const score = need.map(n => alike(palette(cells[n]), master)); numbers.colourMatch = Math.min(...score); const odd = need.filter((_, i) => score[i] < 0.75); if (odd.length && !leaves) problems.push(`The colours in frames ${name(odd)} do not match the master. The costume or design has drifted.`); }
  // Calm moves are pinned at the base of the shoulders, which removes wobble from the generator. Wild moves keep their drawn position.
  const base = (n: number) => { const b = boxes[n]!, c = cells[n]; let sx = 0, m = 0; for (let y = b.y + Math.floor(b.h * 0.8); y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) if (c.d[(y * c.w + x) * 4 + 3] > 60) { sx += x; m++; } return { x: m ? sx / m : b.x + b.w / 2, y: b.y + b.h }; };
  const b0 = base(r0), shift = cells.map((_, n) => (job.calm && boxes[n] ? (b => ({ x: b0.x - b.x, y: b0.y - b.y }))(base(n)) : { x: 0, y: 0 }));
  let L = 1e9, T = 1e9, R = -1e9, B = -1e9; boxes.forEach((b, n) => { if (!b) return; L = Math.min(L, b.x + shift[n].x); T = Math.min(T, b.y + shift[n].y); R = Math.max(R, b.x + b.w + shift[n].x); B = Math.max(B, b.y + b.h + shift[n].y); });
  const k = FILL / Math.max(R - L, B - T), ox = (CELL - (R - L) * k) / 2 - L * k, oy = (CELL - (B - T) * k) / 2 - T * k;
  const frames = await Promise.all(cells.map((c, n) => place(c, k, ox + shift[n].x * k, oy + shift[n].y * k))), step = frames.map((f, n) => differ(f, frames[(n + 1) % 16])), inside = step.slice(0, 15).filter((_, n) => !job.blank.includes(n) && !job.blank.includes(n + 1)), sorted = [...inside].sort((a, b) => a - b), middle = sorted[sorted.length >> 1];
  numbers.movement = Math.max(...need.map(n => differ(frames[r0], frames[n]))); numbers.step = middle; numbers.loopGap = step[15];
  // Shakiness between frames cannot be measured reliably here. People judge that from the preview.
  const least = job.state === 'A02' ? 0.012 : job.calm ? 0.035 : 0.09; if (numbers.movement < least) problems.push('The frames are almost identical. The movement must be clearly visible.');
  const jump = inside.findIndex(v => v > Math.max(0.2, middle * 3.5)); if (job.calm && jump >= 0) problems.push(`There is a sudden jump after frame ${jump + 1}. Draw smaller, even steps.`);
  if (job.loop && step[15] > Math.max(0.1, middle * 2.5)) problems.push('The loop does not close: frame 16 is too different from frame 1.');
  return out(frames, { x: (rest0.x * k + ox) / CELL, y: (rest0.y * k + oy) / CELL, w: (rest0.w * k) / CELL, h: (rest0.h * k) / CELL });
}
export async function inspectStatic(img: Img, approved: Float64Array, sym = ''): Promise<Report> {
  const problems: string[] = [], notes: string[] = [], r: Report = { problems, notes, frames: [], rest: null, numbers: {} };
  if (Math.min(img.w, img.h) < 900 || Math.abs(img.w / img.h - 1) > 0.03) { problems.push(`The picture is ${img.w} x ${img.h}. It must be square and at least 900 pixels wide.`); return r; }
  const bg = cutBackground(img); if (bg === 'failed') { problems.push('The background is neither transparent nor one plain colour.'); return r; } if (bg === 'removed') notes.push('The background was not transparent, so the plain colour was removed automatically.');
  if (tidy(img, sym === 'WILD') > 0.004) problems.push('The subject touches the edge of the picture.');
  const b = box(img); if (!b) { problems.push('The picture is empty.'); return r; } if (Math.max(b.w, b.h) < img.w * 0.6) problems.push('The subject is too small. It should fill about 86% of the picture.');
  r.numbers.colourMatch = alike(palette(img), approved); if (r.numbers.colourMatch < 0.65) problems.push('The colours are too far from the approved design.');
  r.frames = [crop(img, b.x, b.y, b.w, b.h)]; return r;
}
/** Packs 16 frames into one runtime sheet. */
export function pack(frames: Img[]) { const W = CELL * 4, d = Buffer.alloc(W * W * 4); frames.forEach((f, n) => { for (let y = 0; y < CELL; y++) f.d.copy(d, (((n >> 2) * CELL + y) * W + (n % 4) * CELL) * 4, y * CELL * 4, (y + 1) * CELL * 4); }); return toSharp({ d, w: W, h: W }); }
/** Moving preview on the reel colour. */
export function preview(frames: Img[], ms: number) { const d = Buffer.alloc(CELL * CELL * 4 * frames.length); frames.forEach((f, n) => { for (let i = 0; i < f.d.length; i += 4) { const a = f.d[i + 3] / 255, o = n * f.d.length + i; d[o] = f.d[i] * a + 0x31 * (1 - a); d[o + 1] = f.d[i + 1] * a + 0x18 * (1 - a); d[o + 2] = f.d[i + 2] * a + 0x77 * (1 - a); d[o + 3] = 255; } }); return sharp(d, { raw: { width: CELL, height: CELL * frames.length, channels: 4, pageHeight: CELL } }).gif({ delay: Math.max(20, Math.round(ms / frames.length)), loop: 0 }); }
