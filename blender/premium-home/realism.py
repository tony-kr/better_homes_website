"""Realism pass: scanned finishes, soft furniture, real planting, sunset light.

Client feedback, December 2026: the walk "is easily figured out as 3D". This
starts from finishing/natural-interior.blend every time (repeatable, never
stacks) and writes realistic-home.blend, which bake_rooms.py turns into the
website's files.

    python3 fetch_scans.py                 # once, CC0 Poly Haven sources
    blender -b -P realism.py
    blender -b -P preview_walk.py          # stills from the site's cameras

Blender space; three.js (x, y, z) is Blender (x, -z, y).
"""
import bpy, math, random
import numpy as np
from pathlib import Path
from mathutils import Vector, Matrix, noise

R = Path(__file__).resolve().parent
SC = R / 'scans'
TEX = R / 'textures' / 'real'
TEX.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(R / 'finishing/natural-interior.blend'))
s = bpy.context.scene
random.seed(41)
M = bpy.data.materials


def pbr(m):
    return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')


def drop(*prefixes, where=None):
    for o in list(s.objects):
        if o.name.startswith(prefixes) and (where is None or where(o)):
            bpy.data.objects.remove(o, do_unlink=True)


def centre(o):
    pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
    return sum(pts, Vector()) / 8


# ------------------------------------------------------------------ images
def pixels(path):
    im = bpy.data.images.load(str(path), check_existing=False)
    w, h = im.size
    a = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(a)
    bpy.data.images.remove(im)
    return a.reshape(h, w, 4)


def save(name, a, data=False):
    h, w = a.shape[:2]
    im = bpy.data.images.new(name, w, h, alpha=False)
    if data:
        im.colorspace_settings.name = 'Non-Color'
    a = np.clip(a, 0, 1).astype(np.float32)
    a[..., 3] = 1
    im.pixels.foreach_set(a.ravel())
    im.filepath_raw = str(TEX / f'{name}.png')
    im.file_format = 'PNG'
    im.save()
    bpy.data.images.remove(im)
    out = bpy.data.images.load(str(TEX / f'{name}.png'), check_existing=True)
    if data:
        out.colorspace_settings.name = 'Non-Color'
    return out


def recolour(src, name, rgb, contrast=1.0, hue=0.0):
    """Give a scan a new mean colour (sRGB 0..1) and keep its own variation."""
    a = pixels(src)
    lum = a[..., :3].mean(-1, keepdims=True)
    detail = lum * (1 - hue) + a[..., :3] * hue
    mean = detail.reshape(-1, 3).mean(0) if hue else detail.mean()
    a[..., :3] = np.array(rgb) * (1 + (detail / mean - 1) * contrast)
    return save(name, a)


def surface(name, colour, nor=None, rough=None, metres=1.0, strength=.6, roughness=.6, spec=.5, sheen=0.0):
    """Rebuild a material from plain image textures, so glTF carries it as is."""
    m = M.get(name) or M.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    p = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(p.outputs[0], out.inputs[0])
    p.inputs['Roughness'].default_value = roughness
    p.inputs['Specular IOR Level'].default_value = spec
    if isinstance(colour, tuple):
        p.inputs['Base Color'].default_value = (*colour, 1)
    else:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = colour
        nt.links.new(t.outputs[0], p.inputs['Base Color'])
    if rough is not None:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = rough
        sep = nt.nodes.new('ShaderNodeSeparateColor')
        nt.links.new(t.outputs[0], sep.inputs[0])
        nt.links.new(sep.outputs[1], p.inputs['Roughness'])
    if nor is not None:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = nor
        n = nt.nodes.new('ShaderNodeNormalMap'); n.inputs['Strength'].default_value = strength
        nt.links.new(t.outputs[0], n.inputs['Color'])
        nt.links.new(n.outputs[0], p.inputs['Normal'])
    m['uv_meters'] = metres
    m['real'] = 1
    return m


def data(path, name, lo=None, hi=None):
    """Load a normal/roughness scan; roughness can be remapped into [lo, hi]."""
    a = pixels(path)
    if lo is not None:
        g = a[..., :1]
        g = (g - np.percentile(g, 2)) / max(1e-4, np.percentile(g, 98) - np.percentile(g, 2))
        a[..., :3] = lo + np.clip(g, 0, 1) * (hi - lo)
    return save(name, a, data=True)


def fractal(n, beta, seed):
    """Tileable 1/f noise, 0..1."""
    rng = np.random.default_rng(seed)
    f = np.fft.fftfreq(n)[:, None] ** 2 + np.fft.fftfreq(n)[None, :] ** 2
    f[0, 0] = 1
    spec = np.fft.fft2(rng.standard_normal((n, n))) / f ** (beta / 2)
    spec[0, 0] = 0
    a = np.real(np.fft.ifft2(spec))
    lo, hi = np.percentile(a, [1, 99])
    return np.clip((a - lo) / (hi - lo), 0, 1)


def rgba(rgb):
    return np.dstack([rgb, np.ones(rgb.shape[:2])]).astype(np.float32)


def ramp(t, stops):
    xs = [x for x, _ in stops]
    return np.dstack([np.interp(t, xs, [c[k] for _, c in stops]) for k in range(3)])


def normal_from(height, amount):
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * amount
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * amount
    n = np.dstack([-dx, -dy, np.ones_like(height)])
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return rgba(n * .5 + .5)


linen, wool, walnut, plaster = (SC / k for k in ('rough_linen', 'poly_wool_herringbone', 'walnut_veneer', 'painted_plaster_wall'))
lin_n, lin_r = data(linen / 'nor.jpg', 'linen-n'), data(linen / 'rough.jpg', 'linen-r', .78, .98)
wool_n = data(wool / 'nor.jpg', 'wool-n')
wal_n, wal_r = data(walnut / 'nor.jpg', 'walnut-n'), data(walnut / 'rough.jpg', 'walnut-r', .34, .58)
pla_n = data(plaster / 'nor.jpg', 'plaster-n')

