"""Paints the cinema street behind the cabinet: an out-of-focus neon night, so the sharp cabinet stays in front."""
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
W, H, G = 2400, 1350, 1120   # size and ground line
def rgb(h): return np.array([h >> 16 & 255, h >> 8 & 255, h & 255], float)
def tup(h): return (h >> 16 & 255, h >> 8 & 255, h & 255)
def ramp(stops):
    y = np.linspace(0, 1, H); return np.repeat(np.stack([np.interp(y, [s for s, _ in stops], [rgb(c)[i] for _, c in stops]) for i in range(3)], -1)[:, None], W, 1)
def blur(a, s): return nd.gaussian_filter(a, (s, s, 0))
def sm(r): return np.clip((r - 90) / 420, 0, 1)
def screen(a, b): return 255 - (255 - a) * (255 - b.clip(0, 255)) / 255
LOOK = {
 'night': dict(seed=11, sky=[(0, 0x05062a), (.34, 0x190a55), (.62, 0x5c1287), (.83, 0xd92a86), (1, 0xff8a4a)], far=0x3c0f6e, near=[0x1a0b48, 0x260b50, 0x140a40], neon=[0xff2f9a, 0x22c8f0, 0xffc22e, 0xff6a3c], key=0xff3fa8, rays=0xff7ac8),
 'party': dict(seed=11, sky=[(0, 0x1c0450), (.34, 0x5a0a86), (.62, 0xc81886), (.83, 0xff6a3a), (1, 0xffd24a)], far=0x7a1278, near=[0x3c0a5c, 0x4c0c5e, 0x300a54], neon=[0xffd23a, 0x2fe0e8, 0xff4fb0, 0xfff0a0], key=0xffb02e, rays=0xffe27a)}
