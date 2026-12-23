"""Bake realistic-home.blend for the website, one lightmap and one reflection
capture per room.

The first release stretched a single 8-bit lightmap over the whole house and
reflected the outdoor sky off every surface, indoors included; both gave the
rooms away as 3D. Here each zone owns an atlas (highlights kept up to
`peak`x white) and, for reflections, a panorama taken from inside it.

    blender -b -P bake_rooms.py              # SAMPLES=256 SCALE=1 by default
    SAMPLES=16 SCALE=.25 blender -b -P ...   # quick look

Writes public/models/home.glb, public/light/*.webp and src/data/houseLight.json.
"""
import bpy, bmesh, json, math, os
import numpy as np
from pathlib import Path
from mathutils import Vector, Matrix

R = Path(__file__).resolve().parent
import sys; sys.path.insert(0, str(R))
from atlas_denoise import denoise
ROOT = R.parents[1]
# Everything lands in runtime/stage and is copied over by publish_bake.sh once
# complete, so the site never sees half a bake
STAGE = R / 'runtime/stage'
LIGHT = STAGE / 'light'; LIGHT.mkdir(parents=True, exist_ok=True); (STAGE / 'models').mkdir(exist_ok=True)
SAMPLES = int(os.environ.get('SAMPLES', 256))
SCALE = float(os.environ.get('SCALE', 1))
PEAK = 10.0
PROBE_PEAK = 12.0
SKY_PEAK = 4.0
# zone: atlas size, interior box (min, max), where its reflections are seen from
ZONES = {
    'living': (4096, (0.1, 0.1, 0), (11.91, 5.91, 3.1), (6.3, 2.3, 1.45)),
    'kitchen': (3072, (12.09, 0.1, 0), (16.91, 5.91, 3.1), (13.0, 4.6, 1.5)),
    'bedroom': (3072, (12.09, 8.09, 0), (16.91, 13.53, 3.1), (13.6, 9.7, 1.5)),
    'gallery': (2048, (0.1, 6.09, 0), (19.9, 7.91, 3.1), (4.5, 7.0, 1.5)),
    'rest': (1024, (0.1, 8.09, 0), (11.91, 13.9, 3.1), (7.0, 10.4, 1.5)),
    'outside': (3072, (-9, -8, 0), (29, -0.1, 30), (5.5, -2.6, 1.5)),
}


def zone_of(c, n):
    x, y, z = c.x + n.x * .03, c.y + n.y * .03, c.z + n.z * .03
    if not (0 < x < 20 and 0 < y < 14 and -.05 < z < 3.12):
        return 'outside'
    if y < 6:
        return 'living' if x < 12 else 'kitchen' if x < 17 else 'rest'
    if y < 8:
        return 'gallery'
    return 'bedroom' if 12 < x < 17 else 'rest'


bpy.ops.wm.open_mainfile(filepath=str(R / 'realistic-home.blend'))
s = bpy.context.scene
p = bpy.context.preferences.addons['cycles'].preferences
p.compute_device_type = 'METAL'; p.get_devices()
for d in p.devices: d.use = d.type != 'CPU'
s.render.engine = 'CYCLES'; s.cycles.device = 'GPU'
s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'
s.cycles.sample_clamp_indirect = 8


def log(*a): print('BAKE', *a, flush=True)


def only(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o


def write(arr, path, quality=92):
    """arr: linear float HxWx3 in 0..1, stored through the sRGB curve."""
    a = np.clip(arr, 0, 1)
    a = np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)
    a += (np.random.default_rng(1).random(a.shape) - .5) / 255      # hides banding
    h, w = a.shape[:2]
    im = bpy.data.images.new('tmp', w, h, alpha=False); im.colorspace_settings.name = 'Non-Color'
    im.pixels.foreach_set(np.dstack([np.clip(a, 0, 1), np.ones((h, w))]).astype(np.float32).ravel())
    im.filepath_raw = str(path); im.file_format = 'WEBP'; im.save(quality=quality); bpy.data.images.remove(im)
    log('wrote', path.name, os.path.getsize(path))