upholstery = recolour(linen / 'diff.jpg', 'linen-cream', (.80, .755, .685), .55)
surface('Boucle', upholstery, lin_n, lin_r, .75, .9)
surface('Linen', recolour(linen / 'diff.jpg', 'linen-ivory', (.86, .82, .75), .5), lin_n, lin_r, .9, .6)
surface('Paper', recolour(linen / 'diff.jpg', 'linen-white', (.88, .86, .81), .35), lin_n, lin_r, 1.1, .45)
surface('Headboard sand', recolour(linen / 'diff.jpg', 'linen-sand', (.69, .62, .53), .6), lin_n, lin_r, .75, .9)
surface('Oat velvet', recolour(linen / 'diff.jpg', 'linen-rust', (.47, .345, .265), .7), lin_n, lin_r, .75, .9)
rug = recolour(wool / 'diff.jpg', 'wool-oat', (.66, .605, .525), 1.5)
surface('Jute', rug, wool_n, None, .8, 1.6, .95, .2)
surface('Rug', rug, wool_n, None, .8, 1.6, .95, .2)
wal_c = recolour(walnut / 'diff.jpg', 'walnut-warm', (.335, .235, .17), 1.35, .55)
surface('Walnut', wal_c, wal_n, wal_r, 1.3, .5, spec=.45)
oak_c = recolour(walnut / 'diff.jpg', 'oak-warm', (.43, .315, .23), 1.2, .55)
surface('Oak', oak_c, wal_n, wal_r, 1.3, .5, spec=.45)
slat = pixels(R / 'textures/walnut-slat-color.png')
g = slat[..., :3].mean(-1, keepdims=True); slat[..., :3] = g / g.mean() * np.array((.30, .21, .152))
sm = M['Walnut slat']
for n in sm.node_tree.nodes:
    if n.type == 'TEX_IMAGE' and 'color' in n.image.name: n.image = save('slat-warm', slat)
surface('Plaster', recolour(plaster / 'diff.jpg', 'plaster-warm', (.875, .845, .79), .28), pla_n, None, 2.4, .22, .9, .25)

# Stone. Travertine: long soft strata with open pores. Marble: one broad drift
# with fine veins crossing it. Floor: honed limestone clouds, polished enough
# to hold the window.
N = 1024
yy = np.linspace(0, 1, N, endpoint=False)[:, None]
strata = fractal(N, 1.9, 3)
wave = np.sin(2 * np.pi * (yy * 6 + strata * 2.2)) * .5 + .5
fine = fractal(N, 1.1, 4)
t = np.clip(.2 * wave + .5 * strata + .3 * fine, 0, 1)
tr = ramp(t, [(0, (.66, .565, .45)), (.45, (.775, .695, .585)), (1, (.875, .82, .735))])
row = np.random.default_rng(5).standard_normal((N, N))
k = np.exp(-(np.fft.fftfreq(N) * N / 38) ** 2)[None, :] * np.exp(-(np.fft.fftfreq(N) * N / 170) ** 2)[:, None]
pores = np.real(np.fft.ifft2(np.fft.fft2(row) * k)); pores = (pores - pores.mean()) / pores.std()
pore = np.clip((pores - 1.75) * 1.6, 0, 1) * (wave > .3)
tr = tr * (1 - .42 * pore[..., None])
surface('Travertine', save('travertine-c', rgba(tr)), save('travertine-n', normal_from(-pore * .6 + fine * .05, 1.6), True),
        save('travertine-r', rgba(np.repeat((.38 + .4 * pore + .1 * fine)[..., None], 3, 2)), True), 1.5, .8, spec=.45)

v1, v2, cloud = fractal(N, 2.3, 11), fractal(N, 2.0, 12), fractal(N, 1.7, 13)
vein = np.exp(-(np.abs(v1 - .5) / .010) ** 1.1) * (.35 + .65 * cloud) + .5 * np.exp(-(np.abs(v2 - .42) / .006) ** 1.1) * cloud
ma = ramp(cloud, [(0, (.80, .735, .65)), (.5, (.875, .83, .765)), (1, (.92, .89, .845))])
ma = ma * (1 - np.clip(vein, 0, 1)[..., None] * np.array([.24, .36, .48]))
surface('Marble', save('marble-c', rgba(ma)), None, save('marble-r', rgba(np.repeat((.14 + .12 * cloud)[..., None], 3, 2)), True), 2.2, spec=.5)

c1, c2 = fractal(N, 2.1, 21), fractal(N, 1.2, 22)
fl = ramp(.7 * c1 + .3 * c2, [(0, (.70, .635, .55)), (.5, (.775, .715, .635)), (1, (.84, .79, .72))])
surface('Limestone', save('limestone-c', rgba(fl)), None, save('limestone-r', rgba(np.repeat((.13 + .13 * c2)[..., None], 3, 2)), True), 3.0, spec=.5)
surface('Stone', save('stone-c', rgba(ramp(.5 * c1 + .5 * c2, [(0, (.72, .66, .58)), (1, (.87, .83, .765))]))), save('stone-n', normal_from(c2, 1.2), True), None, .7, .5, .82, .3)
surface('Glazed ceramic', M['Stone'].node_tree.nodes[2].image if False else bpy.data.images['stone-c.png'], bpy.data.images['stone-n.png'], None, .5, .7, .6, .4)
surface('Grout', (.36, .32, .27), roughness=.9, spec=.2)
surface('Soil', (.05, .036, .026), roughness=1, spec=.1)
surface('Bronze', (.115, .078, .045), roughness=.36, spec=.6)
pbr(M['Bronze']).inputs['Metallic'].default_value = .85
pbr(M['Bronze']).inputs['Base Color'].default_value = (.36, .25, .15, 1)
for name, k in (('LED warm', 7), ('Light', 5)):
    p = pbr(M[name]); p.inputs['Emission Color'].default_value = (1, .84, .66, 1); p.inputs['Emission Strength'].default_value = k


