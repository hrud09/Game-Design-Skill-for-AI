"""Renders the matching UI kit: shapes are lit as 3D relief so they share the cabinet's chrome, enamel and glass."""
import json, math, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd

SS = 2          # supersampling
PX = 2          # output pixels per CSS pixel
Z = SS * PX
def rgb(h): return np.array([h >> 16 & 255, h >> 8 & 255, h & 255], float)
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

class Art:
    """A picture built from lit layers. Coordinates are CSS pixels."""
    def __init__(s, w, h): s.w, s.h = w, h; s.c = np.zeros((int(h * Z), int(w * Z), 3)); s.a = np.zeros(s.c.shape[:2])
    def mask(s, draw):
        im = Image.new('L', (s.c.shape[1], s.c.shape[0])); draw(ImageDraw.Draw(im)); return np.asarray(im) / 255.0
    def rr(s, x0, y0, x1, y1, r): return s.mask(lambda d: d.rounded_rectangle((x0 * Z, y0 * Z, x1 * Z - 1, y1 * Z - 1), r * Z, fill=255))
    def dot(s, x, y, r): return s.mask(lambda d: d.ellipse(((x - r) * Z, (y - r) * Z, (x + r) * Z, (y + r) * Z), fill=255))
    def put(s, col, m):
        if np.ndim(col) == 1: col = np.broadcast_to(col, s.c.shape)
        m = m.clip(0, 1); a = m + s.a * (1 - m); s.c = np.where(a[..., None] > 1e-4, (col * m[..., None] + s.c * (s.a * (1 - m))[..., None]) / np.maximum(a, 1e-4)[..., None], 0); s.a = a
    def shadow(s, m, dy=3, blur=3, k=0.6, col=0x05010f): s.put(rgb(col), nd.shift(nd.gaussian_filter(m, blur * Z), (dy * Z, 0), order=1) * k)
    def glow(s, m, blur, col, k=0.8): s.put(rgb(col), nd.gaussian_filter(m, blur * Z) * k)
    def relief(s, m, r, flat=0.0):
        """Rounded edge of radius r (CSS px). Returns surface normals."""
        d = nd.distance_transform_edt(m > 0.5) / (r * Z); t = np.clip(d, 0, 1); h = np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1)) * r * Z * (1 - flat)
        h = nd.gaussian_filter(h, 0.55 * Z); gy, gx = np.gradient(h); n = np.sqrt(gx ** 2 + gy ** 2 + 1); return -gx / n, -gy / n, 1 / n
    def enamel(s, m, col, r, gloss=1.0, lo=None, shade=0.62, flat=0.0):
        nx, ny, nz = s.relief(m, r, flat); base = rgb(col); dark = rgb(lo) if lo is not None else base * 0.45
        up = np.clip(-ny * 0.75 - nx * 0.25, -1, 1); d = np.clip(0.5 + up * 0.62, 0, 1)[..., None]
        H = np.mgrid[:m.shape[0], :m.shape[1]][0]; ys = np.where(m.max(1) > 0.5)[0]; v = ((H - ys[0]) / max(1, ys[-1] - ys[0])).clip(0, 1)[..., None]
        c = base * 1.06 * (1 - 0.3 * v) + (base * 0.45 + dark * 0.55) * 0.3 * v; edge = np.clip(-up, 0, 1)[..., None] ** 0.8; c = c * (1 - edge * shade) + dark * edge * shade
        c = c + (255 - c) * (np.clip(up, 0, 1)[..., None] ** 1.6) * 0.34
        slope = 1 - nz; rim = np.exp(-((slope - 0.24) / 0.085) ** 2) * sm(0.28, 0.75, up / np.maximum(np.hypot(nx, ny), 1e-3)) * 0.95   # softbox streak
        kick = np.exp(-((slope - 0.42) / 0.1) ** 2) * sm(0.55, 0.95, -up / np.maximum(np.hypot(nx, ny), 1e-3)) * 0.3
        c = c + (255 - c) * (rim * gloss)[..., None]; c = c + (np.array([255, 140, 215]) - c) * (kick * gloss)[..., None]
        s.put(c.clip(0, 255), m)
    STOPS = [(-1, 0xffffff), (-0.72, 0xf4f8ff), (-0.5, 0xa9bbe8), (-0.3, 0x3b4880), (-0.12, 0x161a48), (0.0, 0x6d78b8), (0.1, 0xffffff), (0.3, 0xe6d3f4), (0.5, 0xb57fc0), (0.72, 0x4a2468), (1, 0xd58bd0)]
    def chrome(s, m, r):
        nx, ny, nz = s.relief(m, r); t = np.clip(ny * 1.05 + nx * 0.28, -1, 1); xs = [a for a, _ in s.STOPS]; c = np.dstack([np.interp(t, xs, [rgb(h)[i] for _, h in s.STOPS]) for i in range(3)])
        s.put(c, m)
    def ring(s, outer, inner, r): s.chrome(np.clip(outer - inner, 0, 1), r)
    def well(s, m, top=0x04061e, low=0x121a5c, blur=4):
        H = np.mgrid[:m.shape[0], :m.shape[1]][0]; ys = np.where(m.max(1) > 0.5)[0]; v = ((H - ys[0]) / max(1, ys[-1] - ys[0])).clip(0, 1)[..., None]
        c = rgb(top) * (1 - v) + rgb(low) * v; inner = nd.gaussian_filter(1 - m, blur * Z); c = c * (1 - 0.75 * np.clip(inner * 1.5, 0, 1))[..., None]; s.put(c, m)
    def image(s):
        a = np.dstack([s.c * s.a[..., None], s.a * 255]); H, W = a.shape[:2]; a = a.reshape(H // SS, SS, W // SS, SS, 4).mean((1, 3)); al = a[..., 3:]; c = np.where(al > 0.5, a[..., :3] * 255 / np.maximum(al, 0.5), 0)
        return Image.fromarray(np.dstack([c, al]).clip(0, 255).astype('uint8'), 'RGBA')

PINK, PINK_LO, GOLD, GOLD_LO, BLUE, BLUE_LO, CREAM = 0xe2106f, 0x5a0230, 0xffc814, 0xc45c00, 0x1188ee, 0x04247e, 0xfff0c8

def pill(col, lo, w=200, h=64):
    a = Art(w, h); o = a.rr(2, 1, w - 2, h - 5, (h - 6) / 2); a.shadow(o, 2.5, 1.6, 0.75); a.chrome(o, 4); b = a.rr(6, 5, w - 6, h - 9, (h - 14) / 2); a.put(rgb(0x16061f), a.rr(5, 4, w - 5, h - 8, (h - 12) / 2) * 0.8); a.enamel(b, col, 12, lo=lo); return a
def capsule(w=220, h=84):
    a = Art(w, h); o = a.rr(2, 1, w - 2, h - 5, (h - 6) / 2); a.shadow(o, 2.5, 1.6, 0.75); a.chrome(o, 5); a.put(rgb(0x2a0118), a.rr(7, 6, w - 7, h - 10, (h - 16) / 2)); a.enamel(a.rr(8, 7, w - 8, h - 11, (h - 18) / 2), 0xbe0b5b, 6, lo=0x4a0127, gloss=0.55); return a
def well(w=120, h=48, r=12):
    a = Art(w, h); o = a.rr(1, 1, w - 1, h - 1, r); i = a.rr(4, 4, w - 4, h - 4, r - 3); a.ring(o, i, 1.6); a.well(i); return a
def frame(w, h, r, t, fill=True):
    """Chrome, neon tube, chrome, then navy. Used for windows and cards."""
    a = Art(w, h); o = a.rr(2, 2, w - 2, h - 4, r); a.shadow(o, 2, 1.5, 0.7); q = [a.rr(2 + k, 2 + k, w - 2 - k, h - 4 - k, max(4, r - k)) for k in (0, 3.5, 3.5 + t, 6.5 + t)]
    a.ring(q[0], q[1], 1.9); tube = np.clip(q[1] - q[2], 0, 1); a.enamel(tube, 0xff1f8c, t / 2, lo=0x7a0346, gloss=1.15); a.ring(q[2], q[3], 1.6)
    if fill: a.well(q[3], 0x0a0c3a, 0x1a0e4e, 7)
    else: a.a *= 1 - q[3]   # the card colour shows through
    return a
def icon_mask(a, kind, cx, cy, s):
    f = lambda v: v * Z
    def line(d, pts, w): d.line([(f(cx + x * s), f(cy + y * s)) for x, y in pts], fill=255, width=int(f(w * s)), joint='curve'); [d.ellipse((f(cx + x * s - w * s / 2), f(cy + y * s - w * s / 2), f(cx + x * s + w * s / 2), f(cy + y * s + w * s / 2)), fill=255) for x, y in pts]
    def draw(d):
        if kind in ('minus', 'plus'): line(d, [(-0.72, 0), (0.72, 0)], 0.5)
        if kind == 'plus': line(d, [(0, -0.72), (0, 0.72)], 0.5)
        if kind == 'close': line(d, [(-0.6, -0.6), (0.6, 0.6)], 0.46); line(d, [(-0.6, 0.6), (0.6, -0.6)], 0.46)
        if kind == 'gear':
            for i in range(8): t = i * math.pi / 4; line(d, [(0.55 * math.cos(t), 0.55 * math.sin(t)), (0.86 * math.cos(t), 0.86 * math.sin(t))], 0.36)
            d.ellipse((f(cx - .72 * s), f(cy - .72 * s), f(cx + .72 * s), f(cy + .72 * s)), fill=255); d.ellipse((f(cx - .3 * s), f(cy - .3 * s), f(cx + .3 * s), f(cy + .3 * s)), fill=0)
        if kind == 'help': d.text((f(cx), f(cy + 0.08 * s)), '?', font=font(f(2.3 * s)), fill=255, anchor='mm', stroke_width=int(f(0.06 * s)), stroke_fill=255)
        if kind == 'test': line(d, [(-0.6, 0.65), (0.25, -0.2)], 0.42); d.ellipse((f(cx - .12 * s), f(cy - .95 * s), f(cx + .95 * s), f(cy + .12 * s)), fill=255); d.polygon([(f(cx + x * s), f(cy + y * s)) for x, y in [(.42, -.42), (.6, -1.1), (1.1, -.6)]], fill=0)
    return a.mask(draw)
def round_btn(kind, s=60, chrome=True, col=GOLD, lo=GOLD_LO, ink=PINK, ink_lo=PINK_LO):
    a = Art(s, s); c, r = s / 2, s / 2 - 4; o = a.dot(c, c - 1, r); a.shadow(o, 2.5, 1.6, 0.75)
    if chrome: a.chrome(o, 3.6); a.put(rgb(0x2a0118), a.dot(c, c - 1, r - 3.6)); r -= 4.4
    a.enamel(a.dot(c, c - 1, r), col, r * 0.42, lo=lo); m = icon_mask(a, kind, c, c - 1, r * 0.56); a.shadow(m, 1, 0.8, 0.5, 0x6a2400); a.enamel(m, ink, 3, lo=ink_lo, gloss=0.9); return a
def track(on, w=76, h=40):
    a = Art(w, h); o = a.rr(1, 1, w - 1, h - 2, h / 2 - 1.5); i = a.rr(4.5, 4.5, w - 4.5, h - 5.5, h / 2 - 5); a.ring(o, i, 1.8)
    if on: a.enamel(i, PINK, 6, lo=PINK_LO, gloss=0.5)
    else: a.well(i, 0x060724, 0x2a2f6c, 3)
    return a
def knob(s=34):
    a = Art(s, s); o = a.dot(s / 2, s / 2 - .5, s / 2 - 2); a.shadow(o, 1.2, 1, 0.7); a.enamel(o, GOLD, 8, lo=GOLD_LO); return a
def coin(s=64):
    a = Art(s, s); c = s / 2; o = a.dot(c, c - .5, c - 3); a.shadow(o, 1.5, 1.2, 0.6); a.enamel(o, 0xffb400, 5, lo=0x9a4700); a.enamel(a.dot(c, c - .5, c - 9), 0xe08600, 2, lo=0x7a3600, gloss=0.3); a.enamel(a.dot(c, c - .5, c - 11), 0xffcf2a, 4, lo=0xd07a00, gloss=0.5)
    m = a.mask(lambda d: d.text((c * Z, (c + 1) * Z), 'J', font=font(s * .62 * Z), fill=255, anchor='mm')); a.shadow(m, .8, .6, .6, 0x7a3600); a.enamel(m, 0xfff0a0, 3, lo=0xd88a00); return a

FONT = None
def font(size): return ImageFont.truetype(FONT, max(1, int(size)))
def puff(a, text, x, y, size, grow):
    """Baloo swollen into balloon lettering."""
    m = a.mask(lambda d: d.text((x * Z, y * Z), text, font=font(size * Z), fill=255, anchor='ms', stroke_width=int(grow * Z), stroke_fill=255)); return (nd.gaussian_filter(m, size * 0.018 * Z) > 0.5).astype(float)
def word(text, size, col, lo, grow):
    f = font(size * Z); w = sum(f.getlength(c) for c in text) / Z + len(text) * size * .05; a = Art(int(w + 24) // 2 * 2, int(size * 1.02) // 2 * 2); x = 12
    ms = []
    for c in text: cw = f.getlength(c) / Z + size * .05; ms.append(puff(a, c, x + cw / 2, size * .8, size, grow)); x += cw
    for m in ms: a.shadow(m, 2, 1.4, 0.55, 0x8a3a00)
    for m in ms: a.enamel(m, col, size * .18, lo=lo)
    return a
def glyph(job):
    ch, size, ttf = job; global FONT; FONT = ttf; cell = (int(size * 1.5) // 2 * 2,) * 2
    g = puff(Art(*cell), ch, cell[0] / 2, cell[1] * .735, size, size * .022); d = nd.distance_transform_edt(g < .5) / Z
    back = Art(*cell); grow = lambda k: np.clip(k - d, 0, 1 / Z) * Z
    drop = nd.shift(grow(size * .125), (size * .085 * Z, 0), order=1); mid = nd.shift(grow(size * .105), (size * .04 * Z, 0), order=1); top = grow(size * .085)
    back.shadow(drop, 3, 3, 0.55)
    for m, c, r, lo, gl in ((drop, 0x9c0450, 4, 0x3c0020, .45), (mid, 0xc80c62, 3, 0x5a0230, .7), (top, 0xee1a80, 4, 0x7a0342, 1)): back.enamel((m > .5) * m, c, r, lo=lo, gloss=gl)
    front = Art(*cell); front.shadow(g, 2, 1.6, .6, 0x4a0020); front.enamel(g, 0xffd00e, size * .2, lo=0xe86e00, shade=.85)
    return back.image(), front.image(), round(font(size * 8).getlength(ch) / 8 / size, 4)
def glyphs(out, chars, pool, ttf, size=112, keep=.75):
    """Each letter as two pictures: a pink stacked base and a golden balloon front."""
    done = list(pool.map(glyph, [(c, size, ttf) for c in chars])); cols = 9; cw = int(done[0][0].width * keep); sheet = Image.new('RGBA', (cols * cw, math.ceil(len(chars) / cols) * 2 * cw)); meta = {}
    for i, (b, f, adv) in enumerate(done):
        for k, im in enumerate((b, f)): sheet.paste(im.resize((cw, cw), Image.LANCZOS), (i % cols * cw, (i // cols * 2 + k) * cw))
        meta[chars[i]] = [i % cols, i // cols * 2, adv]
    sheet.save(out + '/letters.png'); json.dump({'cell': cw, 'size': size * PX * keep, 'chars': meta}, open(out + '/letters.json', 'w', encoding='utf-8'), ensure_ascii=False)
def part(job):
    global FONT; n, out, FONT = job; jobs()[n]().image().save(f'{out}/{n}.png')

def jobs():
    jobs = {'btn_gold': lambda: pill(GOLD, GOLD_LO), 'btn_pink': lambda: pill(PINK, PINK_LO), 'btn_blue': lambda: pill(BLUE, BLUE_LO), 'capsule': capsule, 'well': well, 'window': lambda: frame(260, 260, 40, 11), 'card': lambda: frame(200, 200, 26, 6, False),
            'toggle_on': lambda: track(True), 'toggle_off': lambda: track(False), 'toggle_knob': knob, 'coin': coin,
            'word_spin': lambda: word('SPIN', 60, PINK, PINK_LO, 2.2), 'word_stop': lambda: word('STOP', 60, PINK, PINK_LO, 2.2), 'word_skip': lambda: word('SKIP', 60, PINK, PINK_LO, 2.2)}
    for k in ('minus', 'plus'): jobs['round_' + k] = lambda k=k: round_btn(k, 60, False)
    for k in ('gear', 'help', 'test', 'close'): jobs['round_' + k] = lambda k=k: round_btn(k, 60, True, 0xd80f69, PINK_LO, GOLD, GOLD_LO)
    return jobs
if __name__ == '__main__':
    out, ttf = sys.argv[1:3]
    with ProcessPoolExecutor(4) as pool: list(pool.map(part, [(n, out, ttf) for n in jobs()])); glyphs(out, "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+×!,.'", pool, ttf)
