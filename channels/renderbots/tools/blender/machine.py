"""Turns a machine.glb (built by an AI bot from tools/bench/task.md) into film pictures.

python <pysio>/guard.py blender -b --factory-startup --python tools/blender/machine.py -- \
    --glb machine.glb --out folder --shot hero [--frames 60] [--size 540] [--still 0]

Shots: hero, wheel, drop (moving, repeat after one second, 60 frames), orbit (frozen, camera turns once around).
--clay 1 shows plain grey geometry without movement, as it comes out of a modelling tool.
"""
import argparse
import math
import pathlib
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import marbles

ap = argparse.ArgumentParser()
ap.add_argument("--glb", required=True)
ap.add_argument("--out", required=True)
ap.add_argument("--shot", default="hero", choices=["hero", "wheel", "drop", "orbit"])
ap.add_argument("--frames", type=int, default=60)
ap.add_argument("--size", type=int, default=1080)
ap.add_argument("--samples", type=int, default=32)
ap.add_argument("--still", type=int, default=-1)
ap.add_argument("--clay", type=int, default=0)
a = ap.parse_args(sys.argv[sys.argv.index("--") + 1:])
FPS = 60

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(pathlib.Path(a.glb).resolve()))
scene = bpy.context.scene
parts = {o.name.split(".")[0]: o for o in scene.objects if o.type == "MESH"}
print("PARTS", sorted(parts))


def material(name, colour, rough=0.28, coat=0.4):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*[c ** 2.2 for c in colour], 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat
    return m


NAVY, RED, YELLOW = (0.13, 0.16, 0.30), (1.0, 0.33, 0.27), (1.0, 0.70, 0.16)
GREEN, BLUE, CREAM = (0.14, 0.76, 0.58), (0.24, 0.50, 1.0), (0.97, 0.94, 0.87)
COLOURS = dict(base=NAVY, post_left=NAVY, post_right=NAVY, ramp_1=RED, ramp_2=YELLOW, ramp_3=GREEN, ramp_4=BLUE,
               wheel=CREAM, axle=YELLOW, guard=BLUE, marble=RED)
clay = material("clay", (0.62, 0.64, 0.68), rough=0.75, coat=0)
for name, o in parts.items():
    o.data.materials.clear()
    o.data.materials.append(clay if a.clay else material(name, COLOURS.get(name, CREAM)))
    # The same picture rule for both tools: round faces smooth, sharp edges sharp.
    weld = o.modifiers.new("weld", "WELD")
    weld.merge_threshold = 0.0005
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.modifier_apply(modifier="weld")
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
    if not a.clay and name != "marble":
        bevel = o.modifiers.new("bevel", "BEVEL")
        bevel.width, bevel.segments = 0.02, 2
        bevel.limit_method, bevel.angle_limit = "ANGLE", math.radians(40)

moving = a.shot != "orbit" and not a.clay
if moving:
    # The wheel turns around its axle, whatever origin the tool gave it.
    pivot = bpy.data.objects.new("pivot", None)
    pivot.location = (marbles.CX, 0, marbles.CZ)
    scene.collection.objects.link(pivot)
    bpy.context.view_layer.update()
    for name in ("wheel", "axle"):
        o = parts[name]
        there = o.matrix_world.copy()
        o.parent = pivot
        o.matrix_parent_inverse = pivot.matrix_world.inverted()
        o.matrix_world = there
    parts["marble"].hide_render = True
    bpy.ops.mesh.primitive_uv_sphere_add(radius=marbles.BALL, segments=48, ring_count=24, location=(0, 0, -50))
    ball = bpy.context.object
    bpy.ops.object.shade_smooth()
    ball.hide_render = True
    glossy = [material("ball_a", RED, rough=0.08, coat=1), material("ball_b", YELLOW, rough=0.08, coat=1)]
    balls = []
    for i in range(marbles.COUNT):
        b = ball.copy()
        b.data = ball.data.copy()
        b.data.materials.append(glossy[i % 2])
        b.hide_render = False
        scene.collection.objects.link(b)
        balls.append(b)
    for f in range(-1, a.frames + 2):
        t = f / FPS
        for b, (x, z) in zip(balls, marbles.marbles(t)):
            b.location = (x, 0, z)
            b.keyframe_insert("location", frame=f)
        # From +X towards +Z is a negative turn around +Y.
        pivot.rotation_euler = (0, -marbles.OMEGA * t, 0)
        pivot.keyframe_insert("rotation_euler", frame=f)
    for o in [*balls, pivot]:
        for curve in o.animation_data.action.fcurves:
            for key in curve.keyframe_points:
                key.interpolation = "LINEAR"

