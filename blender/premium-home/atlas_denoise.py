"""Open Image Denoise for baked atlases, through the compositor."""
import bpy
import numpy as np
from pathlib import Path

R = Path(__file__).resolve().parent


def log(*a): print('BAKE', *a, flush=True)


def denoise(a):
    """Open Image Denoise over a baked atlas: `use_denoising` skips bakes."""
    h, w = a.shape[:2]; raw = R / 'runtime/raw'; raw.mkdir(exist_ok=True)
    im = bpy.data.images.new('noisy', w, h, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    im.pixels.foreach_set(np.dstack([a, np.ones((h, w))]).astype(np.float32).ravel())
    sc = bpy.data.scenes.new('denoise'); sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
    sc.view_settings.view_transform = 'Raw' if 'Raw' in [v.identifier for v in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
    sc.camera = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(sc.camera)
    nt = bpy.data.node_groups.new('denoise', 'CompositorNodeTree'); sc.compositing_node_group = nt
    nt.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    i = nt.nodes.new('CompositorNodeImage'); i.image = im
    d = nt.nodes.new('CompositorNodeDenoise'); o = nt.nodes.new('NodeGroupOutput')
    nt.links.new(i.outputs[0], d.inputs[0]); nt.links.new(d.outputs[0], o.inputs[0])
    sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'
    sc.render.filepath = str(raw / 'clean.exr'); bpy.ops.render.render(write_still=True, scene=sc.name)
    got = bpy.data.images.load(sc.render.filepath, check_existing=False); out = np.empty(w * h * 4, np.float32); got.pixels.foreach_get(out)
    out = out.reshape(h, w, 4)[..., :3].copy()
    log('denoise mean before/after', float(a.mean()), float(out.mean()), 'roughness', float(np.abs(np.diff(a, axis=1)).mean()), float(np.abs(np.diff(out, axis=1)).mean()))
    assert abs(out.mean() / a.mean() - 1) < .05, 'denoise changed the light level'
    for x in (im, got): bpy.data.images.remove(x)
    bpy.data.scenes.remove(sc); bpy.data.node_groups.remove(nt)
    return np.maximum(out, 0)
