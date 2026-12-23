"""Renders the empty set, to judge the look quickly.

blender -b --factory-startup -P look_test.py -- out.png [camx camy camz lookx looky lookz lens] [percent]
"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector

import paintkit as pk
import set_bedroom as sb

a = sys.argv[sys.argv.index("--") + 1:]
cam = [float(x) for x in a[1:8]] or [0, -7.3, 1.75, 0, 1, 1.62, 32]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
t = time.time()
sb.build(10)
pk.setup_render(sc, samples=16)
pk.setup_compositor(sc, 1920, 1080)
c = bpy.data.cameras.new("Cam")
c.lens = cam[6]
o = bpy.data.objects.new("Cam", c)
sc.collection.objects.link(o)
o.location = cam[:3]
o.rotation_euler = (Vector(cam[3:6]) - Vector(cam[:3])).to_track_quat("-Z", "Y").to_euler()
sc.camera = o
print("BUILD", time.time() - t)
for i in (1, 2):
    t = time.time()
    sc.frame_set(i)
    sc.render.filepath = a[0]
    bpy.ops.render.render(write_still=True)
    print("RENDER", i, time.time() - t)
