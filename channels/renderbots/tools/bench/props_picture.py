"""One picture per run of props.mjs: all six props side by side, same light for every way.

guard.py blender -b --factory-startup --python props_picture.py -- <out folder of props.mjs> [run ...]
"""
import math
import pathlib
import sys

import bpy
from mathutils import Vector

folder, *names = sys.argv[sys.argv.index("--") + 1:]
folder = pathlib.Path(folder)
PROPS = dict(dentist=((0, 0, 0.75), 2.3), drill=((2, 0, 0.45), 1.1), chair=((4, 0, 0.48), 1.3), door=((6, 0, 1.1), 2.6), pie=((8, 0, 0.12), 0.9), stand=((10, 0, 0.22), 0.95))

for run in names or sorted(p.parent.name for p in folder.glob("*/props.glb")):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=str(folder / run / "props.glb"))
    lamp = bpy.data.lights.new("sun", "SUN")
    lamp.energy, lamp.angle = 3.2, math.radians(10)
    o = bpy.data.objects.new("sun", lamp)
    o.rotation_euler = (math.radians(48), 0, math.radians(-32))
    scene.collection.objects.link(o)
    world = scene.world = bpy.data.worlds.new("w")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.75, 0.82, 0.95, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.6
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.type = "ORTHO"
    scene.collection.objects.link(cam)
    scene.camera = cam
    scene.render.engine = "BLENDER_EEVEE_NEXT"
    scene.eevee.taa_render_samples = 16
    scene.render.resolution_x = scene.render.resolution_y = 300
    scene.view_settings.view_transform = "Standard"
    scene.render.image_settings.file_format = "PNG"
    for prop, (centre, size) in PROPS.items():
        back = Vector((-0.75, -1.35, 0.85)).normalized()
        cam.location = Vector(centre) + back * 6
        cam.rotation_euler = back.to_track_quat("Z", "Y").to_euler()
        cam.data.ortho_scale = size * 1.15
        for other in scene.objects:
            if other.type == "MESH":
                other.hide_render = not other.name.startswith(prop)
        scene.render.filepath = str(folder / "pictures" / f"{run}-{list(PROPS).index(prop)}.png")
        bpy.ops.render.render(write_still=True)