# ------------------------------------------------------------- reflections
def resample(faces, w):
    """Six 90 degree views (Blender axes) to the equirect three.js expects."""
    h = w // 2; n = next(iter(faces.values())).shape[0]
    u = (np.arange(w) + .5) / w; v = (np.arange(h) + .5) / h
    phi = (u - .5) * 2 * np.pi; th = (v - .5) * np.pi
    y3 = np.sin(th)[:, None] * np.ones((1, w)); c = np.cos(th)[:, None]
    x3, z3 = c * np.cos(phi)[None], c * np.sin(phi)[None]     # u = atan2(z, x)
    d = np.dstack([x3, -z3, y3])                              # three -> Blender
    out = np.zeros((h, w, 3), np.float32); best = np.full((h, w), -1.)
    for (f, up), img in faces.items():
        f, up = np.array(f, float), np.array(up, float); r = np.cross(f, up)
        k = d @ f; m = k > best
        a, b = (d @ r) / np.maximum(k, 1e-6), (d @ up) / np.maximum(k, 1e-6)
        i = np.clip(((a + 1) / 2 * n).astype(int), 0, n - 1); j = np.clip(((b + 1) / 2 * n).astype(int), 0, n - 1)
        out[m] = img[j, i][m]; best = np.maximum(best, k)
    return out


def probe(name, at, size=640, width=1024, peak=PROBE_PEAK, path=None, quality=90):
    cam = s.camera; cam.data.type = 'PERSP'; cam.data.sensor_fit = 'HORIZONTAL'; cam.data.angle = math.pi / 2; cam.data.clip_start = .02
    s.render.resolution_x = s.render.resolution_y = size; s.render.resolution_percentage = 100
    s.cycles.samples = max(16, SAMPLES // 3)
    s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'
    faces = {}
    for f, up in (((1, 0, 0), (0, 0, 1)), ((-1, 0, 0), (0, 0, 1)), ((0, 1, 0), (0, 0, 1)), ((0, -1, 0), (0, 0, 1)), ((0, 0, 1), (0, -1, 0)), ((0, 0, -1), (0, 1, 0))):
        F, U = Vector(f), Vector(up); X = F.cross(U)
        cam.matrix_world = Matrix.Translation(at) @ Matrix((X, U, -F)).transposed().to_4x4()
        s.render.filepath = str(R / 'runtime/probe.exr'); bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(s.render.filepath, check_existing=False)
        a = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
        faces[(f, up)] = a.reshape(size, size, 4)[..., :3]
    write(resample(faces, width) / peak, LIGHT / (path or f'{name}-probe.webp'), quality)


for name, (_, _, _, at) in ZONES.items():
    if name != 'rest': probe(name, at)

# The sky on its own, turned the way the bake sees it, as the live backdrop
hidden = [o for o in s.objects if o.type in ('MESH', 'CURVE') and not o.hide_render]
for o in hidden: o.hide_render = True
keep = s.cycles.use_denoising; s.cycles.use_denoising = False
probe('sky', (6, 3, 1.6), 1440, 4096, SKY_PEAK, 'sky.webp', 88)
probe('sky', (6, 3, 1.6), 720, 2048, SKY_PEAK, 'sky-mobile.webp', 84)
s.cycles.use_denoising = keep
for o in hidden: o.hide_render = False

# ------------------------------------------------ one mesh per zone and kind
for m in bpy.data.materials:                 # bind textures to UV0 by name
    if not m.use_nodes: continue
    nt = m.node_tree; uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'UVMap'
    for n in nt.nodes:
        if n.type == 'TEX_IMAGE' and not n.inputs['Vector'].is_linked: nt.links.new(uv.outputs[0], n.inputs['Vector'])
bpy.ops.object.select_all(action='DESELECT')
for o in list(s.objects):
    if o.type in ('MESH', 'CURVE'):
        if o.hide_render: bpy.data.objects.remove(o, do_unlink=True); continue
        o.hide_set(False); o.select_set(True); bpy.context.view_layer.objects.active = o
for o in s.objects:            # back rooms and floor planks do without soft edges
    if o.type == 'MESH' and (o.name.startswith('Private wing oak') or zone_of(sum((o.matrix_world @ Vector(c) for c in o.bound_box), Vector()) / 8, Vector()) == 'rest'):
        for md in [m for m in o.modifiers if m.type == 'BEVEL']: o.modifiers.remove(md)
bpy.ops.object.make_single_user(object=True, obdata=True)
bpy.ops.object.convert(target='MESH')
LEAF = ('Leaves', 'Bark', 'Dried stem', 'Olive leaf', 'Fig leaf')
kinds = {'solid': [], 'glass': [], 'leaf': []}
for o in list(s.objects):
    if o.type != 'MESH': continue
    if not o.data.polygons: bpy.data.objects.remove(o, do_unlink=True); continue
    if not o.data.uv_layers: o.data.uv_layers.new(name='UVMap')
    keep = o.data.uv_layers.active
    for l in [l.name for l in o.data.uv_layers if l.name != keep.name]: o.data.uv_layers.remove(o.data.uv_layers[l])
    o.data.uv_layers[0].name = 'UVMap'
    for c in list(o.data.color_attributes): o.data.color_attributes.remove(c)
    ms = [m for m in o.data.materials if m]
    if any(m.name in ('Glass', 'Water') or 'Water' in m.name for m in ms): kinds['glass'].append(o)
    elif ms and all(m.get('foliage') or m.name in LEAF or 'bark' in m.name for m in ms): kinds['leaf'].append(o)
    else: kinds['solid'].append(o)


def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join()
    o = bpy.context.object; o.name = o.data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o


solid, leaf = join(kinds['solid'], 'solid'), join(kinds['leaf'], 'leaf')
glass = [o for o in kinds['glass'] if not any('Water' in m.name for m in o.data.materials)]
water = [o for o in kinds['glass'] if o not in glass]
glass = join(glass, 'Glass'); water = join(water, 'Water') if water else None

bm = bmesh.new(); bm.from_mesh(solid.data)
for co, no in (((0, 0, 0), (0, 1, 0)), ((0, 6, 0), (0, 1, 0)), ((0, 8, 0), (0, 1, 0)), ((0, 14, 0), (0, 1, 0)), ((0, 0, 0), (1, 0, 0)), ((12, 0, 0), (1, 0, 0)), ((17, 0, 0), (1, 0, 0)), ((20, 0, 0), (1, 0, 0))):
    # only cut faces wide enough to belong to two rooms
    big = [f for f in bm.faces if min((v.co - Vector(co)).dot(Vector(no)) for v in f.verts) < -.12 and max((v.co - Vector(co)).dot(Vector(no)) for v in f.verts) > .12]
    geom = list({e for f in big for e in f.edges} | {v for f in big for v in f.verts}) + big
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no)
bm.to_mesh(solid.data); bm.free()


