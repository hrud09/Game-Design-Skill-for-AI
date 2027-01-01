// Cuts the source sheets in the Jhoomka folder into single transparent sprites.
// Background = light neutral pixels connected to the outside. A fresh white sticker edge is added afterwards.
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
const SRC = new URL('../../', import.meta.url), OUT = new URL('../client/public/art/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const path = (u: URL) => decodeURIComponent(u.pathname.replace(/^\/(\w:)/, '$1'));
const SIZE = 288, EDGE = 7;

type Img = { d: Buffer; w: number; h: number };
async function load(name: string): Promise<Img> {
  const { data, info } = await sharp(path(new URL(name, SRC))).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { d: data, w: info.width, h: info.height };
}
function crop(s: Img, x0: number, y0: number, w: number, h: number): Img {
  const d = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x0 + x, Y = y0 + y;
    if (X >= 0 && Y >= 0 && X < s.w && Y < s.h) s.d.copy(d, (y * w + x) * 4, (Y * s.w + X) * 4, (Y * s.w + X) * 4 + 4);
  }
  return { d, w, h };
}
/** Foreground mask: everything a flood fill from the border cannot reach. */
function mask({ d, w, h }: Img, light: number): Uint8Array {
  const bg = new Uint8Array(w * h), stack: number[] = [];
  const isBg = (i: number) => {
    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
    return d[i * 4 + 3] < 128 || (Math.min(r, g, b) > light && Math.max(r, g, b) - Math.min(r, g, b) < 14);
  };
  const push = (x: number, y: number) => {
    const i = y * w + x;
    if (x >= 0 && y >= 0 && x < w && y < h && !bg[i] && isBg(i)) { bg[i] = 1; stack.push(i); }
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (stack.length) { const i = stack.pop()!, x = i % w, y = (i / w) | 0; push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1); }
  return bg.map(v => 1 - v);
}
function parts(m: Uint8Array, w: number, h: number) {
  const id = new Int32Array(w * h), out: { id: number; n: number; x0: number; y0: number; x1: number; y1: number }[] = [];
  for (let s = 0; s < m.length; s++) if (m[s] && !id[s]) {
    const p = { id: out.length + 1, n: 0, x0: w, y0: h, x1: 0, y1: 0 }, st = [s]; id[s] = p.id;
    while (st.length) {
      const i = st.pop()!, x = i % w, y = (i / w) | 0; p.n++;
      p.x0 = Math.min(p.x0, x); p.x1 = Math.max(p.x1, x); p.y0 = Math.min(p.y0, y); p.y1 = Math.max(p.y1, y);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy, j = Y * w + X;
        if (X >= 0 && Y >= 0 && X < w && Y < h && m[j] && !id[j]) { id[j] = p.id; st.push(j); }
      }
    }
    out.push(p);
  }
  return { id, list: out.sort((a, b) => b.n - a.n) };
}
/** Keep the main shape and its satellites, add a white sticker edge, save. */
async function sticker(src: Img, m: Uint8Array, name: string, pose = false) {
  const { w, h } = src, pad = EDGE + 3, W = w + pad * 2, H = h + pad * 2;
  const solid = Buffer.alloc(W * H);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) solid[(y + pad) * W + x + pad] = m[y * w + x] ? 255 : 0;
  const ring = Buffer.alloc(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (solid[y * W + x])
    for (let dy = -EDGE; dy <= EDGE; dy++) for (let dx = -EDGE; dx <= EDGE; dx++)
      if (dx * dx + dy * dy <= EDGE * EDGE) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) ring[Y * W + X] = 255; }
  const soft = (b: Buffer, s: number) => sharp(b, { raw: { width: W, height: H, channels: 1 } }).blur(s).toColourspace('b-w').raw().toBuffer();
  const [A, B] = await Promise.all([soft(ring, 1), soft(solid, 0.7)]);
  const o = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, sx = x - pad, sy = y - pad, inside = sx >= 0 && sy >= 0 && sx < w && sy < h, j = (sy * w + sx) * 4, t = inside ? B[i] / 255 : 0;
    for (let c = 0; c < 3; c++) o[i * 4 + c] = Math.round(255 * (1 - t) + (inside ? src.d[j + c] : 0) * t);
    o[i * 4 + 3] = A[i];
  }
  const img = sharp(o, { raw: { width: W, height: H, channels: 4 } });
  const cut = await img.png().toBuffer();
  const save = (s: ReturnType<typeof sharp>, n: string) => s.webp({ quality: 86, alphaQuality: 92 }).toFile(path(new URL(n + '.webp', OUT)));
  // Poses keep their place in the cell, so swapping expressions never makes the head jump.
  if (pose) { await save(sharp(cut).resize(320, 320, { fit: 'fill' }), name); return; }
  const still = await sharp(cut).trim({ threshold: 1 }).resize(SIZE, SIZE, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } }).png().toBuffer();
  await save(sharp(still), name);
  const smear = await sharp(still).resize(SIZE, 9, { fit: 'fill', kernel: 'cubic' }).png().toBuffer();
  await save(sharp(smear).resize(144, 176, { fit: 'fill', kernel: 'cubic' }), name + '-blur');
}