# --------------------------------------------------------------- geometry
def uv_metres(o, grain=False):
    """Box-project UV0 in metres; wood runs its grain down the long side."""
    me = o.data
    uv = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')
    me.uv_layers.active = uv
    k = (o.data.materials[0].get('uv_meters', 1) if o.data.materials and o.data.materials[0] else 1)
    sc = o.matrix_world.to_scale()
    co = np.array([v.co[:] for v in me.vertices]) * np.array(sc)
    span = co.max(0) - co.min(0)
    long = int(span.argmax())
    seed = Vector((random.random(), random.random())) if grain else Vector((0, 0))
    # plaster and floors must run on across objects: use world position
    if not grain and max(span) > 2.5:
        co = co + np.array(o.matrix_world.translation)
    for p in me.polygons:
        n = [abs(p.normal[i]) for i in range(3)]
        ax = n.index(max(n))
        a, b = [i for i in range(3) if i != ax]
        if grain and a == long:
            a, b = b, a
        for li in p.loop_indices:
            c = co[me.loops[li].vertex_index]
            uv.data[li].uv = (c[a] / k + seed.x, c[b] / k + seed.y)


def smooth(o, on=True):
    o.data.polygons.foreach_set('use_smooth', [on] * len(o.data.polygons))


def soft_box(name, loc, size, mat, r=.06, crown=.02, rot=0, tilt=0, wrinkle=.004, n=10, seed=0, bend=0):
    """An upholstered block: rounded, crowned, faintly creased, no two alike."""
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=n, use_grid_fill=True)
    h = Vector(size) / 2
    r = min(r, *(x * .98 for x in h))
    off = Vector((seed * 3.1 + loc[0], loc[1], loc[2]))
    for v in bm.verts:
        u = v.co.copy()
        q = Vector([u[i] * h[i] for i in range(3)])
        core = Vector([max(-(h[i] - r), min(h[i] - r, q[i])) for i in range(3)])
        d = q - core
        p = core + (d.normalized() * r if d.length > 1e-6 else d)
        for i in range(3):          # crown the broad faces
            j, k = [x for x in range(3) if x != i]
            if abs(u[i]) > .999:
                area = min(1, h[j] * h[k] / (h[0] * h[1] + 1e-6))
                p[i] += math.copysign(crown * area * (1 - u[j] ** 4) * (1 - u[k] ** 4), u[i])
        w = noise.fractal(p * 5 + off, .9, 2.0, 3)
        p += (d.normalized() if d.length > 1e-6 else Vector((0, 0, 1))) * w * wrinkle
        if bend:
            p.y += bend * (p.x / h.x) ** 2
        v.co = p
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    me.materials.append(M[mat])
    o = bpy.data.objects.new(name, me)
    s.collection.objects.link(o)
    o.rotation_euler = (tilt, 0, rot)
    o.location = loc
    bpy.context.view_layer.update()
    smooth(o); uv_metres(o)
    return o


def rod(name, a, b, r0, r1, mat, seg=14):
    """A tapered leg between two points."""
    a, b = Vector(a), Vector(b)
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r0, radius2=r1, depth=(b - a).length, location=(a + b) / 2)
    o = bpy.context.object
    o.name = name
    o.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler()
    o.data.materials.append(M[mat])
    bpy.context.view_layer.update()
    smooth(o); uv_metres(o, True)
    md = o.modifiers.new('e', 'EDGE_SPLIT'); md.split_angle = math.radians(50)
    return o


def slab(name, loc, size, mat, bevel=.004, rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=(0, 0, rot))
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(M[mat])
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3
    uv_metres(o, mat in ('Walnut', 'Oak'))
    return o


def group(parts, loc, rot):
    m = Matrix.Translation(loc) @ Matrix.Rotation(rot, 4, 'Z')
    for o in parts:
        bpy.context.view_layer.update()
        o.matrix_world = m @ o.matrix_world


# Every surviving object gets metre-true UVs for its new material.
WOOD = {'Walnut', 'Oak'}
bpy.context.view_layer.update()
for o in list(s.objects):
    if o.type == 'MESH' and o.data.materials and o.data.materials[0] and o.data.materials[0].get('real'):
        if o.data.users > 1:
            o.data = o.data.copy()
        uv_metres(o, o.data.materials[0].name in WOOD)

# The old wavy cloth, boxy seating, toy plants and place settings go.
drop('Sofa', 'Natural loose sofa', 'Caramel throw', 'Tailored chair', 'Chair ', 'Stool', 'Natural olive', 'Olive leaf',
     'Fig leaf', 'Plant stem', 'Pillow', 'Euro pillow', 'Bed cushion', 'Draped linen duvet.001', 'Mattress.001',
     'Upholstered b', 'Bench leg', 'Linen napkin', 'Dining stoneware', 'Handmade stoneware', 'Dining rug', 'Lemon', 'Fruit bowl',
     'Stoneware vase', 'Stoneware bowl', 'Sword leaf', 'Headboard channel', 'Potting soil')
drop('Mattress', 'Draped linen duvet', where=lambda o: centre(o).x > 10)
drop('Leaves', 'Leaf')

