"""Builds client/public/ui from the approved board. Needs Python with numpy, scipy, Pillow, fonttools and brotli.
   python scripts/ui/build.py            (run from Prototype)"""
import glob, os, shutil, subprocess, sys, tempfile
from PIL import Image
if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '..', '..'); out = os.path.join(root, 'client', 'public', 'ui'); tmp = tempfile.mkdtemp(); ttf = os.path.join(tmp, 'baloo.ttf')
    from fontTools.ttLib import TTFont
    f = TTFont(os.path.join(root, 'node_modules/@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2')); f.flavor = None; f.save(ttf)
    run = lambda *a: subprocess.Popen([sys.executable, os.path.join(here, a[0]), *a[1:]])
    ps = [run('board_cut.py', os.path.join(root, '..', 'Art', 'Bombay_Pop_B.png'), tmp), run('kit.py', tmp, ttf), run('backdrop.py', 'night', tmp), run('backdrop.py', 'party', tmp)]
    if any([p.wait() for p in ps]): sys.exit('A step failed.')
    cas = Image.open(os.path.join(root, '..', 'Art', 'masters', 'JH_SYM_CAS_STATIC.png')).convert('RGBA'); cas.resize((720, 720), Image.LANCZOS).save(os.path.join(tmp, 'cassette.png'))
    os.makedirs(out, exist_ok=True)
    for p in glob.glob(tmp + '/*.png'): Image.open(p).save(os.path.join(out, os.path.basename(p)[:-4] + '.webp'), quality=90, method=4)
    shutil.copy(tmp + '/letters.json', out); shutil.rmtree(tmp)