const SYMBOLS = [['CUR', 'HER', 'FAT', 'MOT', 'FLO'], ['A', 'K', 'Q', 'J', 'SCAT'], ['WILD', 'ROS', 'CAS', 'PHO', 'CAR']];
{
  const s = await load('file_0000000029a49211b7e8c2331b895141.png'), m = mask(s, 200), { id, list } = parts(m, s.w, s.h);
  const main = list.slice(0, 15);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    const inCell = (p: (typeof main)[0]) => ((p.y0 + p.y1) / 2 / (s.h / 3) | 0) === r && ((p.x0 + p.x1) / 2 / (s.w / 5) | 0) === c;
    const p = main.find(inCell); if (!p) throw new Error('symbol not found ' + SYMBOLS[r][c]);
    const near = new Set(list.filter(q => q === p || (q.n > 12 && q.y1 - q.y0 < 60 && !main.includes(q) && q.x0 >= p.x0 - 12 && q.x1 <= p.x1 + 12 && q.y0 >= p.y0 - 12 && q.y1 <= p.y1 + 12)).map(q => q.id));
    const x0 = Math.max(0, p.x0 - 12), y0 = Math.max(0, p.y0 - 12), w = Math.min(s.w, p.x1 + 13) - x0, h = Math.min(s.h, p.y1 + 13) - y0;
    const sub = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) sub[y * w + x] = near.has(id[(y + y0) * s.w + x + x0]) ? 1 : 0;
    await sticker(crop(s, x0, y0, w, h), sub, SYMBOLS[r][c]);
  }
}
// Reaction poses from the 4 x 4 expression sheets (cell numbers count from 0).
const MEN = ['calm', 'glance', 'wow', 'wink', 'happy', 'laugh', 'smug', 'yes', 'think', 'shock', 'grump', 'sad', 'gasp', 'stern', 'rest', 'cool'];
const SHEETS: [string, string, number, string[]][] = [
  ['HER', 'file_00000000abf0921191cd20f4c79ace5b.png', 205, ['calm', 'glance', 'think', 'wink', 'happy', 'laugh', 'smug', 'yes', 'bliss', 'cool', 'grump', 'wow', 'shock', 'sad', 'rest', 'calm2']],
  ['FLO', 'file_000000008d9892119fdd59454b573092.png', 226, MEN],
  ['CUR', 'file_00000000ed9c9211876db8dab11a1ad7.png', 226, ['cool', 'calm', 'glance', 'wink', 'happy', 'laugh', 'smug', 'yes', 'bliss', 'calm2', 'think', 'sad', 'wow', 'grump', 'rest', 'cool2']],
  ['FAT', 'file_0000000005909211aff08f10d5e79c4a.png', 226, MEN],
  ['MOT', 'file_000000003dfc92118d89e8125e462c9c.png', 226, MEN],
];
for (const [who, file, light, names] of SHEETS) {
  const s = await load(file), cw = s.w / 4, ch = s.h / 4;
  await Promise.all(names.map(async (pose, n) => {
    const c = crop(s, Math.round((n % 4) * cw), Math.round((n >> 2) * ch), Math.floor(cw), Math.floor(ch));
    const m = mask(c, light), { id, list } = parts(m, c.w, c.h), keep = new Set(list.filter((p, i) => i === 0 || (p.n > 120 && p.x0 > 2 && p.y0 > 3 && p.y1 < c.h - 4)).map(p => p.id));
    await sticker(c, Uint8Array.from(id, v => (v && keep.has(v) ? 1 : 0)), `${who}-${pose}`, true);
  }));
}
console.log('art written');