# ---- sofa: low plinth, three deep seats, loose backs, soft arms
soft_box('Sofa base', (3.6, 4.27, .25), (3.76, 1.02, .24), 'Boucle', .035, .004, seed=1, n=18)
slab('Sofa plinth', (3.6, 4.27, .075), (3.6, .9, .11), 'Walnut')
for i, x in enumerate((2.42, 3.6, 4.78)):
    soft_box('Sofa seat', (x, 4.12, .455), (1.172, .84, .2), 'Boucle', .07, .028, wrinkle=.007, seed=i, n=20)
    soft_box('Sofa back', (x, 4.5, .735), (1.16, .24, .5), 'Boucle', .1, .045, tilt=-.17, wrinkle=.01, seed=i + 9, n=20)
soft_box('Sofa rear', (3.6, 4.71, .5), (3.76, .16, .62), 'Boucle', .05, .006, seed=2, n=18)
for x in (1.72, 5.48):
    soft_box('Sofa arm', (x, 4.27, .46), (.2, 1.0, .5), 'Boucle', .075, .012, seed=x, n=16)
for i, (x, y, z, w, mat, rz, tilt) in enumerate((
        (2.06, 4.30, .79, .52, 'Paper', .16, -.32), (2.36, 4.17, .74, .44, 'Oat velvet', -.12, -.42),
        (4.98, 4.28, .79, .52, 'Headboard sand', -.2, -.32), (4.66, 4.18, .74, .44, 'Oat velvet', .1, -.4))):
    soft_box('Scatter cushion', (x, y, z), (w, .15, w), mat, .074, .05, rz, tilt, .012, 20, i + 3)


def dining_chair(loc, rot):
    p = [soft_box('Chair seat', (0, 0, .455), (.49, .48, .085), 'Boucle', .04, .014, seed=loc[0] + loc[1], n=8),
         soft_box('Chair back', (0, .235, .72), (.47, .075, .3), 'Boucle', .037, .012, tilt=-.16, seed=loc[1], bend=-.06, n=8)]
    for sx in (-1, 1):
        p.append(rod('Chair leg', (sx * .225, -.225, 0), (sx * .2, -.19, .42), .011, .018, 'Walnut'))
        p.append(rod('Chair leg', (sx * .225, .255, 0), (sx * .205, .19, .44), .011, .018, 'Walnut'))
        p.append(rod('Chair post', (sx * .205, .19, .42), (sx * .19, .275, .78), .017, .011, 'Walnut'))
        p.append(slab('Chair rail', (sx * .203, 0, .4), (.02, .4, .035), 'Walnut'))
    p.append(slab('Chair rail', (0, -.19, .4), (.4, .02, .035), 'Walnut'))
    p.append(slab('Chair rail', (0, .19, .4), (.4, .02, .035), 'Walnut'))
    group(p, loc, rot)


for y in (1.9, 2.8, 3.7):
    dining_chair((8.62, y, .03), math.pi / 2 + random.uniform(-.07, .07))
    dining_chair((10.18, y, .03), -math.pi / 2 + random.uniform(-.07, .07))
dining_chair((7, 11.95, .02), math.pi)
for x in (6.35, 7.0, 7.65):
    dining_chair((x, -1.22, 0), random.uniform(-.06, .06))
    dining_chair((x, -2.78, 0), math.pi + random.uniform(-.06, .06))
slab('Dining rug', (9.4, 2.8, .012), (3.5, 3.9, .02), 'Jute', .006)

# ---- island stools with a wrapped back
for i, y in enumerate((1.95, 2.75, 3.55)):
    p = [soft_box('Stool seat', (0, 0, .66), (.42, .42, .1), 'Boucle', .049, .012, seed=i),
         soft_box('Stool back', (0, .185, .82), (.44, .075, .17), 'Boucle', .037, .01, seed=i + 5, bend=-.085)]
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.append(rod('Stool leg', (sx * .2, sy * .2, 0), (sx * .165, sy * .165, .63), .012, .019, 'Walnut'))
        p.append(rod('Stool post', (sx * .165, .165, .6), (sx * .19, .16, .86), .014, .011, 'Walnut'))
        p.append(rod('Stool rung', (sx * .187, -.187, .2), (sx * .187, .187, .2), .008, .008, 'Bronze'))
    p.append(rod('Stool rung', (-.187, -.187, .2), (.187, -.187, .2), .008, .008, 'Bronze'))
    group(p, (13.02, y, 0), math.pi / 2 + random.uniform(-.12, .12))

# ---- a console behind the sofa: the first thing seen through the doors
slab('Console top', (3.6, 4.98, .74), (2.3, .3, .035), 'Walnut')
slab('Console shelf', (3.6, 4.98, .2), (2.2, .27, .025), 'Walnut')
for x in (2.52, 4.68):
    for y in (4.86, 5.1):
        slab('Console leg', (x, y, .36), (.035, .035, .725), 'Walnut')
random.seed(8)
for x0, z0, n in ((3.0, .2125, 5), (4.05, .2125, 4), (3.42, .7575, 3)):
    z = z0
    for i in range(n):
        h = random.uniform(.02, .038)
        slab('Console book', (x0 + random.uniform(-.012, .012), 4.98, z + h / 2), (random.uniform(.25, .31), random.uniform(.18, .22), h),
             random.choice(['Book cream', 'Book dark', 'Paper', 'Headboard sand']), .002, random.uniform(-.08, .08)); z += h

# ---- main bed: made up with a real drape
soft_box('Bed base', (14.5, 12.33, .2), (1.94, 2.16, .3), 'Headboard sand', .05, .004, n=16)
soft_box('Bed mattress', (14.5, 12.33, .45), (1.86, 2.08, .24), 'Paper', .07, .01, n=16)
for i in range(4):
    soft_box('Headboard panel', (13.555 + i * .63, 13.47, .72), (.622, .12, 1.0), 'Headboard sand', .045, .02, seed=i, n=14)