def split(o, prefix):
    names = list(ZONES); me = o.data
    tag = np.array([names.index(zone_of(f.center, f.normal)) for f in me.polygons])
    out = {}
    for i, z in enumerate(names):
        if not (tag == i).any(): continue
        c = o.copy(); c.data = me.copy(); c.name = c.data.name = f'{prefix}_{z}'; s.collection.objects.link(c)
        b = bmesh.new(); b.from_mesh(c.data); b.faces.ensure_lookup_table()
        bmesh.ops.delete(b, geom=[b.faces[k] for k in np.nonzero(tag != i)[0]], context='FACES'); b.to_mesh(c.data); b.free()
        only(c); bpy.ops.object.material_slot_remove_unused()
        out[z] = c
    bpy.data.objects.remove(o, do_unlink=True)
    return out


rooms, leaves = split(solid, 'Room'), split(leaf, 'Leaf')
log('triangles', {o.name: sum(len(f.vertices) - 2 for f in o.data.polygons) for o in [*rooms.values(), *leaves.values(), glass]})

# ------------------------------------------------------------------ bakes
s.cycles.samples = SAMPLES
s.render.image_settings.file_format = 'PNG'
bk = s.render.bake; bk.use_pass_direct = bk.use_pass_indirect = True; bk.use_pass_color = False; bk.margin = 16
data = {'peak': PEAK, 'probePeak': PROBE_PEAK, 'skyPeak': SKY_PEAK, 'exposure': round(2 ** s.view_settings.exposure, 3), 'model': '/models/home.glb', 'leaves': '/models/home-leaves.glb', 'zones': {}}
three = lambda v: [round(v[0], 3), round(v[2], 3), round(-v[1], 3)]
for z, o in rooms.items():
    size = int(ZONES[z][0] * SCALE); only(o)
    uv = o.data.uv_layers.new(name='LightmapUV'); o.data.uv_layers.active = uv
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.0012, area_weight=.2, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    im = bpy.data.images.new(f'light-{z}', size, size, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    for m in o.data.materials:
        n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; n.name = 'BAKE'; m.node_tree.nodes.active = n
    bpy.ops.object.bake(type='DIFFUSE', uv_layer='LightmapUV')
    a = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(size, size, 4)[..., :3]
    lit = a[a.sum(-1) > 1e-4]
    log(z, 'light p5/50/95/99.5', [round(float(q), 3) for q in np.percentile(lit.max(-1), [5, 50, 95, 99.5])], 'coverage', round(len(lit) / size / size, 2))
    a = denoise(a)
    write(a / PEAK, LIGHT / f'{z}.webp', 90)
    half = a[:size // 2 * 2, :size // 2 * 2].reshape(size // 2, 2, size // 2, 2, 3).mean((1, 3))
    write(half / PEAK, LIGHT / f'{z}-mobile.webp', 86)
    for m in o.data.materials: m.node_tree.nodes.remove(m.node_tree.nodes['BAKE'])
    bpy.data.images.remove(im)
    o.data.uv_layers.active = o.data.uv_layers['UVMap']; o.data.uv_layers['UVMap'].active_render = True
    _, lo, hi, at = ZONES[z]
    data['zones'][z] = {'min': [three(lo)[0], three(lo)[1], three(hi)[2]], 'max': [three(hi)[0], three(hi)[1], three(lo)[2]], 'probe': three(at)}
# Leaves carry their light per vertex: thousands of slivers would waste an atlas
bk.target = 'VERTEX_COLORS'
for z, o in leaves.items():
    only(o); c = o.data.color_attributes.new('Light', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = c
    bpy.ops.object.bake(type='DIFFUSE')
    a = np.empty(len(c.data) * 4, np.float32); c.data.foreach_get('color', a); a = a.reshape(-1, 4)
    lum = a[:, :3].mean(); a[:, :3] = np.clip((a[:, :3] * .85 + lum * .15) / PEAK, 0, 1); a[:, 3] = 1
    c.data.foreach_set('color', a.ravel())
    log('leaf', z, 'mean', float(lum))
(STAGE / 'houseLight.json').write_text(json.dumps(data, indent=1))

# ----------------------------------------------------------------- export
for im in bpy.data.images:
    n = im.name.lower()
    if im.size[0] > 1024: im.scale(1024, 1024)
    if im.size[0] > 512 and any(k in n for k in ('rough', '-r.', 'arm_1k')): im.scale(512, 512)
bpy.ops.wm.save_as_mainfile(filepath=str(R / 'runtime/web-bake.blend'))
bpy.ops.object.select_all(action='DESELECT')
for o in [*rooms.values(), glass, water]:
    if o: o.select_set(True)
kw = dict(filepath=str(STAGE / 'models/home.glb'), export_format='GLB', use_selection=True, export_yup=True, export_materials='EXPORT',
          export_image_format='WEBP', export_image_quality=86, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True,
          export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=15,
          export_draco_normal_quantization=10, export_draco_texcoord_quantization=15, export_draco_color_quantization=12)
ok = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
log('ignored options', [k for k in kw if k not in ok])
bpy.ops.export_scene.gltf(**{k: v for k, v in kw.items() if k in ok})
# Leaves are drawn unlit, so they travel without normals
bpy.ops.object.select_all(action='DESELECT')
for o in leaves.values(): o.select_set(True)
kw.update(filepath=str(STAGE / 'models/home-leaves.glb'), export_normals=False, export_draco_position_quantization=14, export_draco_texcoord_quantization=11, export_draco_color_quantization=10)
bpy.ops.export_scene.gltf(**{k: v for k, v in kw.items() if k in ok})
log('LEAVES', os.path.getsize(STAGE / 'models/home-leaves.glb'))
log('COMPLETE', os.path.getsize(STAGE / 'models/home.glb'))
