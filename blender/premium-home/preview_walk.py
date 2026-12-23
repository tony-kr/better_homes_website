"""Stills of realistic-home.blend from the website's own camera stops.
    blender -b -P preview_walk.py -- [out_dir] [width] [samples] [names...]
"""
import bpy, math, sys
from pathlib import Path
from mathutils import Vector
R = Path(__file__).resolve().parent
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
out = Path(a[0]) if a else R / 'renders/walk'
width = int(a[1]) if len(a) > 1 else 1120
spp = int(a[2]) if len(a) > 2 else 160
VIEWS = {
    'living': ([7.2, 1.6, -0.9], [0.4, 1.3, -3.2], 48), 'dining': ([7.6, 1.6, -4.8], [11.9, 1.25, -1.7], 50),
    'kitchen': ([12.6, 1.6, -5.4], [16.0, 1.2, -1.8], 52), 'bedroom': ([12.6, 1.6, -9.0], [15.2, 1.0, -12.8], 52),
    'patio': ([1.95, 1.6, 3.45], [9.0, 1.1, 1.2], 48), 'hall': ([3.7, 1.6, -7.72], [3.7, 1.52, -3.0], 70)}
bpy.ops.wm.open_mainfile(filepath=str(R / 'realistic-home.blend'))
s = bpy.context.scene
p = bpy.context.preferences.addons['cycles'].preferences
p.compute_device_type = 'METAL'; p.get_devices()
for d in p.devices: d.use = d.type != 'CPU'
s.render.engine = 'CYCLES'; s.cycles.device = 'GPU'; s.cycles.samples = spp; s.cycles.use_denoising = True
s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = width, round(width * 9 / 16), 100
s.render.image_settings.file_format = 'PNG'
v = lambda q: Vector((q[0], -q[2], q[1]))
cam = s.camera; cam.data.sensor_fit = 'VERTICAL'
for n, (pos, tgt, fov) in VIEWS.items():
    if len(a) > 3 and n not in a[3:]: continue
    cam.location = v(pos); cam.rotation_euler = (v(tgt) - v(pos)).to_track_quat('-Z', 'Y').to_euler(); cam.data.angle_y = math.radians(fov)
    s.render.filepath = str(out / f'{n}.png'); bpy.ops.render.render(write_still=True)
    print('SHOT', n, flush=True)