for i, (x, y, z, w, h, t, mat) in enumerate((
        (14.03, 13.2, .82, .72, .5, -.42, 'Paper'), (14.97, 13.2, .82, .72, .5, -.42, 'Paper'),
        (14.06, 12.98, .77, .64, .44, -.55, 'Headboard sand'), (14.94, 12.98, .77, .64, .44, -.55, 'Headboard sand'),
        (14.5, 12.82, .73, .6, .32, -.6, 'Oat velvet'))):
    soft_box('Bed pillow', (x, y, z), (w, .17, h), mat, .084, .05, random.uniform(-.06, .06), t, .014, 20, i)


def drape(name, x0, x1, y0, y1, top, floor, mat, loft, seed, overhang, lift=0):
    """Cloth lying on the bed and hanging over both sides and the foot."""
    nx, ny = 100, 70
    W, L = x1 - x0, y1 - y0
    verts, faces = [], []
    for j in range(ny + 1):
        b = j / ny * L if lift else j / ny * (L + overhang) - overhang
        for i in range(nx + 1):
            a = -overhang + i / nx * (W + 2 * overhang)
            ox = max(0, -a) if a < 0 else max(0, a - W)
            oy = max(0, -b)
            sx = -1 if a < W / 2 else 1
            px, py, z = min(max(a, 0), W), max(b, 0), top
            r = .05
            if lift: oy, py = 0, b
            for amt, axis in ((ox, 0), (oy, 1)):
                if amt > 0:
                    ang = min(amt / r, math.pi / 2)
                    out = r * math.sin(ang); down = r * (1 - math.cos(ang)) + max(0, amt - r * math.pi / 2)
                    fold = .022 * min(1, down / .15) * math.sin((y0 + b if axis == 0 else x0 + a) * 21 + seed + 2 * noise.noise(Vector((x0 * 2, (y0 + b) * 2, seed)))) + lift
                    if axis == 0: px += sx * (out + fold)
                    else: py -= out + fold
                    z -= down
            q = Vector(((x0 + a) * 2.3, (y0 + b) * 2.3, seed))
            z += loft * (noise.fractal(q, 1, 2, 4) * .8 + .4 * abs(noise.noise(q * 2.7)))
            verts.append((x0 + px, y0 + py, max(z, floor) + lift))
    for j in range(ny):
        for i in range(nx):
            k = j * (nx + 1) + i
            faces.append((k, k + 1, k + nx + 2, k + nx + 1))
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.materials.append(M[mat])
    o = bpy.data.objects.new(name, me); s.collection.objects.link(o)
    smooth(o)
    uv = me.uv_layers.new(name='UVMap'); k = M[mat]['uv_meters']
    for l in me.loops:
        i, j = l.vertex_index % (nx + 1), l.vertex_index // (nx + 1)
        uv.data[l.index].uv = (i / nx * (W + 2 * overhang) / k, j / ny * (L + overhang) / k)
    return o


drape('Duvet', 13.55, 15.45, 11.27, 12.72, .6, .14, 'Paper', .03, 4, .36)
drape('Bed throw', 13.55, 15.45, 11.4, 11.95, .6, .16, 'Oat velvet', .03, 4, .34, .014)
soft_box('Upholstered bench', (14.5, 10.72, .40), (1.5, .44, .12), 'Boucle', .05, .014, n=16)
slab('Bench rail', (14.5, 10.72, .32), (1.42, .36, .045), 'Walnut')
for x in (13.88, 15.12):
    for y in (10.57, 10.87):
        rod('Bench leg', (x, y, .018), (x, y, .31), .014, .02, 'Walnut')


# ----------------------------------------------------------------- scans
def scan(name, only=None):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(SC / name / f'{name}.gltf'))
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == 'MESH' and (only is None or o.name.startswith(only))]
    for o in meshes:
        o.data.transform(o.matrix_world)
        o.parent = None; o.matrix_world = Matrix()
    for o in new:
        if o not in meshes:
            bpy.data.objects.remove(o, do_unlink=True)
    return meshes


def recentre(objs):
    pts = np.array([v.co[:] for o in objs for v in o.data.vertices])
    lo, hi = pts.min(0), pts.max(0)
    for o in objs:
        o.data.transform(Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
    return objs


def place(objs, name, loc, scale=1, rot=0, tilt=(0, 0)):
    out = []
    for o in objs:
        c = o.copy(); c.data = o.data
        c.name = name
        s.collection.objects.link(c)
        c.matrix_world = Matrix.Translation(loc) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Rotation(tilt[0], 4, 'X') @ Matrix.Rotation(tilt[1], 4, 'Y') @ Matrix.Diagonal((scale, scale, scale, 1))
        out.append(c)
    return out


def thin(o, tris):
    """A lighter copy of a scanned plant for repeated or distant use."""
    c = o.copy(); c.data = o.data.copy(); s.collection.objects.link(c)
    md = c.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, tris / sum(len(p.vertices) - 2 for p in c.data.polygons))
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(c.evaluated_get(dg)); bpy.data.objects.remove(c, do_unlink=True)
    return bpy.data.objects.new(o.name + ' light', me)



def leafy(m, alpha=.5):
    """Cut-out leaves; two sided; a matte, slightly olive reading."""
    m['foliage'] = 1
    p = pbr(m); p.inputs['Specular IOR Level'].default_value = .3
    m.use_backface_culling = False
    # the browser draws leaves from colour and baked light alone
    for k in ('Roughness', 'Normal', 'Metallic'):
        for l in list(p.inputs[k].links): m.node_tree.links.remove(l)
    p.inputs['Roughness'].default_value = .7; p.inputs['Metallic'].default_value = 0


