"""PNG renders of service_sets.py -> the site's WebP and share pictures.
    blender -b -P encode_services.py -- <render_dir>
"""
import bpy, shutil, sys
from pathlib import Path
import numpy as np
SRC = Path(sys.argv[-1]); SITE = Path(__file__).resolve().parents[2]; OUT = SITE / 'public/services'; OUT.mkdir(exist_ok=True)
s = bpy.context.scene; s.view_settings.view_transform = 'Standard'; r = s.render.image_settings
COVERS = {'build-done', 'reno-done', 'plan-cutaway', 'wardrobe-closed', 'office-done', 'extend-done', 'keys-dusk'}


def save(im, path, fmt, q):
    r.file_format = fmt; r.color_mode = 'RGB'; r.quality = q; im.save_render(str(path), scene=s)


for f in sorted(SRC.glob('*.png')):
    im = bpy.data.images.load(str(f)); save(im, OUT / f'{f.stem}.webp', 'WEBP', 80)
    if f.stem in COVERS:
        W, H = im.size
        a = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(H, W, 4)
        h = round(W * 630 / 1200); y = (H - h) // 2; crop = bpy.data.images.new('share', W, h); crop.pixels.foreach_set(a[y:y + h].ravel()); crop.scale(1200, 630); save(crop, OUT / f'{f.stem}-share.jpg', 'JPEG', 86)
        im.scale(960, round(960 * H / W)); save(im, OUT / f'{f.stem}-sm.webp', 'WEBP', 78)
    bpy.data.images.remove(im)
shutil.copy(SRC / 'shots.json', SITE / 'src/data/serviceShots.json')
print('ENCODED', sum(p.stat().st_size for p in OUT.iterdir()) // 1024, 'kB')