def paint(name, out):
    L = LOOK[name]; R = random.Random(L['seed']); a = ramp([(s * G / H, c) for s, c in L['sky']])
    Y, X = np.mgrid[:H, :W]; cx, cy = W / 2, G * .56; an = np.arctan2(Y - cy, X - cx); r = np.hypot(X - cx, (Y - cy))
    ray = np.clip(np.cos(an * 18) * 2.2 + .2, 0, 1) * np.exp(-r / 1000) * sm(r); a = screen(a, (rgb(L['rays']) * .26)[None, None] * ray[..., None])
    far = Image.new('L', (W, H)); d = ImageDraw.Draw(far); x = -40
    while x < W:
        w, h = R.randint(90, 190), R.randint(250, 470); d.rectangle((x, G - h, x + w, G), fill=255); k = R.random()
        if k < .35: d.ellipse((x + w * .15, G - h - w * .38, x + w * .85, G - h + w * .32), fill=255); d.rectangle((x + w / 2 - 3, G - h - w * .7, x + w / 2 + 3, G - h), fill=255)
        elif k < .6: d.rectangle((x + w * .3, G - h - 60, x + w * .7, G - h), fill=255)
        x += int(w * .86)
    m = nd.gaussian_filter(np.asarray(far) / 255., 7)[..., None]; a = a * (1 - m * .72) + rgb(L['far']) * m * .72
    # nearer street: dark fronts, lit windows, neon outlines
    st = Image.new('RGB', (W, H)); al = Image.new('L', (W, H)); lights = Image.new('RGB', (W, H)); ds, da, dl = ImageDraw.Draw(st), ImageDraw.Draw(al), ImageDraw.Draw(lights); x = -60; i = 0
    while x < W:
        mid = abs(x + 110 - W / 2) / (W / 2); w = R.randint(190, 290); h = int(210 + 430 * mid ** 1.1 + R.randint(-40, 60)); y = G - h; n = tup(L['neon'][i % 4]); n2 = tup(L['neon'][(i + 1) % 4])
        ds.rectangle((x, y, x + w, G), fill=tup(L['near'][i % 3])); da.rectangle((x, y, x + w, G), fill=255)
        if i % 3 == 0:   # picture-house front with stepped neon arches
            da.pieslice((x + 10, y - 90, x + w - 10, y + 110), 180, 360, fill=255); ds.pieslice((x + 10, y - 90, x + w - 10, y + 110), 180, 360, fill=tup(L['near'][i % 3]))
            for k in range(3): dl.arc((x + 18 + k * 20, y - 82 + k * 20, x + w - 18 - k * 20, y + 110), 180, 360, fill=n if k % 2 == 0 else n2, width=7)
        else: dl.line((x + 8, y + 6, x + w - 8, y + 6), fill=n, width=8)
        for wy in range(y + 60, G - 170, 74):
            for wx in range(x + 34, x + w - 50, 62):
                if R.random() < .62: dl.rounded_rectangle((wx, wy, wx + 30, wy + 44), 12, fill=R.choice([(255, 190, 90), (255, 214, 140), (255, 120, 150), (150, 90, 200)]))
        if R.random() < .75: dl.rounded_rectangle((x + w - 30, y + 50, x + w - 6, y + 50 + R.randint(120, 220)), 8, fill=n2)
        dl.rounded_rectangle((x + 12, G - 128, x + w - 12, G - 92), 10, fill=n)
        for k in range(x + 20, x + w - 20, 24): dl.ellipse((k, G - 84, k + 11, G - 73), fill=(255, 236, 180))
        dl.rectangle((x + 26, G - 62, x + w - 26, G - 6), fill=tuple(int(c * .55) for c in (255, 170, 90)))
        x += w + 6; i += 1
    m = nd.gaussian_filter(np.asarray(al) / 255., 10)[..., None]; s = blur(np.asarray(st).astype(float), 10); a = a * (1 - m) + s * m
    li = np.asarray(lights).astype(float); a = screen(a, blur(li, 10) * .95); a = screen(a, blur(li, 26) * 1.15); a = screen(a, blur(li, 90) * .9)
    # lens bokeh
    bo = np.zeros((H, W, 3))
    for _ in range(60):
        rr = R.uniform(14, 58); bx = R.uniform(0, W); by = G - abs(R.gauss(0, 1)) * 420 - 20; col = rgb(R.choice(L['neon'] + [0xffe2a0])); x0, x1, y0, y1 = int(max(0, bx - rr - 2)), int(min(W, bx + rr + 2)), int(max(0, by - rr - 2)), int(min(G, by + rr + 2))
        if x1 <= x0 or y1 <= y0: continue
        yy, xx = np.mgrid[y0:y1, x0:x1]; q = np.hypot(xx - bx, yy - by) / rr; bo[y0:y1, x0:x1] += col * ((np.clip((1 - q) * rr / 7, 0, 1) * (.2 + .05 * np.clip((q - .6) * 3, 0, 1))) * R.uniform(.5, 1))[..., None]
    a = screen(a, bo)
    # wet mirror floor
    f = H - G; ref = a[G - 1:G - 1 - f * 2:-2][:f]; ref = nd.gaussian_filter(ref, (16, 7, 0)); k = np.linspace(.62, .12, f)[:, None, None]; a[G:] = ref * k + rgb(0x0a0630) * (1 - k); a[G - 2:G + 3] = a[G - 2:G + 3] * .5 + rgb(L['key']) * .5
    glow = np.exp(-(((X - cx) / 800) ** 2 + ((Y - G * .55) / 560) ** 2)); a = screen(a, (rgb(L['key']) * .30)[None, None] * glow[..., None])
    vig = 1 - .5 * np.clip(np.hypot((X - cx) / (W * .62), (Y - H * .55) / (H * .72)) - .45, 0, 1) ** 1.3; top = .62 + .38 * np.clip(Y / 330, 0, 1); a = a * (vig * top)[..., None]
    a += np.random.default_rng(3).normal(0, 1.3, (H, W, 1))   # stops banding
    Image.fromarray(a.clip(0, 255).astype('uint8')).save(f'{out}/backdrop_{name}.png')
if __name__ == '__main__': paint(sys.argv[1], sys.argv[2])
