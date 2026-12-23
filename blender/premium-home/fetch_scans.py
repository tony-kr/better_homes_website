"""Fetch the CC0 Poly Haven sources used by realism.py into scans/<asset>/.

Every file is checked against the md5 published by the catalogue. The folder is
git-ignored; run this once before realism.py on a fresh checkout.

    python3 fetch_scans.py
"""
import hashlib, json, subprocess
from pathlib import Path

OUT = Path(__file__).resolve().parent / 'scans'
MODELS = ['modern_arm_chair_01', 'potted_plant_02', 'pachira_aquatica_01', 'shrub_02', 'shrub_04', 'ceramic_vase_01', 'wooden_bowl_01']
TEXTURES = ['walnut_veneer', 'rough_linen', 'poly_wool_herringbone', 'painted_plaster_wall']
HDRIS = ['qwantani_sunset']


def curl(url, *extra):
    return subprocess.run(['curl', '-sSfL', '-A', 'asset-browser/1.0', *extra, url], check=True, capture_output=True).stdout


def grab(entry, path):
    base = OUT.resolve()
    path = path.resolve()
    assert base in path.parents, path
    assert entry['url'].startswith('https://dl.polyhaven.org/'), entry['url']
    if not (path.exists() and hashlib.md5(path.read_bytes()).hexdigest() == entry['md5']):
        path.parent.mkdir(parents=True, exist_ok=True)
        curl(entry['url'], '-o', str(path))
        assert hashlib.md5(path.read_bytes()).hexdigest() == entry['md5'], f'checksum mismatch: {path}'
    print('ok', path.relative_to(base), entry['size'])


for name in MODELS + TEXTURES + HDRIS:
    files = json.loads(curl(f'https://api.polyhaven.com/files/{name}'))
    if name in MODELS:
        g = files['gltf']['1k']['gltf']
        grab(g, OUT / name / f'{name}.gltf')
        for rel, entry in g['include'].items():
            grab(entry, OUT / name / rel)
    elif name in TEXTURES:
        for kind, short in (('Diffuse', 'diff'), ('nor_gl', 'nor'), ('Rough', 'rough')):
            grab(files[kind]['2k']['jpg'], OUT / name / f'{short}.jpg')
    else:
        grab(files['hdri']['4k']['hdr'], OUT / name / f'{name}.hdr')