# ---------------------------------------------------------------- room and light
WALL = (0.80, 0.82, 0.86) if a.clay else (0.55, 0.78, 0.98)
room = material("room", WALL, rough=0.6, coat=0)
bpy.ops.mesh.primitive_plane_add(size=160, location=(0, 0, 0))
bpy.context.object.data.materials.append(room)
if a.shot != "orbit":
    bpy.ops.mesh.primitive_plane_add(size=160, location=(0, 14, 0), rotation=(math.radians(90), 0, 0))
    bpy.context.object.data.materials.append(room)
world = bpy.data.worlds.new("world")
scene.world = world
world.use_nodes = True
background = world.node_tree.nodes["Background"]
background.inputs[0].default_value = (*[c ** 2.2 for c in WALL], 1)
background.inputs[1].default_value = 0.8


def light(place, power, size, colour, to=(1, 0, 3.5)):
    d = bpy.data.lights.new("light", "AREA")
    d.energy, d.size, d.color = power, size, colour
    o = bpy.data.objects.new("light", d)
    o.location = place
    o.rotation_euler = (Vector(to) - Vector(place)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)


light((-7, -9, 13), 1700, 5, (1, 0.95, 0.88))
light((11, -7, 7), 500, 6, (0.85, 0.92, 1))
light((1, 9, 12), 700, 5, (1, 1, 1))

# ---------------------------------------------------------------- camera
target = bpy.data.objects.new("target", None)
scene.collection.objects.link(target)
data = bpy.data.cameras.new("camera")
cam = bpy.data.objects.new("camera", data)
scene.collection.objects.link(cam)
follow = cam.constraints.new("TRACK_TO")
follow.target, follow.track_axis, follow.up_axis = target, "TRACK_NEGATIVE_Z", "UP_Y"
VIEWS = {  # camera, looks at, lens
    "hero": ((-4.0, -26.0, 9.0), (1.05, 0, 3.7), 48),
    "wheel": ((7.5, -10.5, 8.2), (2.9, 0, 4.35), 38),
    "drop": ((-8.0, -9.5, 6.6), (-2.2, 0, 3.4), 40),
    "orbit": ((0, 0, 0), (1.05, 0, 3.5), 40),
}
place, look, lens = VIEWS[a.shot]
cam.location, target.location, data.lens = place, look, lens
if a.shot == "orbit":
    for f in range(a.frames + 1):
        angle = math.radians(-105) + math.tau * f / a.frames
        cam.location = (1.05 + 26 * math.cos(angle), 26 * math.sin(angle), 10.5)
        cam.keyframe_insert("location", frame=f)
scene.camera = cam

# ---------------------------------------------------------------- pictures
r = scene.render
r.engine = "BLENDER_EEVEE_NEXT"
r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 468 if a.shot == "orbit" else 1920, round(a.size / 1080 * 100)
r.fps = FPS
r.use_motion_blur, r.motion_blur_shutter = moving, 0.35
scene.eevee.taa_render_samples = a.samples
scene.eevee.use_raytracing = True
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
scene.view_settings.exposure = -0.1
r.image_settings.file_format = "PNG"
scene.frame_start, scene.frame_end = 0, a.frames - 1
out = pathlib.Path(a.out).resolve()
out.mkdir(parents=True, exist_ok=True)
if a.still >= 0:
    scene.frame_set(a.still)
    r.filepath = str(out / f"{a.shot}.png")
    bpy.ops.render.render(write_still=True)
else:
    r.filepath = str(out / "f_")
    bpy.ops.render.render(animation=True)
print("RENDERED", a.shot)