# Lounge chairs: scanned oak frame, black leather swapped for the sofa linen
chair = recentre(scan('modern_arm_chair_01'))
for o in chair:
    for sl in o.material_slots:
        if 'pillow' in sl.material.name:
            sl.material = M['Boucle']
    uv = o.data.uv_layers.active
    idx = next(i for i, sl in enumerate(o.material_slots) if sl.material == M['Boucle'])
    for p in o.data.polygons:
        if p.material_index == idx:
            n = [abs(x) for x in p.normal]; ax = n.index(max(n)); a, b = [i for i in range(3) if i != ax]
            for li in p.loop_indices:
                c = o.data.vertices[o.data.loops[li].vertex_index].co
                uv.data[li].uv = (c[a] / .75, c[b] / .75)
place(chair, 'Lounge chair', (1.55, 2.05, .02), .86, 1.95)
place(chair, 'Lounge chair', (5.0, 1.12, .02), .86, 3.5)

vase = [thin(o, 2500) for o in recentre(scan('ceramic_vase_01'))]
place(vase, 'Vase', (.36, 1.78, .71), .85)
place(vase, 'Vase', (11.66, 2.38, .805), .95)
place(vase, 'Vase', (2.85, 4.98, .757), .8)
bowl = [thin(o, 3000) for o in recentre(scan('wooden_bowl_01'))]
place(bowl, 'Bowl', (3.66, 2.42, .415), .95, .4)
place(bowl, 'Bowl', (14.12, 3.5, .982), 1.15, 1.2)
place(bowl, 'Bowl', (9.42, 3.35, .787), 1.1, 2.2)
place(bowl, 'Bowl', (11.64, 1.05, .805), .9, .1)

shrubs = scan('shrub_04')
branches = []
for o in shrubs:                       # four sprigs share one mesh
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    xs = np.array([v.co.x for v in o.data.vertices]); order = np.sort(xs)
    gaps = np.diff(order); cuts = sorted(order[i] + gaps[i] / 2 for i in np.argsort(gaps)[-3:])
    for k in range(4):
        import bmesh
        bm = bmesh.new(); bm.from_mesh(o.data)
        lo = -9 if k == 0 else cuts[k - 1]; hi = 9 if k == 3 else cuts[k]
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if not lo < f.calc_center_median().x < hi], context='FACES')
        me = bpy.data.meshes.new(f'Sprig {k}'); bm.to_mesh(me); bm.free()
        for m in o.data.materials: me.materials.append(m)
        q = bpy.data.objects.new(f'Sprig {k}', me)
        if len(me.polygons) > 200: branches.append(recentre([q])[0])
print('SPRIGS', [(len(b.data.polygons), [round(x, 3) for x in b.dimensions]) for b in branches])
for b in branches:
    for m in b.data.materials: leafy(m)


far = [thin(b, 300) for b in branches]
branches = [thin(b, 1100) for b in branches]


def curve_branch(points, r):
    cu = bpy.data.curves.new('Olive wood', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 2
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(points) - 1)
    for i, (bp, q) in enumerate(zip(sp.bezier_points, points)):
        bp.co = q; bp.handle_left_type = bp.handle_right_type = 'AUTO'; bp.radius = 1 - .65 * i / (len(points) - 1)
    cu.resolution_u = 5
    cu.materials.append(M['Bark'])
    o = bpy.data.objects.new('Olive wood', cu); s.collection.objects.link(o)


def olive(x, y, z, h, spread, sprigs, scale, kinds=None):
    root = Vector((x, y, z)); fork = root + Vector((random.uniform(-.06, .06), random.uniform(-.06, .06), h * .38))
    curve_branch([root, root.lerp(fork, .5) + Vector((.04, -.02, 0)), fork], .02 + h * .007)
    for j in range(7):
        a = j * 2.399 + random.uniform(-.3, .3); rr = spread * random.uniform(.45, 1)
        tip = Vector((x + math.cos(a) * rr, y + math.sin(a) * rr, z + h * random.uniform(.62, .92)))
        mid = fork.lerp(tip, .5) + Vector((0, 0, -.05))
        curve_branch([fork, mid, tip], .011 + h * .002)
        for k in range(sprigs):
            q = fork.lerp(tip, random.uniform(.45, 1.02))
            aa = a + random.uniform(-1.3, 1.3)
            place([random.choice(kinds or branches)], 'Olive foliage', q - Vector((0, 0, .03)), scale * random.uniform(.8, 1.25), aa,
                  (random.uniform(-.8, .8), random.uniform(-.2, 1.1)))


olive(.8, .85, .5, 1.75, .5, 4, 1.7)
olive(16.05, .62, .32, 1.35, .36, 3, 1.6)
olive(12.58, 12.35, .42, 1.15, .24, 3, 1.4)
for x, y, z, k in ((2.85, 4.98, 1.05, 1.7), (.36, 1.78, 1.02, 1.5), (11.66, 2.38, 1.15, 1.7), (9.4, 2.55, 1.02, 1.9), (3.25, 2.95, .66, 1.5), (14.35, 1.95, 1.2, 1.7)):
    for i in range(5):
        place([branches[i % len(branches)]], 'Vase foliage', (x, y, z - .05), k * random.uniform(.8, 1.1), i * 1.26, (random.uniform(-.5, .5), random.uniform(.1, .7)))


