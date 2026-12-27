"""Pictures for the service pages: one villa, office, wardrobe and room, each
photographed at every stage of the work from a fixed camera.

    blender -b -P service_sets.py -- [out_dir] [width] [samples] [names...]

Each picture is taken twice: wide for desktops, and `-tall` for phones with the
subject in the middle. shots.json records where the marked thing sits in each.

Everything is modelled here on top of realistic-home.blend (its materials,
plants, furniture and sky); no outside pictures.
"""
import ast, bpy, json, math, random, sys, time
from pathlib import Path
from mathutils import Vector, Matrix, noise

R = Path(__file__).resolve().parent
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = Path(a[0]) if a else R / 'renders/services'
WIDTH = int(a[1]) if len(a) > 1 else 960
SPP = int(a[2]) if len(a) > 2 else 40
ONLY = a[3:]
OUT.mkdir(parents=True, exist_ok=True)

# the modelling helpers of realism.py, without running it
tree = ast.parse((R / 'realism.py').read_text())
tree.body = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name in ('uv_metres', 'smooth', 'soft_box')]
helpers = compile(tree, 'realism.py', 'exec')


def load():
    global s, M
    bpy.ops.wm.open_mainfile(filepath=str(R / 'realistic-home.blend'))
    s = bpy.context.scene; M = bpy.data.materials
    random.seed(7)
    p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = 'METAL'; p.get_devices()
    for d in p.devices: d.use = d.type != 'CPU'
    s.render.engine = 'CYCLES'; s.cycles.device = 'GPU'; s.cycles.samples = SPP; s.cycles.use_denoising = True
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = WIDTH, round(WIDTH * 9 / 16), 100
    s.render.image_settings.file_format = 'PNG'
    globals().update(s=s, M=M, bpy=bpy, math=math, random=random, Vector=Vector, noise=noise)
    import numpy as np
    globals()['np'] = np
    exec(helpers, globals())
    materials()


def node_mat(name, build, rough=.85):
    m = M.new(name); m.use_nodes = True; nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); p.inputs['Roughness'].default_value = rough
    build(nt, p); return m


