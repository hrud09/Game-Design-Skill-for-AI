"""Cuts the cabinet, logo and spin button out of the approved Bombay Pop board. Symbols are never touched."""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

K = 2  # output pixels per board pixel
SPIN = (614, 877, 117)          # centre and outer radius of the spin button on the board
WINDOW = (93, 200, 913, 771)    # reel opening

def soft(mask, k=0.9): return np.clip(nd.gaussian_filter(mask.astype(float), k) * 2 - 0.75, 0, 1)
def disc(shape, x, y, r):
    Y, X = np.mgrid[:shape[0], :shape[1]]; return np.hypot(X - x, Y - y) <= r
def big(rgb, alpha):
    im = Image.fromarray(np.dstack([rgb, alpha * 255]).clip(0, 255).astype('uint8'), 'RGBA')
    # premultiply so edges never pick up the old backdrop
    a = np.asarray(im).astype(float); a[..., :3] *= a[..., 3:] / 255
    chans = [Image.fromarray(a[..., i].astype('float32')).resize((im.width * K, im.height * K), Image.LANCZOS) for i in range(4)]
    a = np.dstack([np.asarray(c) for c in chans]); al = a[..., 3:].clip(0, 255)
    rgb = np.where(al > 1, a[..., :3] * 255 / np.maximum(al, 1), 0).clip(0, 255)
    im = Image.fromarray(np.dstack([rgb, al]).astype('uint8'), 'RGBA')
    sh = im.convert('RGB').filter(ImageFilter.UnsharpMask(1.6, 70, 2)); sh.putalpha(im.getchannel('A')); return sh

def spin_face(rgb):
    """Redraws the yellow sunburst without the word, so the button can say Spin, Stop or Skip."""
    H, W = rgb.shape[:2]; Y, X = np.mgrid[:H, :W]; cx, cy = SPIN[0], SPIN[1] - 19; u, v = (X - cx) / 90.0, (Y - cy) / 79.0; r = np.hypot(u, v); a = np.arctan2(v, u)
    t = r.clip(0, 1)[..., None]; col = np.array([255, 226, 40]) * (1 - t ** 2) + np.array([255, 190, 4]) * t ** 3
    ray = np.clip((np.cos(a * 14) - 0.3) * 6, 0, 1) * np.clip((r - 0.3) * 4, 0, 1) * np.clip((0.93 - r) * 12, 0, 1)
    col = col + (np.array([255, 250, 176]) - col) * (ray * 0.78)[..., None]
    col = col + (np.array([255, 255, 226]) - col) * (np.exp(-(r / 0.36) ** 2) * 0.55)[..., None]
    sheen = np.clip(1 - np.hypot(u / 0.72, (v + 0.64) / 0.2), 0, 1) ** 0.6 * 0.42; col = col + (255 - col) * sheen[..., None]
    m = np.clip((1 - r) * 40, 0, 1)[..., None]; return rgb * (1 - m) + col * m