def pot(name, x, y, z, r, h, mat='Stone'):
    """Hand-thrown planter, turned from a profile with a real wall and rim."""
    prof = [(0, 0), (.62, 0), (.7, .03), (.86, .28), (.97, .55), (1, .78), (.95, .95), (.93, 1), (.87, 1), (.86, .93), (.86, .84), (0, .84)]
    seg = 48; verts = []; faces = []
    for a, b in prof:
        for i in range(seg):
            t = 2 * math.pi * i / seg
            w = 1 + .008 * math.sin(3 * t + b * 5)
            verts.append((r * a * w * math.cos(t), r * a * w * math.sin(t), h * b))
    for j in range(len(prof) - 1):
        for i in range(seg):
            q = (i + 1) % seg
            faces.append((j * seg + i, j * seg + q, (j + 1) * seg + q, (j + 1) * seg + i))
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.validate()
    me.materials.append(M[mat]); me.materials.append(M['Soil'])
    for i, p in enumerate(me.polygons):
        p.material_index = 1 if i >= (len(prof) - 2) * seg else 0
    o = bpy.data.objects.new(name, me); s.collection.objects.link(o); o.location = (x, y, z)
    bpy.context.view_layer.update()
    smooth(o); uv_metres(o)
    md = o.modifiers.new('e', 'EDGE_SPLIT'); md.split_angle = math.radians(45)


drop('Planter', 'Stone planter', where=lambda o: 'uplight' not in o.name)
for x, y, r, h in ((.8, .85, .27, .56), (.55, 5.33, .23, .44), (16.05, .62, .2, .36), (12.58, 12.35, .2, .46), (16.5, 8.5, .22, .42)):
    pot('Pot', x, y, .005, r, h)
pot('Table pot', 9.4, 2.55, .787, .125, .24)
pot('Table pot', 3.25, 2.95, .413, .1, .19)
pot('Island pot', 14.35, 1.95, .982, .115, .22)

pach = {k: recentre(scan('pachira_aquatica_01', (f'pachira_aquatica_01_bark_{k}', f'pachira_aquatica_01_leaves_{k}'))) for k in 'cd'}
for g in pach.values():
    for o in g:
        for m in o.data.materials:
            if 'leaves' in m.name: leafy(m)
pach = {k: [thin(o, 9000) if 'leaves' in o.name else thin(o, 1500) for o in g] for k, g in pach.items()}
place(pach['d'], 'Pachira', (.62, 5.27, .36), .88, .6)
place(pach['c'], 'Pachira', (16.5, 8.5, .33), 1.25, 2)
ph = recentre(scan('potted_plant_02', ('potted_plant_02_leaves', 'potted_plant_02_pot')))
for o in ph:
    for m in o.data.materials:
        if 'leaves' in m.name: leafy(m)
        else:
            o.data.materials[0] = M['Stone']; uv_metres(o)
ph = [thin(o, 5000) for o in ph]
place(ph, 'Potted plant', (7.35, 5.5, .0), .95, .5)
place(ph, 'Potted plant', (1.2, -1.2, 0), 1.35, 2.4)

# ----------------------------------------------------------- outside
drop('Landscape', 'Garden terrace')
out = R / 'runtime/exterior.glb'
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=str(out))
for o in [o for o in bpy.data.objects if o not in before]:
    names = [m.name for m in o.data.materials] if o.type == 'MESH' else []
    print('EXT', o.name, names, [round(x, 1) for x in o.dimensions])
    if o.type != 'MESH' or any(k in n for n in names for k in ('Lawn', 'Hedge', 'Canopy', 'Bark', 'Lamp')):
        bpy.data.objects.remove(o, do_unlink=True); continue
    for sl in o.material_slots:
        k = sl.material.name
        if 'Travertine' in k or 'Deck' in k or 'Coping' in k: sl.material = M['Limestone']
        elif 'Render' in k: sl.material = M['Plaster']
        elif False: sl.material = M['Plaster']
        elif 'Soffit' in k: sl.material = M['Walnut']
    o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix()
    uv_metres(o)
grass = fractal(512, 1.2, 31)
surface('Lawn', save('lawn-c', rgba(ramp(grass, [(0, (.26, .28, .15)), (.5, (.33, .35, .19)), (1, (.41, .41, .24))]))), save('lawn-n', normal_from(grass, 5), True), None, 1.2, 1, .95, .15)
slab('Lawn', (10, 5, -.16), (60, 50, .1), 'Lawn', 0)
wild = {k: recentre(scan('shrub_02', f'shrub_02_{k}')) for k in 'abcd'}
for g in wild.values():
    for o in g:
        for m in o.data.materials: leafy(m)
wild = {k: [thin(o, 1600) for o in g] for k, g in wild.items()}
dk = [o for o in s.objects if o.name.startswith('deck')][0]
DECK_Z = max(v.co.z for v in dk.data.vertices) + .0005
DECK_Y = sum(v.co.y for v in dk.data.vertices) / len(dk.data.vertices)
print('DECK', DECK_Y, DECK_Z)
for x in np.arange(-8, 28, 1.2):
    slab('Terrace joint', (x, DECK_Y, DECK_Z), (.006, 3.38, .003), 'Grout', 0)
for y in (DECK_Y - .57, DECK_Y + .57):
    slab('Terrace joint', (10, y, DECK_Z), (37.6, .006, .003), 'Grout', 0)
for i, x in enumerate(np.arange(-2.5, 19.5, 1.15)):
    place(wild['abcd'[i % 4]], 'Garden shrub', (x + random.uniform(-.3, .3), -5.5 + random.uniform(-.25, .25), .28), random.uniform(.5, .85), random.uniform(0, 6.28))
slab('Planter soil', (10, -5.4, .405), (28.8, 1.2, .02), 'Soil', 0)
for i, x in enumerate(np.arange(-3.2, 21, .62)):
    for k in range(3):
        place([far[(i + k) % len(far)]], 'Garden bush', (x + random.uniform(-.2, .2), -5.3 + random.uniform(-.4, .4), .38), random.uniform(2.2, 4.2), random.uniform(0, 6.28),
              (random.uniform(-.35, .35), random.uniform(-.35, .35)))