def noise_mix(nt, c1, c2, scale, lo=.35, hi=.65, detail=8):
    g = nt.nodes.new('ShaderNodeNewGeometry'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
    nt.links.new(g.outputs['Position'], n.inputs['Vector'])
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = lo; r.color_ramp.elements[1].position = hi
    r.color_ramp.elements[0].color = (*c1, 1); r.color_ramp.elements[1].color = (*c2, 1)
    nt.links.new(n.outputs[0], r.inputs[0]); return r.outputs[0], n.outputs[0]


def bump(nt, p, h, strength, dist=.02):
    b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = strength; b.inputs['Distance'].default_value = dist
    nt.links.new(h, b.inputs['Height']); nt.links.new(b.outputs[0], p.inputs['Normal'])


def materials():
    def concrete(c1, c2):
        def f(nt, p):
            c, h = noise_mix(nt, c1, c2, 1.6); nt.links.new(c, p.inputs[0]); _, h2 = noise_mix(nt, c1, c2, 40); bump(nt, p, h2, .25, .004)
        return f
    node_mat('Concrete', concrete((.27, .26, .245), (.42, .405, .38)))
    node_mat('Screed', concrete((.25, .235, .215), (.36, .34, .31)), .8)
    node_mat('Raw plaster', concrete((.40, .37, .33), (.56, .52, .46)))

    def earth(nt, p):
        c, h = noise_mix(nt, (.17, .098, .062), (.33, .205, .135), .9, .3, .7); nt.links.new(c, p.inputs[0]); _, h2 = noise_mix(nt, (0, 0, 0), (1, 1, 1), 5, detail=12); bump(nt, p, h2, .9, .12)
    node_mat('Earth', earth, 1)

    def block(nt, p):
        g = nt.nodes.new('ShaderNodeNewGeometry'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); ad = nt.nodes.new('ShaderNodeMath'); cb = nt.nodes.new('ShaderNodeCombineXYZ'); b = nt.nodes.new('ShaderNodeTexBrick')
        nt.links.new(g.outputs['Position'], sp.inputs[0]); nt.links.new(sp.outputs[0], ad.inputs[0]); nt.links.new(sp.outputs[1], ad.inputs[1])
        nt.links.new(ad.outputs[0], cb.inputs[0]); nt.links.new(sp.outputs[2], cb.inputs[1]); nt.links.new(cb.outputs[0], b.inputs['Vector'])
        for k, v in dict(Scale=1, **{'Mortar Size': .007, 'Mortar Smooth': .2, 'Brick Width': .4, 'Row Height': .2}).items(): b.inputs[k].default_value = v
        b.inputs['Color1'].default_value = (.36, .165, .095, 1); b.inputs['Color2'].default_value = (.27, .12, .07, 1); b.inputs['Mortar'].default_value = (.42, .39, .35, 1)
        nt.links.new(b.outputs[0], p.inputs[0]); inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; nt.links.new(b.outputs[1], inv.inputs[1]); bump(nt, p, inv.outputs[0], .6, .01)
    node_mat('Block', block)

    def flat(c, metal=0):
        def f(nt, p): p.inputs[0].default_value = (*c, 1); p.inputs['Metallic'].default_value = metal
        return f
    node_mat('Steel', flat((.20, .11, .07), .4), .7)
    node_mat('Galv', flat((.55, .56, .57), .9), .38)
    node_mat('Ply', flat((.52, .35, .19)), .7)
    node_mat('White wall', flat((.80, .775, .73)), .8)
    node_mat('Black metal', flat((.018, .018, .02), .5), .4)
    node_mat('Conduit', flat((.50, .08, .05)), .5)
    node_mat('Bucket', flat((.75, .74, .72)), .5)
    node_mat('Sack', flat((.46, .40, .31)), .95)
    node_mat('Carpet', concrete((.115, .11, .105), (.15, .145, .14)), .98)
    node_mat('Felt', flat((.10, .125, .115)), .98)
    node_mat('Fabric rust', flat((.27, .125, .075)), .95)
    node_mat('Fabric ink', flat((.05, .06, .075)), .95)
    node_mat('Fabric stone', flat((.42, .38, .32)), .95)
    node_mat('Screen', flat((.012, .013, .016)), .18)

    def warm(nt, p): p.inputs['Emission Color'].default_value = (1, .72, .42, 1); p.inputs['Emission Strength'].default_value = 9
    node_mat('Glow', warm)
    for m in M:                         # late-summer leaves, a little greener
        if m.name.startswith('shrub_0') and m.node_tree:
            nt = m.node_tree; p = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if p and p.inputs[0].links:
                h = nt.nodes.new('ShaderNodeHueSaturation'); h.inputs['Hue'].default_value = .555; src = p.inputs[0].links[0].from_socket
                nt.links.new(src, h.inputs['Color']); nt.links.new(h.outputs[0], p.inputs[0])


# ---------------------------------------------------------------- modelling
def boxes(name, bs, mat, bevel=.004):
    """Many boxes (x0,x1,y0,y1,z0,z1) as one object."""
    v, f = [], []
    for x0, x1, y0, y1, z0, z1 in bs:
        k = len(v)
        v += [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        f += [tuple(k + i for i in q) for q in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))]
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update(); me.materials.append(M[mat])
    o = bpy.data.objects.new(name, me); s.collection.objects.link(o)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2
    uv = me.uv_layers.new(name='UVMap'); k = M[mat].get('uv_meters', 1)
    wood = mat in ('Walnut', 'Oak')
    for p in me.polygons:
        n = [abs(q) for q in p.normal]; ax = n.index(max(n)); u, w = [i for i in range(3) if i != ax]
        if wood:                      # grain down the long side, each board its own cut
            bx = bs[p.index // 6]; sp = [bx[1] - bx[0], bx[3] - bx[2], bx[5] - bx[4]]
            if sp[u] > sp[w]: u, w = w, u
        off = (p.index // 6) * .37 if wood else 0
        for li in p.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv = (c[u] / k + off, c[w] / k + off * 1.7)
    return o


def box(name, x0, x1, y0, y1, z0, z1, mat, bevel=.004): return boxes(name, [(x0, x1, y0, y1, z0, z1)], mat, bevel)


def tubes(name, segs, r, mat, sides=8):
    v, f = [], []
    for p, q in segs:
        p, q = Vector(p), Vector(q); d = (q - p).normalized(); u = d.orthogonal().normalized(); w = d.cross(u); k = len(v)
        for e in (p, q):
            v += [tuple(e + (u * math.cos(t) + w * math.sin(t)) * r) for t in (i / sides * math.tau for i in range(sides))]
        f += [(k + i, k + (i + 1) % sides, k + sides + (i + 1) % sides, k + sides + i) for i in range(sides)]
        f += [tuple(k + i for i in reversed(range(sides))), tuple(k + sides + i for i in range(sides))]
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update(); me.materials.append(M[mat])
    for p in me.polygons: p.use_smooth = len(p.vertices) == 4
    o = bpy.data.objects.new(name, me); s.collection.objects.link(o); return o


def wall(name, ax, at, u0, u1, z0, z1, mat, holes=(), t=.2):
    """A wall along x or y with rectangular openings (u0,u1,z0,z1)."""
    us = sorted({u0, u1, *[h[0] for h in holes], *[h[1] for h in holes]}); zs = sorted({z0, z1, *[h[2] for h in holes], *[h[3] for h in holes]}); bs = []
    for i in range(len(us) - 1):
        run = None
        for j in range(len(zs) - 1):
            c = ((us[i] + us[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)
            if any(h[0] < c[0] < h[1] and h[2] < c[1] < h[3] for h in holes): continue
            q = (us[i], us[i + 1], zs[j], zs[j + 1])
            bs.append((q[0], q[1], at - t / 2, at + t / 2, q[2], q[3]) if ax == 'x' else (at - t / 2, at + t / 2, q[0], q[1], q[2], q[3]))
    return boxes(name, bs, mat, 0)


def window(ax, at, h, n=2, mat='Black metal', w=.05, transom=None, d=.09):
    u0, u1, z0, z1 = h; bs = [(u0, u0 + w, z0, z1), (u1 - w, u1, z0, z1), (u0, u1, z0, z0 + w), (u0, u1, z1 - w, z1)]
    bs += [(u0 + (u1 - u0) * i / n - w / 2, u0 + (u1 - u0) * i / n + w / 2, z0, z1) for i in range(1, n)]
    if transom: bs.append((u0, u1, transom - w / 2, transom + w / 2))
    put = lambda b, d: (b[0], b[1], at - d, at + d, b[2], b[3]) if ax == 'x' else (at - d, at + d, b[0], b[1], b[2], b[3])
    boxes('frame', [put(b, d / 2) for b in bs], mat, .003)
    g = boxes('glass', [put((u0, u1, z0, z1), .004)], 'Glass', 0); g.visible_shadow = False


def curtain(ax, at, u0, u1, z0, z1, mat='Linen', waves=9, amp=.045):
    n = waves * 12; v, f = [], []
    for i in range(n + 1):
        u = u0 + (u1 - u0) * i / n; d = at + math.sin(i / 12 * math.tau) * amp + math.sin(i * .31) * .012
        for z in (z0, z1): v.append((u, d, z) if ax == 'x' else (d, u, z))
    f = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)]
    me = bpy.data.meshes.new('drape'); me.from_pydata(v, [], f); me.update(); me.materials.append(M[mat])
    for p in me.polygons: p.use_smooth = True
    s.collection.objects.link(bpy.data.objects.new('drape', me))


def glow(loc, size, energy, aim=(0, 0, -1), color=(1, .80, .58)):
    d = bpy.data.lights.new('fill', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = size; d.energy = energy; d.color = color
    o = bpy.data.objects.new('fill', d); s.collection.objects.link(o); o.location = loc; o.rotation_euler = Vector(aim).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False


SETS = {}


def take(key, prefixes, at, r):
    bpy.context.view_layer.update(); got = []
    for o in s.objects:
        if o.name.startswith(prefixes) and o.type in ('MESH', 'CURVE'):
            c = o.matrix_world @ (sum((Vector(q) for q in o.bound_box), Vector()) / 8)
            if math.hypot(c.x - at[0], c.y - at[1]) < r: got.append((o, o.matrix_world.copy()))
    SETS[key] = (got, Vector((at[0], at[1], 0)))


def place(key, loc, rot=0, k=1):
    got, o0 = SETS[key]; m = Matrix.Translation(loc) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Scale(k, 4) @ Matrix.Translation(-o0)
    for o, w in got:
        c = o.copy(); c.hide_render = False; s.collection.objects.link(c); c.parent = None; c.matrix_world = m @ w


def clear():
    """Keep the furniture and plants as stamps, then empty the stage."""
    SETS.clear()
    green = ('Olive', 'Pot', 'Pachira', 'Potted plant')
    take('olive', green, (.8, .85), 1.1); take('fig', green, (.55, 5.33), 1.0); take('palm', green, (16.5, 8.5), .95)
    take('palmy', ('Pachira',), (16.5, 8.5), .95); take('tree', ('Olive',), (6.0, -6.6), 2.2); take('tree2', ('Olive',), (10.6, -6.4), 1.9)
    take('bush', ('Garden bush', 'Garden shrub'), (4, -5.4), 1.3); take('bush2', ('Garden bush', 'Garden shrub'), (12, -5.4), 1.3)
    take('sofa', ('Sofa', 'Scatter'), (3.6, 4.3), 2.6); take('chair', ('Chair',), (8.62, 1.9), .55); take('lounge', ('Lounge',), (5, 1.6), 1.6)
    take('table', ('Travertine dining',), (9.4, 2.8), 2); take('coffee', ('Travertine coffee', 'Coffee', 'Bowl'), (3.4, 2.6), .9); take('vase', ('Vase',), (11.66, 2.38), .6)
    keep = {o.name for g, _ in SETS.values() for o, _ in g}
    for o in list(s.objects):
        if o.type == 'CAMERA' or o.name == 'Golden sun': continue
        if o.name in keep: o.hide_render = True
        else: bpy.data.objects.remove(o, do_unlink=True)


def sun(el, energy, az=(.46, -.89), color=(1, .86, .70), sky=1.15, turn=0):
    o = bpy.data.objects['Golden sun']; e = math.radians(el); d = Vector((az[0], az[1], 0)).normalized()
    o.rotation_euler = Vector((d.x * math.cos(e), d.y * math.cos(e), math.sin(e))).to_track_quat('Z', 'Y').to_euler()
    o.data.energy = energy; o.data.color = color
    next(n for n in s.world.node_tree.nodes if n.type == 'BACKGROUND').inputs[1].default_value = sky
    next(n for n in s.world.node_tree.nodes if n.type == 'MAPPING').inputs['Rotation'].default_value[2] = -s['sky_turn'] + turn


def dusk():
    """An evening sky drawn as a gradient: deep blue overhead, amber low down."""
    nt = s.world.node_tree; bg = next(n for n in nt.nodes if n.type == 'BACKGROUND')
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs[2], r.inputs[0]); nt.links.new(r.outputs[0], bg.inputs[0])
    e[0].position = 0; e[0].color = (.75, .33, .13, 1); e[1].position = .6; e[1].color = (.022, .055, .16, 1)
    for p, c in ((.10, (.62, .33, .20, 1)), (.24, (.17, .20, .33, 1))): q = e.new(p); q.color = c
    bg.inputs[1].default_value = 1.0; bpy.data.objects['Golden sun'].data.energy = 0


# the thing each hero marker points at, in metres
MARK = {
    'build-foundation': (0, 0, .5), 'build-frame': (4, -1.05, 5.4), 'build-walls': (3.6, 0, 2.0), 'build-done': (9.8, -1.3, 5.2),
    'extend-before': (9, -1.2, 4.05), 'extend-frame': (9.8, -1.2, 4.3), 'extend-done': (6, -1.2, 5.3), 'keys-dusk': (5.4, .1, 1.7),
    'wardrobe-closed': (2.1, 3, 1.2), 'wardrobe-open': (1.1, 3.1, 1.5), 'wardrobe-detail': (2.1, 3, .9),
    'office-shell': (12, 5, 1.5), 'office-services': (9, 7.4, 3.1), 'office-done': (6.6, 3, 1.0), 'office-meeting': (14.5, 7.4, 1.0), 'office-reception': (2.0, 8, 1.0),
    'reno-strip': (.1, 2.6, 1.4), 'reno-services': (.1, 2.9, 1.8), 'reno-done': (.1, 3, 2.3), 'living': (.2, 4.6, 2.6), 'dining': (9.4, 2.8, .8), 'bedroom': (14.5, 13.4, 2.0), 'kitchen': (14, 2.8, 1),
    'plan-cutaway': (3.6, 4.3, .8), 'materials': (.24, -.08, .03)}
MARK_TALL = {'office-done': (.78, .6)}          # where the phone picture crops the marked thing out
# what the phone picture is centred on, and how wide it looks (degrees across)
TALL = {'build': ((6, 1, 2.6), 44), 'extend': ((6.6, 1, 2.8), 44), 'keys': ((6.2, 1, 2.8), 43), 'wardrobe': ((2.3, 3.3, 1.3), 44), 'office': ((8.6, 5.2, 1.3), 46), 'office-meeting': ((13.6, 7.2, 1.3), 46), 'office-reception': ((1.6, 7.6, 1.3), 46), 'reno': ((.8, 3.9, 1.3), 46), 'living': ((.8, 3.6, 1.2), 46), 'plan': ((8, 6, 0), 46), 'materials': ((.14, 0, 0), 34), 'bedroom': (None, 46)}


def shot(name, cam, tgt, fov, exposure=.3):
    if ONLY and name not in ONLY: return
    from bpy_extras.object_utils import world_to_camera_view
    c = s.camera; c.data.sensor_fit = 'VERTICAL'; c.data.clip_end = 600; s.view_settings.exposure = exposure
    spots = json.loads((OUT / 'shots.json').read_text()) if (OUT / 'shots.json').exists() else {}
    tall = TALL.get(name) or TALL.get(name.split('-')[0]); views = [('', WIDTH, round(WIDTH * 9 / 16), tgt, fov)]
    if tall: views.append(('-tall', round(WIDTH * .47), round(WIDTH * .47 * 16 / 9), tall[0] or tgt, 2 * math.degrees(math.atan(math.tan(math.radians(tall[1] / 2)) * 16 / 9))))
    for suffix, w, h, at, f in views:
        s.render.resolution_x, s.render.resolution_y = w, h; c.data.angle_y = math.radians(f)
        c.location = cam; c.rotation_euler = (Vector(at) - Vector(cam)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.view_layer.update()
        q = world_to_camera_view(s, c, Vector(MARK[name])); spots[name + suffix] = list(MARK_TALL[name]) if suffix and name in MARK_TALL else [round(q.x, 4), round(1 - q.y, 4)]
        s.render.filepath = str(OUT / f'{name}{suffix}.png'); t = time.time(); bpy.ops.render.render(write_still=True); print('SHOT', name + suffix, round(time.time() - t), spots[name + suffix], flush=True)
    (OUT / 'shots.json').write_text(json.dumps(spots, indent=1))


# -------------------------------------------------------------------- villa
PL, G1, U0, U1, FY = .45, 3.55, 3.77, 6.85, -1.2          # plinth, ground ceiling, upper floor, upper ceiling, overhang
GX, GY, UX = (.15, 4.0, 8.0, 11.85), (.15, 4.5, 8.85), (4.0, 8.0, 11.9)
H_FRONT = [(.9, 3.5, PL, 3.05), (4.75, 6.05, PL, 2.85), (7.1, 11.1, PL, 3.05)]
H_WEST = [(1.6, 4.0, 1.25, 2.95), (6.0, 7.6, 1.25, 2.95)]
H_UFRONT = [(4.6, 7.5, U0, 6.35), (8.4, 11.3, U0 + .9, 6.35)]
H_UWEST = [(.6, 3.6, U0, 6.2), (5.6, 7.2, U0 + .9, 6.2)]


def starters(nodes, z0, z1): return tubes('rebar', [((x + dx, y + dy, z0), (x + dx * 1.0, y + dy, z1 + random.uniform(-.05, .05))) for x, y in nodes for dx in (-.09, 0, .09) for dy in (-.09, .09)], .009, 'Steel', 6)


def site(done):
    if done:
        box('lawn', -60, 70, -60, 70, -.3, 0, 'Lawn', 0)
        boxes('drive', [(4.35 + i * .0, 6.5, -14 + i * 1.02, -13.02 + i * 1.02, 0, .05) for i in range(12)], 'Limestone', .008)
        box('terrace', -.6, 12.6, -2.1, 0, 0, .28, 'Limestone', .01); box('step', 4.2, 6.7, -2.5, -2.1, 0, .14, 'Limestone', .01)
        for i in range(26):
            x = -.6 + i * .52
            if not 3.7 < x < 7.1: place(('bush', 'bush2')[i % 2], (x, -2.75 + random.uniform(-.2, .2), -.5), random.uniform(0, 6), random.uniform(.8, 1.1))
        for x, y, z in ((-.3, -2.6, 1.4), (2.9, -2.7, .9), (8.3, -2.75, .9), (12.4, -2.6, 1.7), (-1.0, 2.0, 1.6), (13, 3, 1.8)): place('palmy', (x, y, -.45), x * 2, z)
        for x, y, z in ((-4.2, 2.5, 1.9), (15.8, 1.5, 1.9), (-8, 9, 2.4), (18, 8, 2.4)):
            for j in range(3): place(('tree', 'tree2')[j % 2], (x, y, -.4), x + j * 2.1, z * (1 - j * .06))
        for i in range(60): place(('bush', 'bush2')[i % 2], (-15 + i * .75, 13.2, -.5), i * 1.7, 2.0)
    else:
        g = bpy.data.meshes.new('earth'); n = 170; w = 90
        v = [(x := (i / n - .5) * w + 5, y := (j / n - .5) * w, noise.fractal(Vector((x * .35, y * .35, 0)), 1, 2, 4) * (.13 if not (-1 < x < 13 and -2.2 < y < 10) else .03) - .05) for j in range(n + 1) for i in range(n + 1)]
        g.from_pydata(v, [], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]); g.materials.append(M['Earth'])
        for p in g.polygons: p.use_smooth = True
        s.collection.objects.link(bpy.data.objects.new('earth', g))
        random.seed(3)
        boxes('block stack', [(-4.4 + i * .41, -4.0 + i * .41, -4.6 + j * .21, -4.4 + j * .21, k * .205, .2 + k * .205) for i in range(4) for j in range(5) for k in range(5 if i < 3 else 3)], 'Block', .006)
        tubes('rebar bundle', [((8.5 + random.uniform(-.2, .2), -5.2 + i * .03, .12 + (i % 4) * .025), (14 + random.uniform(-.2, .2), -4.5 + i * .03, .12 + (i % 4) * .025)) for i in range(26)], .011, 'Steel', 6)
        boxes('sleepers', [(9.3, 9.4, -5.5, -4.2, 0, .11), (12.8, 12.9, -5.1, -3.7, 0, .11)], 'Ply')
        for i in range(11): soft_box('bag', (-1.3 + (i % 3) * .56, -3.9 + (i // 3 % 2) * .4, .09 + (i // 6) * .15), (.55, .38, .15), 'Sack', .06, .02, n=5, seed=i)
        boxes('planks', [(1.9 + random.uniform(-.05, .05), 4.6, -4.1 + i * .23, -3.89 + i * .23, .04 + (i % 2) * .045, .08 + (i % 2) * .045) for i in range(5)], 'Ply')
    # neighbourhood: a compound wall and planting hide the horizon
    boxes('compound', [(-16, 30, 14, 14.2, 0, 2.3), (-16, -15.8, -4, 14, 0, 2.3), (29.8, 30, -4, 14, 0, 2.3)], 'White wall' if done else 'Raw plaster', 0)
    for i, x in enumerate(range(-16, 32, 3)):
        for j in range(2): place(('tree', 'tree2')[(i + j) % 2], (x, 16.5 + i % 3, -.2), i * 1.3 + j * 2, 2.2 + (i % 4) * .2)


def frame(z0, z1, xs, ys, y0, props=False, e=.012):
    boxes('columns', [(x - .15 - e, x + .15 + e, y - .15 - e, y + .15 + e, z0, z1) for x in xs for y in ys], 'Concrete', .01)
    b = [(xs[0], xs[-1], y - .16, y + .16, z1 - .38, z1 - .002) for y in ys] + [(x - .16, x + .16, ys[0], ys[-1], z1 - .38, z1 - .004) for x in xs]
    boxes('beams', b, 'Concrete', .01)
    if props: tubes('props', [((x, y, z0), (x, y, z1)) for x in np.arange(xs[0] + .9, xs[-1], 1.25) for y in (1.4, 3, 6, 7.5) if x < 8], .03, 'Galv')


def scaffold(x0, x1, y, z1):
    xs = np.linspace(x0, x1, 6); zs = np.arange(1.9, z1 + .1, 1.9)
    seg = [((x, y + d, 0), (x, y + d, z1 + .9)) for x in xs for d in (0, -.9)] + [((x0 - .2, y + d, z), (x1 + .2, y + d, z)) for z in (*zs, *(zs + .95)) for d in (0, -.9)] + [((x, y, z), (x, y - .9, z)) for x in xs for z in zs]
    seg += [((xs[0], y - .9, 0), (xs[2], y - .9, zs[1])), ((xs[5], y - .9, 0), (xs[3], y - .9, zs[1]))]
    tubes('scaffold', seg, .024, 'Galv', 10)
    boxes('boards', [(x0, x1, y - .84 + i * .27, y - .6 + i * .27, z + .02, z + .06) for z in zs for i in range(3)], 'Ply')


def furnish(z, night):
    e = 1.0 if night else .75
    for x, y in ((2, 3), (9.5, 3), (5.5, 4)): glow((x, y, z + 2.9), (1.4, 1.4), 90 * e)


def ground(stage):
    if stage == 'foundation':
        boxes('plinth beams', [(-.004, 12.004, y - .15, y + .15, -.1, PL) for y in GY] + [(x - .15 + .004 * (x == 11.85), x + .15 - .004, .02, 8.98, -.1, PL - .004) for x in GX], 'Concrete', .012)
        boxes('poured', [(4.1, 7.9, .3, 4.4, .1, PL - .03), (4.1, 7.9, 4.6, 8.7, .1, PL - .03), (8.1, 11.7, 4.6, 8.7, .1, PL - .03)], 'Screed', .006)
        tubes('mesh', [((x, .3, .3), (x, 8.7, .3)) for x in np.arange(.4, 3.9, .2)] + [((.3, y, .32), (3.85, y, .32)) for y in np.arange(.4, 8.7, .2)] + [((x, .3, .3), (x, 4.4, .3)) for x in np.arange(8.2, 11.7, .2)] + [((8.1, y, .32), (11.7, y, .32)) for y in np.arange(.4, 4.4, .2)], .007, 'Steel', 5)
        starters([(x, y) for x in GX for y in GY], PL, 1.75)
        tubes('ties', [((x + sx * .1, y - .1, z), (x + sx * .1, y + .1, z)) for x in GX for y in GY for sx in (-1, 1) for z in (.65, .9, 1.15)] + [((x - .1, y + sy * .1, z), (x + .1, y + sy * .1, z)) for x in GX for y in GY for sy in (-1, 1) for z in (.65, .9, 1.15)], .006, 'Steel', 5)
        boxes('formwork', [(-.2, 4.2, -.045, -.02, -.05, .5), (-.2, -.17, 0, 4.6, -.05, .5)] + [(x, x + .06, -.1, -.045, -.05, .5) for x in np.arange(0, 4.2, .6)], 'Ply')
        for x, y in ((8, 0), (11.85, 4.5)): boxes('col form', [(x - .19, x - .16, y - .19, y + .19, PL, 2.1), (x + .16, x + .19, y - .19, y + .19, PL, 2.1), (x - .19, x + .19, y - .19, y - .16, PL, 2.1), (x - .19, x + .19, y + .16, y + .19, PL, 2.1)], 'Ply')
        return
    done = stage == 'done'
    box('plinth', -.02, 12.02, -.02, 9.02, -.1, PL, 'Limestone' if done else 'Concrete', .01)
    box('slab', -.05, 12.05, FY, 9.05, G1, U0, 'White wall' if done else 'Concrete', .01)
    if stage == 'frame':
        frame(PL, G1, GX, GY, 0, True)
        boxes('stair', [(5 + i * .27, 5.3 + i * .27, 6.2, 7.3, PL + i * .18, PL + .2 + i * .18) for i in range(11)], 'Concrete'); return
    m = 'White wall' if done else 'Block'
    if not done: frame(PL, G1, GX, GY, 0)
    wall('front', 'x', .1, 0, 12, PL, G1, 'Travertine' if done else m, H_FRONT); wall('west', 'y', .1, .2, 8.8, PL, G1, 'Travertine' if done else m, H_WEST)
    wall('back', 'x', 8.9, 0, 12, PL, G1, m); wall('east', 'y', 11.9, .2, 8.8, PL, G1, m); wall('mid', 'y', 6.6, .2, 9, PL, G1, m, [(4, 5.4, PL, 2.8)])
    if not done:
        boxes('lintels', [(h[0] - .2, h[1] + .2, -.005, .205, h[3], h[3] + .15) for h in H_FRONT], 'Concrete'); return
    box('floor', .2, 11.8, .2, 8.8, PL, PL + .02, 'Oak', 0)
    window('x', .1, H_FRONT[0], 2); window('x', .1, H_FRONT[2], 3); window('y', .1, H_WEST[0], 2); window('y', .1, H_WEST[1], 1)
    d = H_FRONT[1]; boxes('door', [(d[0] + .06 + i * .118, d[0] + .17 + i * .118, .06, .12, PL + .02, d[3] - .06) for i in range(10)], 'Walnut', .006); boxes('door frame', [(d[0], d[0] + .06, 0, .2, PL, d[3]), (d[1] - .06, d[1], 0, .2, PL, d[3]), (d[0], d[1], 0, .2, d[3] - .06, d[3])], 'Black metal'); box('pull', d[1] - .22, d[1] - .19, -.0, .04, 1.0, 2.1, 'Bronze')
    boxes('soffit', [(-.0 + i * .15, .143 + i * .15, FY + .03, -.01, G1 - .025, G1 - .001) for i in range(80)], 'Walnut', .002)
    boxes('soffit lights', [(x - .05, x + .05, -.7, -.6, G1 - .032, G1 - .026) for x in (1, 2.8, 5.4, 7.6, 9.1, 10.6)], 'Glow', 0)
    for x in (1, 2.8, 5.4, 7.6, 9.1, 10.6): glow((x, -.65, G1 - .05), (.12, .12), 14)
    furnish(PL, True); place('sofa', (2.3, 5.2, PL), 0); place('table', (9.2, 3.6, PL), math.pi / 2); place('fig', (10.9, 1.2, PL)); place('olive', (.9, 1.1, PL))
    for x in (8.4, 9.2, 10): place('chair', (x, 2.6, PL), math.pi)
    curtain('x', .42, .95, 1.6, PL + .02, 3.1); curtain('x', .42, 10.4, 11.05, PL + .02, 3.1)


def upper(stage):
    if stage == 'none':
        boxes('parapet', [(-.05, 12.05, FY, FY + .15, U0, U0 + .55), (-.05, 12.05, 8.9, 9.05, U0, U0 + .55), (-.05, .1, FY + .15, 8.9, U0, U0 + .55), (11.9, 12.05, FY + .15, 8.9, U0, U0 + .55)], 'White wall', .01)
        boxes('coping', [(-.08, 12.08, FY - .03, FY + .18, U0 + .55, U0 + .6), (-.08, .13, FY + .18, 9, U0 + .55, U0 + .6), (11.87, 12.08, FY + .18, 9, U0 + .55, U0 + .6)], 'Ext Fascia'); return
    done = stage == 'done'; ys = (FY + .15, 4.5, 8.85)
    if stage == 'start':
        starters([(x, y) for x in UX for y in ys], U0, 5.0); return
    box('roof', 3.8, 12.1, FY - .05, 9.05, U1, U1 + .2, 'White wall' if done else 'Concrete', .01)
    if stage in ('frame', 'walls'):
        frame(U0, U1, UX, ys, FY); starters([(x, y) for x in UX for y in ys], U1 + .2, U1 + .75)
        if stage == 'frame': return
    m = 'White wall' if done else 'Block'
    wall('u front', 'x', FY + .1, 3.85, 12.05, U0, U1, m, H_UFRONT); wall('u west', 'y', 3.95, FY + .2, 8.8, U0, U1, m, H_UWEST); wall('u back', 'x', 8.9, 3.85, 12.05, U0, U1, m); wall('u east', 'y', 11.95, FY + .2, 8.8, U0, U1, m)
    if not done:
        boxes('lintels', [(h[0] - .2, h[1] + .2, FY - .005, FY + .205, h[3], h[3] + .15) for h in H_UFRONT], 'Concrete'); return
    boxes('roof fascia', [(3.72, 12.18, FY - .12, FY + .1, U1 - .02, U1 + .34), (3.72, 3.9, FY + .1, 9.1, U1 - .02, U1 + .34), (12, 12.18, FY + .1, 9.1, U1 - .02, U1 + .34)], 'Ext Fascia', .006)
    boxes('slab edge', [(-.09, 12.09, FY - .04, FY, G1 - .02, U0 + .02), (-.09, -.05, FY, 9.05, G1 - .02, U0 + .02)], 'Ext Fascia', .004)
    window('x', FY + .1, H_UFRONT[0], 3); window('x', FY + .1, H_UFRONT[1], 2); window('y', 3.95, H_UWEST[0], 3); window('y', 3.95, H_UWEST[1], 1)
    boxes('screen', [(8.05 + i * .125, 8.11 + i * .125, FY - .14, FY - .03, U0 + .03, U1 - .03) for i in range(31)], 'Walnut', .005)
    boxes('screen rail', [(8.0, 11.9, FY - .06, FY - .02, z, z + .05) for z in (U0 + .3, U1 - .35)], 'Black metal')
    boxes('rail', [(4.5, 7.6, FY - .09, FY - .04, U0 + 1.0, U0 + 1.05), (-.02, 3.85, FY + .02, FY + .07, U0 + 1.0, U0 + 1.05), (-.02, .03, FY, 9, U0 + 1.0, U0 + 1.05)] + [(x, x + .04, FY - .08, FY - .05, U0, U0 + 1) for x in (4.5, 6.03, 7.56)], 'Black metal')
    for b in ((4.5, 7.6, FY - .07, FY - .06, U0 + .05, U0 + 1), (0, 3.8, FY + .04, FY + .05, U0 + .05, U0 + 1), (0, .01, FY, 9, U0 + .05, U0 + 1)): box('rail glass', *b, 'Glass', 0).visible_shadow = False
    box('u floor', 4, 11.9, FY + .2, 8.8, U0, U0 + .02, 'Oak', 0); glow((6, 2.5, U1 - .1), (1.5, 1.5), 110); glow((10, 2.5, U1 - .1), (1.5, 1.5), 90)
    curtain('x', FY + .4, 4.65, 5.35, U0 + .02, U1 - .3); curtain('x', FY + .4, 6.9, 7.45, U0 + .02, U1 - .3); place('lounge', (6.4, 1.4, U0), .8); place('palm', (1.1, .6, U0 + .02), 0, 1.0); place('lounge', (2.4, 1.9, U0), 2.4)
    box('u wall art', 6, 7.4, 8.6, 8.7, 5, 6.1, 'Walnut')


CAM_V = ((-6.4, -15.6, 3.6), (3.1, 1.0, 2.9), 41)
CAM_E = ((15.6, -16.6, 2.4), (3.6, 1.0, 3.3), 40)


def villa_done(night=False, turn=0):
    load(); clear(); site(True); ground('done'); upper('done')
    if not night: sun(24, 4.4, turn=turn); return
    dusk()
    for x, y in ((-4.2, 2), (15.8, 1), (-.4, -3.2), (3, -3.3), (7.6, -3.3), (12.3, -3.2)): glow((x, y, .06), (.25, .25), 26, (0, .15, 1))
    for i in range(6):
        for x in (4.15, 6.7): box('bollard', x, x + .05, -13 + i * 1.8, -12.95 + i * 1.8, 0, .38, 'Black metal'); glow((x + .02, -12.97 + i * 1.8, .36), (.12, .12), 3)


def villa():
    for name, g, u in (('build-foundation', 'foundation', None), ('build-frame', 'frame', 'frame'), ('build-walls', 'walls', 'walls')):
        if ONLY and name not in ONLY: continue
        load(); clear(); sun(38, 4.2, (-.35, -.9), sky=.9, turn=1.9); site(False); ground(g)
        if u: upper(u)
        if g == 'walls': scaffold(4.2, 11.6, FY - .25, 5.7)
        shot(name, *CAM_V)
    if not ONLY or {'build-done', 'extend-done'} & set(ONLY): villa_done(turn=1.9); shot('build-done', *CAM_V); sun(24, 4.4); shot('extend-done', *CAM_E)
    if not ONLY or {'keys-dusk'} & set(ONLY): villa_done(True); shot('keys-dusk', (1.4, -17.2, 1.6), (4.1, 1.0, 3.2), 41, .7)
    for name, u in (('extend-before', 'none'), ('extend-frame', 'walls')):
        if ONLY and name not in ONLY: continue
        load(); clear(); sun(24, 4.2); site(True); ground('done'); upper(u)
        if u == 'walls': scaffold(4.2, 11.6, FY - .25, 5.7)
        shot(name, *CAM_E)


# ---------------------------------------------------------------- wardrobe
def hang(x0, x1, y, z, long=1.0, seed=0):
    """A rail of clothes: soft, thin and never two alike."""
    rnd = random.Random(seed); x = x0 + .06
    tubes('hang rail', [((x0, y, z), (x1, y, z))], .012, 'Bronze', 12)
    while x < x1 - .05:
        w = rnd.uniform(.028, .05); h = long * rnd.uniform(.86, 1.0)
        soft_box('garment', (x, y, z - .09 - h / 2), (.46, w, h), rnd.choice(('Linen', 'Paper', 'Oat velvet', 'Fabric stone', 'Fabric ink', 'Fabric rust', 'Fabric stone', 'Paper')), w * .48, .012, rot=math.pi / 2 + rnd.uniform(-.07, .07), wrinkle=.02, n=9, seed=rnd.random() * 9)
        tubes('hook', [((x, y, z), (x, y, z - .07)), ((x, y - .17, z - .11), (x, y, z - .07)), ((x, y + .17, z - .11), (x, y, z - .07))], .004, 'Bronze', 6)
        x += w + rnd.uniform(.012, .035)


def folded(x, y, z, n, seed=0):
    rnd = random.Random(seed)
    for i in range(n): soft_box('fold', (x + rnd.uniform(-.01, .01), y, z + .03 + i * .052), (.30, .34, .05), rnd.choice(('Linen', 'Paper', 'Fabric stone', 'Oat velvet', 'Fabric ink')), .022, .004, rot=rnd.uniform(-.03, .03), wrinkle=.006, n=7, seed=i + seed)


def wardrobe(closed):
    load(); clear()
    bpy.data.objects.remove(bpy.data.objects['Golden sun'])
    W = [0, .55, 1.6, 2.65, 3.7, 4.75]; y0, y1, top, loft = 3.0, 3.6, 2.72, 2.2
    box('floor', -3, 8, -4, 3.7, -.05, 0, 'Oak', 0); boxes('floor boards', [(-3 + i * .18, -2.823 + i * .18, -4, 3.7, 0, .012) for i in range(62)], 'Oak', .002)
    boxes('room', [(-3, -.02, 3.0, 3.7, 0, 2.95), (4.8, 8, 3.0, 3.7, 0, 2.95), (-3, 8, 3.62, 3.75, 0, 2.95), (-.02, 4.8, 3.0, 3.61, 2.74, 2.95)], 'White wall', .003)
    box('ceiling', -3, 8, -4, 3.7, 2.95, 3.05, 'White wall', 0); wall('right', 'y', 6.6, -4, 3.7, 0, 2.95, 'White wall', [(-1.5, 1.6, .5, 2.6)]); window('y', 6.6, (-1.5, 1.6, .5, 2.6), 2); curtain('y', 6.42, -2.1, -1.2, 0, 2.9); curtain('y', 6.42, 1.4, 2.3, 0, 2.9)
    box('left', -3.1, -3, -4, 3.7, 0, 2.95, 'White wall', 0)
    boxes('carcass', [(x - .01, x + .01, y0, y1, .08, top) for x in W] + [(0, 4.75, y0, y1, .08, .1), (0, 4.75, y0, y1, top - .02, top), (0, 4.75, y1 - .01, y1, .08, top), (.55, 4.75, y0 + .02, y1, loft, loft + .02)], 'Walnut', .001)
    box('kick', 0, 4.75, y0 + .05, y0 + .07, 0, .08, 'Black metal')
    sh = [(0, .55, y0 + .02, y1, z, z + .02) for z in (.5, .9, 1.3, 1.7, 2.1)] + [(1.6, 2.65, y0 + .02, y1, 1.05, 1.07)] + [(3.7, 4.75, y0 + .02, y1, z, z + .02) for z in (.75, 1.1, 1.45, 1.8)]
    boxes('shelves', sh, 'Walnut', .001); boxes('shelf led', [(a + .03, b - .03, c + .015, c + .03, z - .006, z - .001) for a, b, c, _, z, _ in sh], 'Glow', 0)
    boxes('bay led', [(W[i] + .03, W[i + 1] - .03, y0 + .05, y0 + .065, loft - .008, loft - .001) for i in (1, 2, 3)], 'Glow', 0)
    for i in (1, 2, 3): glow(((W[i] + W[i + 1]) / 2, y0 + .12, loft - .03), (.9, .04), 9, (0, .35, -1))
    place('vase', (.28, 3.3, .92 - .82 + .01)); folded(.27, 3.33, 1.32, 3, 4); folded(.27, 3.33, .52, 4, 9)
    boxes('books', [(.1 + i * .035, .13 + i * .035, 3.2, 3.42, 1.72, 1.72 + (.22, .26, .2, .24)[i % 4]) for i in range(8)], 'Book cream', .002)
    soft_box('bag', (.27, 3.32, 2.24), (.34, .16, .22), 'Fabric rust', .05, .01, n=8)
    if closed:
        d = []; flute = []; rail = []
        for i in range(1, 5):
            for j in range(2):
                x0 = W[i] + j * .525 + .003; x1 = x0 + .519; d.append((x0, x1, y0 - .02, y0, loft + .012, top))
                if i in (1, 4): d.append((x0, x1, y0 - .02, y0, .1, loft + .006))
                elif i == 2: d.append((x0, x1, y0 - .012, y0, .1, loft + .006)); flute += [(x0 + .004 + k * .0347, x0 + .029 + k * .0347, y0 - .03, y0 - .012, .1, loft + .006) for k in range(15)]
                else: rail.append((x0, x1, y0 - .02, y0, .1, loft + .006))
        boxes('shutters', d, 'Walnut', .0015); boxes('flutes', flute, 'Walnut', .005)
        for b in rail: boxes('mirror', [(b[0] + .02, b[1] - .02, b[2], b[3], b[4] + .02, b[5] - .02)], 'Mirror', 0); boxes('mirror frame', [(b[0], b[0] + .02, *b[2:]), (b[1] - .02, b[1], *b[2:]), (b[0], b[1], b[2], b[3], b[4], b[4] + .02), (b[0], b[1], b[2], b[3], b[5] - .02, b[5])], 'Black metal', .001)
        boxes('pulls', [(W[i] + .525 + s_ - .008, W[i] + .525 + s_ + .008, y0 - .05, y0 - .02, .85, 1.55) for i in (1, 2, 4) for s_ in (-.045, .045)], 'Bronze', .003)
    else:
        hang(.57, 1.58, 3.32, 2.08, 1.32, 1); hang(1.62, 2.63, 3.32, 2.08, .82, 2); hang(2.67, 3.68, 3.32, 2.08, .95, 3)
        for z in (1.82, 1.47, 1.12, .77):
            for k, x in enumerate((3.93, 4.52)): folded(x, 3.32, z, 3 + (k + int(z * 10)) % 3, int(z * 100) + k)
        boxes('drawers', [(a + .008, b - .008, y0 - .0, y0 + .5, z, z + h) for a, b in ((1.61, 2.64),) for z, h in ((.11, .3), (.42, .3), (.73, .3))] + [(2.668, 3.682, y0, y0 + .5, z, z + .3) for z in (.11, .42)] + [(3.718, 4.732, y0, y0 + .5, z, z + .3) for z in (.11, .42)], 'Oak', .003)
        boxes('drawer pull', [(a, b, y0 - .012, y0, z, z + .012) for a, b, zs in ((1.62, 2.63, (.4, .71, 1.02)), (2.67, 3.68, (.4, .71)), (3.72, 4.73, (.4, .71))) for z in zs], 'Bronze', .002)
        for x, m in ((.85, 'Fabric rust'), (1.12, 'Fabric ink'), (1.38, 'Fabric stone')):
            for q in (-.05, .05): soft_box('shoe', (x + q, 3.25, .15), (.085, .26, .1), m, .04, .01, n=7, seed=x)
        for i, x in enumerate((.85, 1.35, 2.1, 3.0, 3.45, 4.2)): soft_box('loft box', (x, 3.32, loft + .16), (.42, .4, .26), ('Linen', 'Fabric stone')[i % 2], .02, .004, n=6, wrinkle=.002)
    soft_box('rug', (2.6, 1.0, .02), (3.6, 2.3, .03), 'Rug', .012, 0, n=14); soft_box('bench', (3.3, 1.35, .43), (1.25, .46, .14), 'Boucle', .06, .02, n=14)
    tubes('bench leg', [((x, y, .02), (x, y, .37)) for x in (2.8, 3.8) for y in (1.2, 1.5)], .014, 'Bronze', 12); place('olive', (5.6, 2.6, .01), 1, 1.0)
    glow((6.2, .1, 1.6), (2.8, 2.0), 170, (-1, .25, -.1), (1, .93, .85)); glow((2, .4, 2.9), (3, 2), 38)
    boxes('spots', [(x - .04, x + .04, 2.2, 2.28, 2.94, 2.952) for x in (.3, 1.6, 2.9, 4.2)], 'Glow', 0)
    for x in (.3, 1.6, 2.9, 4.2): glow((x, 2.2, 2.92), (.07, .07), 16, (0, .35, -1))


def wardrobes():
    cam = ((.55, -1.55, 1.5), (1.4, 3.3, 1.38), 46)
    if not ONLY or 'wardrobe-closed' in ONLY: wardrobe(True); shot('wardrobe-closed', *cam, .35)
    if not ONLY or {'wardrobe-open', 'wardrobe-detail'} & set(ONLY): wardrobe(False); shot('wardrobe-open', *cam, .35); shot('wardrobe-detail', (1.55, 1.55, 1.35), (2.2, 3.4, 1.12), 40, .35)


# ------------------------------------------------------------------ office
def task_chair(x, y, r):
    m = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(r, 4, 'Z')
    p = [soft_box('seat', (0, 0, .48), (.48, .47, .08), 'Fabric ink', .035, .012, n=8), soft_box('back', (0, .25, .82), (.44, .06, .5), 'Fabric ink', .03, .008, tilt=-.12, bend=-.05, n=8)]
    p.append(tubes('base', [((0, 0, .08), (0, 0, .45)), ((0, .2, .5), (0, .27, .7))] + [((0, 0, .09), (.29 * math.cos(q), .29 * math.sin(q), .05)) for q in (i * math.tau / 5 for i in range(5))], .02, 'Black metal', 10))
    bpy.context.view_layer.update()
    for o in p: o.matrix_world = m @ o.matrix_world


def office(stage):
    load(); clear(); sun(30, 5, (-.25, -.95), (1, .9, .78), 1.4)
    L, D, H = 17, 10, 3.7; done = stage == 'done'
    box('ground', -60, 80, -60, 60, -4.2, -4, 'Lawn', 0)
    for i, x in enumerate(range(-4, 24, 3)):
        for j in range(2): place(('tree', 'tree2')[(i + j) % 2], (x, -7 - i % 2 * 2, -3.6), i + j * 2, 2.6)
    box('slab', -.3, L + .3, -.3, D + .3, -.3, 0, 'Screed', 0); box('soffit', -.3, L + .3, -.3, D + .3, H, H + .3, 'Concrete', 0)
    boxes('ribs', [(x - .15, x + .15, 0, D, H - .35, H) for x in (4.2, 8.5, 12.8)], 'Concrete', .01); boxes('cols', [(x - .2, x + .2, y - .2, y + .2, 0, H - .01) for x in (4.2, 8.5, 12.8) for y in (.35, 9.6)], 'Concrete', .012)
    wm = 'White wall' if done else 'Block'
    wall('n', 'x', D + .1, 0, L, 0, H, wm); wall('w', 'y', -.1, 0, D, 0, H, wm); wall('e', 'y', L + .1, 0, D, 0, H, wm)
    boxes('sill', [(0, L, -.15, 0, 0, .35), (0, L, -.15, 0, H - .4, H)], 'White wall' if done else 'Concrete', .005)
    if stage != 'shell': window('x', -.08, (0, L, .35, H - .4), 10, transom=2.6)
    if stage != 'shell':
        tubes('duct', [((.2, 7.4, H - .62), (L - .2, 7.4, H - .62))], .21, 'Galv', 40); tubes('duct rings', [((x, 7.4, H - .62), (x + .03, 7.4, H - .62)) for x in np.arange(.8, L, 1.3)], .222, 'Galv', 40)
        tubes('branches', [((x, 7.4, H - .62), (x, 4.9, H - .62)) for x in (2.4, 6.4, 10.4)], .11, 'Galv', 24); tubes('sprinkler', [((.2, 2.2, H - .2), (L - .2, 2.2, H - .2))] + [((x, 2.2, H - .2), (x, 2.2, H - .33)) for x in np.arange(1.5, L, 2.4)], .02, 'Conduit', 10)
        boxes('tray', [(.2, L - .2, 4.0, 4.03, H - .5, H - .43), (.2, L - .2, 4.27, 4.3, H - .5, H - .43)] + [(x, x + .03, 4, 4.3, H - .5, H - .49) for x in np.arange(.3, L, .3)], 'Galv', 0)
    if stage == 'shell':
        tubes('props', [((x, y, 0), (x, y, H)) for x in (10.2, 11.4, 14, 15.3) for y in (2.5, 5, 7.5)], .03, 'Galv'); boxes('stack', [(6.4 + i * .41, 6.8 + i * .41, 7.9 + j * .21, 8.1 + j * .21, k * .205, .2 + k * .205) for i in range(4) for j in range(4) for k in range(4 if i else 2)], 'Block', .006)
        for i in range(9): soft_box('bag', (9.2 + (i % 3) * .56, 8.3, .09 + i // 3 * .15), (.55, .38, .15), 'Sack', .06, .02, n=5, seed=i)
    if stage == 'services':
        gy, gx = 5.6, 11.6
        boxes('studs', [(x, x + .05, gy, gy + .07, 0, 2.9) for x in np.arange(gx, L, .6)] + [(gx, gx + .07, y, y + .05, 0, 2.9) for y in np.arange(gy, D, .6)] + [(gx, L, gy, gy + .07, z, z + .05) for z in (0, 1.4, 2.85)] + [(gx, gx + .07, gy, D, z, z + .05) for z in (0, 1.4, 2.85)], 'Galv', 0); boxes('board', [(13.4, 15.8, gy - .015, gy, 0, 2.9)], 'White wall')
        tubes('drops', [((x, 4.15, H - .5), (x, 4.15, .3)) for x in (5.2, 8.6)], .016, 'Conduit'); boxes('boxes', [(x - .15, x + .15, 4.0, 4.3, .0, .3) for x in (5.2, 8.6)], 'Ply'); boxes('ply', [(6.6, 9.0, 8.4, 9.6, .03 + i * .025, .05 + i * .025) for i in range(12)], 'Ply'); boxes('coil', [(9.6, 10.2, 8.6, 9.2, 0, .35)], 'Bucket', .05)
        tubes('ladder', [((7.0, 6.6, 0), (7.25, 6.6, 2.4)), ((7.0, 7.05, 0), (7.25, 7.05, 2.4)), ((7.75, 6.6, 0), (7.3, 6.6, 2.4)), ((7.75, 7.05, 0), (7.3, 7.05, 2.4))] + [((7.0 + z * .104, 6.6, z), (7.0 + z * .104, 7.05, z)) for z in np.arange(.3, 2.4, .3)], .022, 'Galv')
    if done:
        box('carpet', .02, 11.5, .02, 6.9, 0, .012, 'Carpet', 0); box('walk', .02, L, 6.9, D, 0, .014, 'Oak', 0); box('carpet2', 11.5, L, .02, 6.9, 0, .012, 'Carpet', 0)
        for x in (3.4, 6.6, 9.8):       # benches of desks running towards the glass
            boxes('desk', [(x - .78, x - .02, .9, 5.3, .72, .75), (x + .02, x + .78, .9, 5.3, .72, .75)], 'Oak', .004); boxes('legs', [(x - .74, x + .74, y, y + .05, .0 + .012, .72) for y in (.95, 3.07, 5.2)], 'Black metal'); boxes('screen divider', [(x - .015, x + .015, 1, 5.2, .75, 1.12)], 'Felt', .006)
            for y in (1.65, 3.1, 4.55):
                for q in (-1, 1):
                    boxes('monitor', [(x + q * .24 - .012, x + q * .24 + .012, y - .33, y + .33, .93, 1.31)], 'Screen', .006); boxes('stand', [(x + q * .23 - .02, x + q * .23 + .02, y - .03, y + .03, .75, .98), (x + q * .3 - .1, x + q * .3 + .08, y - .12, y + .12, .75, .76)], 'Black metal'); boxes('kit', [(x + q * .52 - .07, x + q * .52 + .07, y - .2, y + .2, .75, .765)], 'Porcelain'); task_chair(x + q * 1.12, y + random.uniform(-.1, .1), -q * math.pi / 2 + random.uniform(-.35, .35))
            boxes('pendant', [(x - .03, x + .03, 1.0, 5.2, 2.55, 2.61)], 'Black metal'); boxes('pendant glow', [(x - .025, x + .025, 1.02, 5.18, 2.544, 2.55)], 'Glow', 0); tubes('wires', [((x, y, 2.6), (x, y, H)) for y in (1.5, 4.7)], .004, 'Black metal', 6); glow((x, 3.1, 2.52), (.1, 4.0), 60)
        gx, gy = 12.0, 5.2                # meeting room behind black-framed glass
        window('y', gx, (gy, D, .02, 2.9), 5, transom=2.2); window('x', gy, (gx, L, .02, 2.9), 5, transom=2.2); box('bulkhead', gx - .05, L, gy - .05, D, 2.9, 3.0, 'White wall'); box('m carpet', gx, L, gy, D, .012, .025, 'Fabric stone', 0)
        boxes('m table', [(13.3, 16.1, 7.0, 8.2, .72, .76)], 'Walnut', .01); boxes('m leg', [(13.8, 14.0, 7.3, 7.9, 0, .72), (15.4, 15.6, 7.3, 7.9, 0, .72)], 'Black metal')
        for x in (13.7, 14.7, 15.7): place('chair', (x, 6.65, 0), math.pi); place('chair', (x, 8.55, 0), 0)
        boxes('m slats', [(L - .06, L, 5.4 + i * .09, 5.45 + i * .09, .02, 2.9) for i in range(50)], 'Walnut', .003); boxes('m tv', [(L - .12, L - .07, 6.7, 8.5, 1.1, 2.1)], 'Screen', .006); glow((14.7, 7.6, 2.85), (2.4, .3), 85); boxes('m pendant', [(13.4, 16, 7.57, 7.63, 2.2, 2.26)], 'Glow', .003)
        boxes('baffles', [(x, x + .04, 1, 6.2, H - .75, H - .45) for x in np.arange(.8, 11.6, .55)], 'Felt', .004)
        # reception: a stone desk against a slatted wall
        boxes('r slats', [(.0, .06, 6.6 + i * .09, 6.65 + i * .09, .014, 3.1) for i in range(37)], 'Walnut', .003); box('r desk', 1.7, 2.35, 7.0, 9.4, .014, 1.08, 'Travertine', .02); box('r top', 1.62, 2.43, 6.92, 9.48, 1.08, 1.12, 'Walnut', .006); boxes('r led', [(2.36, 2.37, 7.05, 9.35, .03, .05)], 'Glow', 0)
        for y in (7.5, 8.2, 8.9): tubes('r wire', [((2.05, y, 2.15), (2.05, y, H))], .005, 'Black metal', 6); tubes('r lamp', [((2.05, y, 1.98), (2.05, y, 2.16))], .07, 'Stone', 32); glow((2.05, y, 1.95), (.1, .1), 14)
        place('vase', (2.0, 9.1, 1.12 - .82 + .012)); glow((.5, 8.2, 3.3), (.2, 3), 45, (-.5, 0, -1)); place('lounge', (7.4, 9.0, .014), 2.6); place('lounge', (8.9, 9.0, .014), 3.5)
        for x, y, k in ((11.4, 6.2, 'olive'), (.7, 5.7, 'palm'), (11.3, 9.3, 'fig'), (11.4, 1, 'palm')): place(k, (x, y, .014), x, 1.25)
        for x in (3.5, 7, 10.2): glow((x, 8.6, 3.2), (.3, .3), 45)
    else: glow((8, 6.5, 3.2), (6, 3), 70, color=(1, .92, .82))


def offices():
    cam = ((3.0, 8.75, 1.62), (9.6, 5.0, 1.45), 52)
    for n in ('shell', 'services'):
        if not ONLY or f'office-{n}' in ONLY: office(n); shot(f'office-{n}', *cam, .9)
    if not ONLY or {'office-done', 'office-meeting', 'office-reception'} & set(ONLY):
        office('done'); shot('office-done', *cam, .75); shot('office-meeting', (8.9, 8.7, 1.55), (13.6, 6.9, 1.3), 46, .7); shot('office-reception', (7.4, 5.6, 1.5), (.9, 7.4, 1.35), 46, .7)


# ------------------------------------------------- renovation and interiors
CAM_R = ((7.5, .95, 1.6), (2.4, 3.95, 1.32), 52)


def strip(stage):
    """The living room taken back to its shell (0), then with services in (1)."""
    load()
    walls_ = ('facade', 'partition', 'dividing', 'screen', 'service wall', 'Continuous', 'Glazing', 'jamb', 'Opening lintel', 'Reveal', 'Stone sill', 'roof', 'Ext', 'deck', 'Lawn', 'pool', 'Terrace joint', 'Garden', 'Olive', 'Planter')
    for o in list(s.objects):
        if o.type == 'CAMERA' or o.name == 'Golden sun': continue
        c = o.matrix_world @ (sum((Vector(q) for q in o.bound_box), Vector()) / 8) if o.type != 'LIGHT' else o.matrix_world.translation
        if o.type == 'LIGHT' or (0 < c.x < 12.3 and 0 < c.y < 6.2 and not any(k in o.name for k in walls_[:12])) or (o.name.startswith(('Olive', 'Stone floor joint', 'Ceiling')) and 0 < c.y < 6.5): bpy.data.objects.remove(o, do_unlink=True); continue
        if o.name.startswith('Continuous floor'): o.data.materials[0] = M['Screed']
        elif o.name.startswith('Continuous ceiling'): o.data.materials[0] = M['Concrete']
        elif o.name.startswith(('South gallery', 'West facade', 'Kitchen screen', 'South facade')): o.data.materials[0] = M['Raw plaster']
    rnd = random.Random(5)
    if stage == 0:
        n = 40; bs = []
        for i in range(n):              # plaster hacked off, blocks showing
            y = .1 + i * 5.8 / n; bs.append((.095, .112, y, y + 5.8 / n, 0, 2.35 + .5 * noise.noise(Vector((y * 1.3, 0, 0))) + .22 * noise.noise(Vector((y * 5, 3, 0)))))
        boxes('blocks', bs, 'Block', 0)
        bs = []
        for i in range(26): x = .1 + i * .085; bs.append((x, x + .085, 5.885, 5.905, 0, 1.5 + .6 * noise.noise(Vector((x * 1.8, 7, 0)))))
        boxes('blocks2', bs, 'Block', 0)
        for i in range(150):
            q = rnd.uniform(.03, .13); x, y = .55 + abs(rnd.gauss(0, .6)), rnd.uniform(.7, 5.2); h = max(0, .28 - x * .22) * rnd.random(); boxes('rubble', [(x, x + q, y, y + q * 1.3, h, h + q * .7)], rnd.choice(('Block', 'Raw plaster', 'Concrete')), .012).rotation_euler = (0, 0, 0)
    else:
        for y in (1.2, 2.9, 4.6): tubes('conduit', [((.13, y, .45), (.13, y, 3.05))], .013, 'Conduit', 10); boxes('back box', [(.1, .15, y - .1, y + .1, .35, .5)], 'Galv')
        tubes('conduit2', [((x, 5.87, 1.2), (x, 5.87, 3.05)) for x in (1.2, 1.28, 5.9)], .013, 'Conduit', 10); boxes('back box2', [(1.14, 1.34, 5.85, 5.89, 1.1, 1.25), (5.82, 5.98, 5.85, 5.89, 1.1, 1.25)], 'Galv')
        tubes('ceiling wires', [((x, .3, 2.98), (x, 5.8, 2.98)) for x in (2.2, 4.6, 7)], .012, 'Conduit')
        boxes('ceiling grid', [(x, x + .05, .15, 5.85, 2.78, 2.82) for x in np.arange(.3, 11.8, .6)] + [(.15, 11.8, y, y + .04, 2.82, 2.86) for y in np.arange(.4, 5.9, 1.2)], 'Galv', 0); boxes('ceiling boards', [(.15, 2.9, .15, 5.85, 2.765, 2.779), (2.92, 5.3, 3.2, 5.85, 2.765, 2.779)], 'White wall', .002)
        tubes('hangers', [((x, y, 2.85), (x, y, 3.06)) for x in np.arange(.6, 11.8, 1.2) for y in np.arange(.42, 5.9, 1.2)], .006, 'Galv', 6)
        tiles = [(.12 + i * .804, .92 + i * .804, 5.08 - j * .804, 5.88 - j * .804, 0, .022) for i in range(9) for j in range(6) if i + j < 7]; boxes('tiles', tiles, 'Limestone', .003); boxes('tile stack', [(5.6, 6.4, 1.6, 2.4, .0 + k * .024, .02 + k * .024) for k in range(9)], 'Limestone', .003)
    lx, ly = 3.0, 4.75
    tubes('ladder', [((lx, ly, 0), (lx + .28, ly, 2.2)), ((lx, ly + .48, 0), (lx + .28, ly + .48, 2.2)), ((lx + .85, ly, 0), (lx + .33, ly, 2.2)), ((lx + .85, ly + .48, 0), (lx + .33, ly + .48, 2.2))] + [((lx + z * .127, ly, z), (lx + z * .127, ly + .48, z)) for z in np.arange(.28, 2.2, .28)], .022, 'Galv'); boxes('ladder top', [(lx + .2, lx + .42, ly - .03, ly + .51, 2.2, 2.23)], 'Galv')
    for i in range(7): soft_box('bag', (1.35 + (i % 2) * .56, 5.35 - (i // 4) * .0, .1 + (i // 2) * .16), (.55, .4, .16), 'Sack', .065, .02, n=6, seed=i, wrinkle=.012)
    for x, y in ((4.5, 3.6), (4.85, 3.85), (2.35, 3.3)): tubes('bucket', [((x, y, .023), (x, y, .32))], .14, 'Bucket', 36); tubes('rim', [((x, y, .30), (x, y, .325))], .15, 'Bucket', 36)
    boxes('planks', [(3.2, 5.9, 2.2 + i * .23, 2.42 + i * .23, .024 + (i % 2) * .04, .062 + (i % 2) * .04) for i in range(3)], 'Ply')
    tubes('stand', [((6.0, 5.0, 0), (6.0, 5.0, 1.55))] + [((6.0, 5.0, .5), (6 + .35 * math.cos(q), 5 + .35 * math.sin(q), .0)) for q in (0, 2.1, 4.2)], .013, 'Black metal'); boxes('work lamp', [(5.88, 6.12, 4.96, 5.02, 1.5, 1.68)], 'Glow', .01); glow((5.95, 4.9, 1.6), (.22, .16), 90, (-1, -.35, .12)); glow((8, 3, 2.7), (3, 3), 55, color=(1, .92, .82))


def interiors():
    if not ONLY or {'reno-done', 'living', 'dining', 'bedroom', 'kitchen', 'study'} & set(ONLY):
        load(); shot('reno-done', *CAM_R); shot('living', (7.2, .9, 1.6), (1.0, 3.5, 1.2), 50); shot('dining', (7.0, 5.2, 1.55), (10.9, 1.6, 1.2), 50); shot('bedroom', (12.6, 9.0, 1.6), (14.3, 12.8, 1.0), 54); shot('kitchen', (12.6, 5.4, 1.6), (15.1, 1.8, 1.2), 52)
    for k in (0, 1):
        n = ('reno-strip', 'reno-services')[k]
        if not ONLY or n in ONLY: strip(k); shot(n, *CAM_R, .55)
    if not ONLY or 'plan-cutaway' in ONLY:
        load()
        for o in s.objects:
            if o.name.startswith(('roof_slab', 'Ext_Ext_Fascia', 'Ext_Ext_Soffit', 'Continuous ceiling', 'Ceiling', 'Downlight lens', 'Recessed downlight', 'Gallery light', 'North garden boundary')) and o.type != 'LIGHT': o.hide_render = True
        box('more lawn', -120, 140, -120, 140, -.5, -.21, 'Lawn', 0); sun(48, 4.5, (-.5, -.85)); shot('plan-cutaway', (4.0, -12.5, 20.5), (4.6, 5.2, 0), 41, .0)
    if not ONLY or 'materials' in ONLY:
        load(); clear(); sun(34, 3.2, (-.85, .5), sky=.45); box('table', -3, 3, -3, 3, -.05, 0, 'Concrete', 0)
        for x, y, w, h, z, m, r in ((.02, .13, .30, .42, .018, 'Walnut', .06), (.24, -.08, .26, .26, .012, 'Marble', -.05), (-.17, -.13, .22, .30, .012, 'Limestone', .03), (.42, .17, .16, .34, .016, 'Oak', -.12), (-.1, .2, .14, .14, .02, 'Felt', .2), (.40, -.23, .2, .12, .014, 'Black metal', .12)):
            o = boxes('chip', [(-w / 2, w / 2, -h / 2, h / 2, 0, z)], m, .0025); o.location = (x, y, .001 if m != 'Marble' else .019); o.rotation_euler[2] = r
        for x, y, w, h, m, r, z in ((.08, -.24, .24, .2, 'Boucle', .15, .012), (.13, .27, .2, .17, 'Oat velvet', -.2, .03), (-.05, -.03, .16, .16, 'Linen', .35, .035), (.33, .03, .13, .13, 'Fabric ink', .1, .045)): soft_box('swatch', (x, y, z), (w, h, .014), m, .007, .002, rot=r, wrinkle=.004, n=16, seed=x)
        o = boxes('flute', [(-.1 + i * .02, -.084 + i * .02, -.12, .12, 0, .02) for i in range(10)], 'Walnut', .004); o.location = (.55, -.05, .001); o.rotation_euler[2] = -.06
        tubes('handles', [((.0, .02, .035), (.2, .08, .035)), ((.27, -.2, .04), (.42, -.12, .04))], .007, 'Bronze', 24)
        for i, m in enumerate(('White wall', 'Fabric stone', 'Felt', 'Fabric rust', 'Fabric ink')): o = boxes('fan', [(0, .19, -.022, .022, 0, .003)], m, .001); o.location = (-.3, .06, .003 + i * .004); o.rotation_euler[2] = -.5 + i * .27
        place('bush', (.72, .42, -.05), 1, .28); shot('materials', (.0, -.62, 1.0), (-.02, -.01, 0), 39, .1)


if __name__ == '__main__':
    villa(); wardrobes(); offices(); interiors()
