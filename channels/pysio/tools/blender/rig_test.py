"""Character sheet: Pysio from four sides plus faces. blender -b --factory-startup -P rig_test.py -- out.png"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Quaternion, Vector
import paintkit as pk, pysio_rig as pr, set_bedroom as sb

out = sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sb.lights()
b = pk.MeshB(); b.sheet(lambda u, v: (-9 + 18 * u, -9 + 18 * v, 0), 2, 2)
b.build("F", pk.flat("f", "#C9A06A", "#8C6A40"))
b = pk.MeshB(); b.sheet(lambda u, v: (-9 + 18 * u, 2, 6 * v), 2, 2)
b.build("W", pk.flat("w", "#E7D3A6", "#B79A66"))
rig = pr.Rig()
poses = []
for yaw, kw in ((0, {}), (.6, dict(mouth=.5, gaze=(.6, 0))), (1.6, {}), (3.1, {}), (0, dict(eyes=0)), (0, dict(mouth=1, eyes=0, happy=1, brow=1)), (-.5, dict(eyes=1.15, worry=1, smile=-.6))):
    q = Quaternion((0, 0, 1), yaw)
    p = dict(pr.REST, rot=q, **kw)
    up = kw.get("mouth") == 1
    p["hands"] = [q @ Vector((sg * .40, -.10, 1.25 if up or (sg > 0 and yaw < .1) else .42)) for sg in (-1, 1)]
    p["feet"] = [q @ Vector((sg * .19, -.13, pr.FOOT_Z)) for sg in (-1, 1)]
    poses.append(p)
rig.bake(poses)
pk.setup_render(sc, 960, 1080, samples=16)
pk.setup_compositor(sc, 1920, 1080, border=False)
c = bpy.data.cameras.new("C"); c.lens = 50; c.sensor_fit = "VERTICAL"; c.sensor_height = 24
o = bpy.data.objects.new("C", c); sc.collection.objects.link(o); sc.camera = o
o.location = (0, -4.2, 1.15); o.rotation_euler = (Vector((0, 0, .88)) - o.location).to_track_quat("-Z", "Y").to_euler()
for i in range(len(poses)):
    sc.frame_set(i + 1); sc.render.filepath = f"{out}_{i}.png"; bpy.ops.render.render(write_still=True)