for x, y, h in ((-1.8, -4.4, 3.0), (6.0, -6.6, 3.3), (10.6, -6.4, 3.1), (13.4, -4.35, 2.7), (17.6, -6.3, 3.2)):
    olive(x, y, .1, h, 1.05, 7, 3.6, far)

# ------------------------------------------------------------- lighting
w = s.world.node_tree; w.nodes.clear()
bg = w.nodes.new('ShaderNodeBackground'); wo = w.nodes.new('ShaderNodeOutputWorld')
env = w.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(str(SC / 'qwantani_sunset/qwantani_sunset.hdr'))
mp = w.nodes.new('ShaderNodeMapping'); tc = w.nodes.new('ShaderNodeTexCoord')
w.links.new(tc.outputs['Generated'], mp.inputs[0]); w.links.new(mp.outputs[0], env.inputs[0])
w.links.new(env.outputs[0], bg.inputs[0]); w.links.new(bg.outputs[0], wo.inputs[0])
# Find the sun in the sky picture and turn the sky so it stands where ours does
im = env.image; W, H = im.size; a = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(a); lum = a.reshape(H, W, 4)[..., :3].sum(-1)
iy, ix = np.unravel_index(lum.argmax(), lum.shape)
az_img = math.pi - (ix + .5) / W * 2 * math.pi           # Blender equirect: u=.5 is -Y... resolved by atan2 below
sun_dir = Vector((.46, -.89, 0)).normalized()             # towards the sun: south, a touch east
el = math.radians(17)
u = (ix + .5) / W
az = -(u - .5) * 2 * math.pi                              # atan2(y, -x) convention of Cycles
img_dir = Vector((-math.cos(-az), math.sin(-az) * -1, 0))
ang = math.atan2(sun_dir.y, sun_dir.x) - math.atan2(img_dir.y, img_dir.x)
mp.inputs['Rotation'].default_value[2] = -ang
s['sky_turn'] = ang; s['sky_sun_u'] = u
print('SKY sun at', u, (iy + .5) / H, 'peak', float(lum.max()), 'turn', ang)
bg.inputs[1].default_value = 1.15

to_sun = Vector((sun_dir.x * math.cos(el), sun_dir.y * math.cos(el), math.sin(el)))
for o in list(s.objects):
    if o.type != 'LIGHT':
        continue
    n = o.name
    if 'sky fill' in n or n == 'Afternoon sun':
        bpy.data.objects.remove(o, do_unlink=True); continue
    o.data.color = (1, .845, .665)
    if n == 'Golden sun':
        o.data.energy = 8; o.data.color = (1, .81, .60); o.data.angle = math.radians(1.3)
        o.rotation_euler = to_sun.to_track_quat('Z', 'Y').to_euler()
    elif 'downlight' in n: o.data.energy = 16
    elif 'Gallery' in n: o.data.energy = 34
    elif 'Pendant' in n: o.data.energy = 34
    elif 'Bedside' in n: o.data.energy = 20
    elif 'Slat wash bedroom' in n: o.data.energy = 60
def glow(name, loc, size, energy, aim=(0, 0, -1), color=(1, .845, .665)):
    d = bpy.data.lights.new(name, 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = size; d.energy = energy; d.color = color
    o = bpy.data.objects.new(name, d); s.collection.objects.link(o); o.location = loc
    o.rotation_euler = Vector(aim).to_track_quat('-Z', 'Y').to_euler()


glow('Headboard cove', (14.5, 13.44, 3.0), (3.7, .06), 60, (0, .12, -1))
glow('Bedroom window bounce', (12.35, 10.4, 2.0), (1.6, 1.6), 38, (1, .15, -.25), (1, .93, .86))
for x, y in ((13.3, 10.0), (15.7, 10.0)):
    glow('Bedroom downlight', (x, y, 3.06), (.16, .16), 18)
glow('Console lamp', (4.35, 4.98, 1.04), (.2, .2), 7)
rod('Console lamp stem', (4.35, 4.98, .757), (4.35, 4.98, 1.08), .012, .01, 'Bronze')
rod('Console lamp foot', (4.35, 4.98, .757), (4.35, 4.98, .775), .075, .07, 'Bronze', 40)
shade = rod('Console lamp shade', (4.35, 4.98, 1.05), (4.35, 4.98, 1.25), .15, .11, 'Linen', 48)
for o in s.objects:
    if o.type == 'MESH' and any(m and m.name == 'Glass' for m in o.data.materials):
        o.visible_shadow = False
s.view_settings.view_transform = 'AgX'
s.view_settings.look = 'AgX - Medium High Contrast'
s.view_settings.exposure = .3
# Imported originals were only stamps; curtains need a third of their mesh
for o in list(s.objects):
    if o.name.startswith(('shrub_0', 'pachira_', 'potted_plant', 'ceramic_vase', 'wooden_bowl', 'modern_arm')):
        bpy.data.objects.remove(o, do_unlink=True)
    elif o.name.startswith('Full-height linen curtain'):
        for md in list(o.modifiers): o.modifiers.remove(md)
        ys = sum(v.co.y for v in o.data.vertices) / len(o.data.vertices); want = 1 if ys < 7 else -1
        if sum(p.normal.y * p.area for p in o.data.polygons) * want < 0: o.data.flip_normals()
bpy.ops.wm.save_as_mainfile(filepath=str(R / 'realistic-home.blend'))
dg = bpy.context.evaluated_depsgraph_get()
import collections
tri = collections.Counter()
for i in dg.object_instances:
    o = i.object
    if o.type in ('MESH', 'CURVE') and not o.hide_render:
        me = o.to_mesh(); tri[o.name.split('.')[0]] += sum(len(p.vertices) - 2 for p in me.polygons); o.to_mesh_clear()
print('TRIS', sum(tri.values()), tri.most_common(22))
print('REALISM_SAVED', len(s.objects))
