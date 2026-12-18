"""Offline sprite extraction. Requires Pillow, NumPy and SciPy. Run from any directory."""
from pathlib import Path
import json, re
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / 'Resources'
CATEGORIES = ('swords','books','spells','heroes','monsters')
# Columns, rows, normalized artwork region; exclude known publication captions.
GRIDS = {
 ('books','Books 1'): (6,8,(.035,.04,.95,.91)),
 ('books','Books 2'): (6,3,(.02,.02,.98,.85)),
 ('books','Books 3'): (3,3,(.10,.12,.85,.85)),
 ('books','Books 4'): (3,3,(.10,.10,.85,.85)),
 ('books','Books 5'): (6,4,(0,0,1,1)),
 ('swords','Swords 2'): (8,2,(0,0,1,1)),
 ('swords','Swords 4'): (10,3,(0,.07,1,.82)),
 ('spells','download'): (12,6,(0,0,1,1)),
 ('spells','Potion Bottles _ Reference Images _ 4K, Lumière'): (8,4,(0,0,1,.92)),
 ('monsters','download (3)'): (5,6,(.05,0,.95,1)),
 ('monsters','download (2)'): (5,2,(0,0,1,1)),
}
def matte(rgb):
    a=np.asarray(rgb).astype(float)
    # Dominant quantized color estimates flat or gently varying backdrops.
    q=(a.astype(np.uint8)//16).reshape(-1,3)
    colors,counts=np.unique(q,axis=0,return_counts=True)
    dominant=colors[counts.argmax()]
    samples=a[np.all((a.astype(np.uint8)//16)==dominant,axis=2)]
    bg=np.median(samples,axis=0)
    distance=np.max(np.abs(a-bg),axis=2)
    near=distance<38
    labels,n=ndi.label(near)
    sizes=np.bincount(labels.ravel());sizes[0]=0
    background=sizes[labels]>max(30,a.shape[0]*a.shape[1]*.0005)
    foreground=~background
    foreground=ndi.binary_fill_holes(foreground)
    labels,n=ndi.label(foreground)
    sizes=np.bincount(labels.ravel());sizes[0]=0
    foreground=sizes[labels]>max(12,a.shape[0]*a.shape[1]*.00004)
    alpha=ndi.gaussian_filter(foreground.astype(float),.55)
    alpha[alpha<.03]=0;alpha[alpha>.97]=1
    return Image.fromarray(np.dstack((a.astype(np.uint8),(alpha*255).astype(np.uint8))))
def main():
    manifest={c:[] for c in CATEGORIES}
    for category in CATEGORIES:
        out=RES/'sprites'/category;out.mkdir(parents=True,exist_ok=True)
        sheets=RES/'transparent_sheets'/category;sheets.mkdir(parents=True,exist_ok=True)
        source=RES/category.title()
        for path in sorted(source.glob('*')):
            if path.suffix.lower() not in ('.jpg','.jpeg','.png','.webp'):continue
            rgb=Image.open(path).convert('RGB');w,h=rgb.size
            grid=GRIDS.get((category,path.stem));boxes=[]
            if grid:
                cols,rows,region=grid;x0,y0,x1,y1=region
                boxes=[tuple(map(round,((x0+(x1-x0)*c/cols)*w,(y0+(y1-y0)*r/rows)*h,(x0+(x1-x0)*(c+1)/cols)*w,(y0+(y1-y0)*(r+1)/rows)*h))) for r in range(rows) for c in range(cols)]
                sheet=Image.new('RGBA',rgb.size)
                for box in boxes:sheet.paste(matte(rgb.crop(box)),box[:2])
            else:
                sheet=matte(rgb)
                mask=np.asarray(sheet)[:,:,3]>100
                labels,n=ndi.label(ndi.binary_dilation(mask,iterations=2))
                for sl in ndi.find_objects(labels):
                    if sl is None:continue
                    ys,xs=sl;bw=xs.stop-xs.start;bh=ys.stop-ys.start
                    if bw*bh<w*h*.001 or bh<h*.06 or bw< w*.015:continue
                    boxes.append((xs.start,ys.start,xs.stop,ys.stop))
                boxes.sort(key=lambda b:(b[1]//max(1,h//12),b[0]))
                clean=Image.new('RGBA',rgb.size)
                for box in boxes:clean.paste(sheet.crop(box),box[:2])
                sheet=clean
            sheet.save(sheets/(path.stem+'.png'))
            slug=re.sub(r'[^a-z0-9]+','-',path.stem.lower()).strip('-')
            for i,box in enumerate(boxes):
                sprite=sheet.crop(box);bounds=sprite.getbbox()
                if not bounds:continue
                sprite=sprite.crop(bounds);side=max(sprite.size)+12
                padded=Image.new('RGBA',(side,side));padded.paste(sprite,((side-sprite.width)//2,(side-sprite.height)//2))
                ident=f'{category}-{slug}-{i+1:03d}';dest=out/(ident+'.png');padded.save(dest)
                manifest[category].append(dict(id=ident,name=f'{path.stem} {i+1}',path=dest.relative_to(ROOT).as_posix(),width=side,height=side))
    data=json.dumps(manifest,indent=2,ensure_ascii=False)
    (RES/'sprites/manifest.json').write_text(data,encoding='utf-8')
    (RES/'sprites/manifest.js').write_text('window.SPRITE_MANIFEST = '+data+';\n',encoding='utf-8')
    for category,items in manifest.items():
        for item in items:
            im=Image.open(ROOT/item['path']);assert im.mode=='RGBA' and im.getbbox() and im.getchannel('A').getextrema()[0]==0
        print(category,len(items))
if __name__=='__main__':main()