def cut(board, out):
    src = np.asarray(Image.open(board).convert('RGB')).astype(float)[:1000, :992]
    H, W = src.shape[:2]; val = src.max(2); red = src[..., 0]
    # ---- outside: dark backdrop reachable from the picture edge
    dark = (red < 62) & (val < 150)
    dark[930:, :] = (val[930:, :] < 90)
    seed = np.zeros_like(dark); seed[0, :] = seed[:900, 0] = seed[:900, -1] = True
    outside = nd.binary_propagation(seed & dark, mask=dark)
    solid = nd.binary_fill_holes(nd.binary_opening(~outside, iterations=2))
    lab, n = nd.label(solid); solid = lab == (1 + np.argmax(nd.sum(solid, lab, range(1, n + 1))))
    base = Image.new('1', (W, H)); ImageDraw.Draw(base).rounded_rectangle((8, 800, 981, 994), 10, fill=1)
    solid[950:] = np.asarray(base)[950:]; solid[995:] = False
    # ---- reel opening
    x0, y0, x1, y1 = WINDOW
    im = Image.new('1', (W, H)); ImageDraw.Draw(im).rounded_rectangle((x0, y0 - 60, x1, y1), 34, fill=1)
    hole = np.asarray(im).copy(); hole[:y0] = False
    nav = (red < 70) & (src[..., 1] < 70) & (val < 125)
    hole_top = nd.binary_propagation(hole & nav & (np.mgrid[:H, :W][0] < 232), mask=nav & (np.mgrid[:H, :W][0] > 168) & (np.mgrid[:H, :W][0] < 232) & (np.mgrid[:H, :W][1] > x0) & (np.mgrid[:H, :W][1] < x1))
    keep = np.zeros_like(hole)   # parts of the crest that hang into the opening
    crest = Image.new('1', (W, H)); ImageDraw.Draw(crest).polygon([(228, 180), (246, 200), (270, 209), (300, 211), (320, 207), (332, 196), (345, 199), (368, 195), (384, 186), (424, 171), (470, 190), (505, 208), (516, 218), (527, 208), (565, 189), (602, 171), (622, 180), (650, 190), (668, 191), (690, 204), (712, 203), (728, 191), (745, 204), (775, 204), (795, 190), (805, 170)], fill=1)
    keep = np.asarray(crest)
    hole = (hole & ~keep) | (hole_top & ~keep)
    sx, sy, sr = SPIN
    hole &= ~disc(hole.shape, sx, sy, sr)
    lab, n = nd.label(solid & ~hole); body = lab == (1 + np.argmax(nd.sum(solid & ~hole, lab, range(1, n + 1))))
    hole |= solid & ~body   # loose specks (a symbol's hair) are part of the opening
    full = soft(solid) * (1 - soft(hole))
    # ---- clean metal where the letters, buttons and numbers were: the live controls sit here
    rgb = src.copy()
    im = Image.new('L', (W, H)); ImageDraw.Draw(im).rounded_rectangle((250, 830, 472, 934), 50, fill=255)
    m = nd.gaussian_filter(np.asarray(im) / 255.0, 1.6)[..., None]
    Y = np.mgrid[:H, :W][0]; t = ((Y - 830) / 104).clip(0, 1)[..., None]
    rgb = rgb * (1 - m) + (np.array([178, 6, 78]) * (1 - t) + np.array([134, 2, 62]) * t) * m
    rgb = spin_face(rgb); big(rgb, full).save(out + '/cabinet.png')
    # ---- portrait cabinet: same frame closed along its lower tube, spin button removed
    tall = rgb.copy(); ys = slice(756, 812)
    tall[ys, 485:760] = np.repeat(rgb[ys, 478:485].mean(1, keepdims=True), 275, 1)
    im = Image.new('1', (W, H)); ImageDraw.Draw(im).rounded_rectangle((8, -90, 982, 801), 52, fill=1)
    im2 = Image.new('1', (W, H)); ImageDraw.Draw(im2).rounded_rectangle((x0, y0 - 60, x1, y1), 34, fill=1)
    h2 = np.asarray(im2).copy(); h2[:y0] = False; h2 = (h2 | hole_top) & ~keep; h2 |= solid & ~body & (np.mgrid[:H, :W][0] < 300)
    big(tall, soft(solid & np.asarray(im)) * (1 - soft(h2))).crop((0, 0, W * K, 806 * K)).save(out + '/cabinet_tall.png')
    # ---- logo on its own
    logo = Image.new('1', (W, H)); ImageDraw.Draw(logo).polygon([(218, 156), (219, 136), (226, 110), (241, 96), (246, 72), (262, 46), (290, 29), (330, 17), (372, 17), (392, 24), (396, 24), (424, 24), (424, 14), (436, 8), (449, 14), (452, 24), (466, 25), (478, 18), (492, 14), (500, 4), (517, 0), (533, 5), (541, 14), (556, 19), (562, 29), (582, 24), (584, 14), (596, 9), (608, 14), (612, 26), (630, 24), (652, 21), (700, 20), (738, 31), (762, 50), (773, 72), (781, 97), (801, 112), (806, 140), (804, 165), (795, 190), (775, 204), (745, 204), (728, 191), (712, 203), (690, 204), (668, 191), (650, 190), (622, 180), (602, 171), (565, 189), (527, 208), (516, 218), (505, 208), (470, 190), (424, 171), (384, 186), (368, 195), (345, 199), (332, 196), (320, 207), (300, 211), (270, 209), (246, 200), (226, 180)], fill=1)
    shape = np.asarray(logo) & solid; R, G, B = src[..., 0], src[..., 1], src[..., 2]; y, x = np.mgrid[:H, :W]
    pink = (R > 84) & (R - G > 62) & (B > 30) & (G < 150); tip = (x > 418) & (x < 612) & (y > 165) & (R > 60)
    low = nd.binary_fill_holes(nd.binary_opening(shape & (pink | tip | ((y < 112) & (x > 240) & (x < 775))), iterations=1)); lab, n = nd.label(low); low = lab == (1 + np.argmax(nd.sum(low, lab, range(1, n + 1))))
    a = soft(nd.binary_opening(low, iterations=2), 1.1)
    big(src, a).crop((214 * K, 0, 810 * K, 220 * K)).save(out + '/logo.png')
    # ---- spin button: ring from the board; the face is redrawn so the label can change
    box = (sx - 120, sy - 120, sx + 120, sy + 120)
    pad = np.pad(rgb, ((0, 20), (0, 0), (0, 0)), 'edge'); ring = disc(pad.shape[:2], sx, sy, sr)
    big(pad[box[1]:box[3], box[0]:box[2]], soft(ring, 1)[box[1]:box[3], box[0]:box[2]]).save(out + '/spin_ring.png')

if __name__ == '__main__': cut(sys.argv[1], sys.argv[2])
