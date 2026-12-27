"""Films a marble race: three boards side by side, each marble on the way Blender's physics gave it.

Started by race_film.py. Camera and race time of every shot stand in src/data/e<id>.json, which the
Remotion scenes read as well, so the clock in the picture is the true race time.
"""
import argparse
import json
import math
import pathlib
import sys

import bpy
from mathutils import Quaternion, Vector

ap = argparse.ArgumentParser()
ap.add_argument("--runs", required=True)
ap.add_argument("--film", required=True)
ap.add_argument("--episode", required=True)
ap.add_argument("--shots", required=True)
ap.add_argument("--out", required=True)
ap.add_argument("--size", type=int, default=1080)
ap.add_argument("--samples", type=int, default=24)
ap.add_argument("--still", type=int, default=0)
ap.add_argument("--fps", type=int, default=60)
a = ap.parse_args(sys.argv[sys.argv.index("--") + 1:])

RUNS = json.loads(pathlib.Path(a.runs).read_text(encoding="utf8"))
FILM = json.loads(pathlib.Path(a.film).read_text(encoding="utf8"))
EPISODE = json.loads(pathlib.Path(a.episode).read_text(encoding="utf8"))
LANES = FILM["lanes"]
STEP = 4.6
COLOUR = dict(haiku=(1.0, 0.70, 0.16), opus=(1.0, 0.33, 0.27), sonnet=(0.24, 0.50, 1.0))
NAVY, CREAM, SKY = (0.13, 0.16, 0.30), (0.97, 0.94, 0.87), (0.55, 0.78, 0.98)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def material(name, colour, rough=0.28, coat=0.4):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*[c ** 2.2 for c in colour], 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat
    return m


def box(x, y, z, w, d, h, mat, angle=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=(0, -angle, 0))
    o = bpy.context.object
    o.scale = (w, d, h)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(mat)
    bevel = o.modifiers.new("bevel", "BEVEL")
    bevel.width, bevel.segments = 0.03, 2
    return o


navy, cream = material("navy", NAVY), material("cream", (0.80, 0.77, 0.70), rough=0.7, coat=0)
balls, planks = [], []
for i, lane in enumerate(LANES):
    left = i * STEP
    mine = material(lane, COLOUR[lane.split("-")[0]])
    box(left + 2, 0.62, 7, 4.2, 0.2, 14, cream)
    for x in (-0.1, 4.1):
        box(left + x, 0, 7, 0.2, 1.1, 14, navy)
    box(left + 2, 0, -0.15, 4.4, 1.1, 0.3, navy)
    box(left + 2.6, 0, 0.4, 0.08, 1, 0.8, mine)
    # The cup: coloured floor and back, so that it reads as the goal.
    box(left + 3.3, 0, 0.03, 1.36, 1, 0.06, mine)
    box(left + 3.3, 0.5, 0.4, 1.36, 0.06, 0.8, mine)
    for k, (x1, z1, x2, z2) in enumerate(RUNS[lane]["planks"]):
        plank = box(left + (x1 + x2) / 2, 0, (z1 + z2) / 2, math.hypot(x2 - x1, z2 - z1), 1, 0.15, mine,
            math.atan2(z2 - z1, x2 - x1))
        planks.append((plank, k / 10 * 0.6 + i * 0.05))
    # Two colours on the marble, so that everybody sees it roll.
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.3, segments=48, ring_count=24)
    ball = bpy.context.object
    bpy.ops.object.shade_smooth()
    ball.data.materials.append(material("shine" + lane, NAVY, rough=0.08, coat=1))
    ball.data.materials.append(material("stripe" + lane, COLOUR[lane.split("-")[0]], rough=0.08, coat=1))
    for face in ball.data.polygons:
        face.material_index = int(face.center.x > 0)
    ball.rotation_mode = "QUATERNION"
    balls.append((ball, left, RUNS[lane]["way"]))

room = material("room", SKY, rough=0.6, coat=0)
bpy.ops.mesh.primitive_plane_add(size=160, location=(0, 0, -0.3))
bpy.context.object.data.materials.append(room)
bpy.ops.mesh.primitive_plane_add(size=160, location=(0, 14, 0), rotation=(math.radians(90), 0, 0))
bpy.context.object.data.materials.append(room)
world = bpy.data.worlds.new("world")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (*[c ** 2.2 for c in SKY], 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.8
MID = STEP + 2


def light(place, power, size, colour):
    d = bpy.data.lights.new("light", "AREA")
    d.energy, d.size, d.color = power, size, colour
    o = bpy.data.objects.new("light", d)
    o.location = place
    o.rotation_euler = (Vector((MID, 0, 6)) - Vector(place)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)


light((MID - 9, -15, 19), 4200, 6, (1, 0.95, 0.88))
light((MID + 12, -13, 9), 1500, 8, (0.85, 0.92, 1))

data = bpy.data.cameras.new("camera")
cam = bpy.data.objects.new("camera", data)
scene.collection.objects.link(cam)
data.shift_y = -0.016
VIEWS = {  # start and end of the camera's way: camera, looks at; then the lens
    "wide": (((MID, -46, 10.5), (MID, 0, 7.4)), ((MID, -46, 10.5), (MID, 0, 7.4)), 64),
    "intro": (((MID - 9, -40, 13), (MID, 0, 7.2)), ((MID, -46, 10.5), (MID, 0, 7.4)), 64),
    "cups": (((3.0, -17, 4.2), (3.0, 0, 1.5)), ((STEP * 2 + 3.0, -17, 4.2), (STEP * 2 + 3.0, 0, 1.5)), 50),
    "haiku": (((2.0, -24, 12.6), (2.0, 0, 11.6)), ((3.0, -13, 12.4), (3.1, 0, 11.4)), 55),
    "opus": (((STEP + 2.2, -20, 4.4), (STEP + 2.3, 0, 2.2)), ((STEP + 2.6, -15, 3.6), (STEP + 2.7, 0, 1.6)), 50),
    "sonnet": (((STEP * 2 + 2.2, -20, 4.4), (STEP * 2 + 2.3, 0, 2.2)), ((STEP * 2 + 2.6, -15, 3.6), (STEP * 2 + 2.7, 0, 1.6)), 50),
}
scene.camera = cam

r = scene.render
r.engine = "BLENDER_EEVEE_NEXT"
r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, round(a.size / 1080 * 100)
scene.eevee.taa_render_samples = a.samples
scene.eevee.use_raytracing = a.size >= 1080
scene.view_settings.view_transform = "Standard"
scene.view_settings.exposure = -0.1
r.image_settings.file_format = "JPEG"
r.image_settings.quality = 93


def along(keys, t):
    """Value at t between [time, value] pairs, held before the first and after the last."""
    if t <= keys[0][0]:
        return keys[0][1]
    for (t0, v0), (t1, v1) in zip(keys, keys[1:]):
        if t <= t1:
            return v0 + (v1 - v0) * (t - t0) / (t1 - t0)
    return keys[-1][1]


def ease(v):
    v = max(0.0, min(1.0, v))
    return v * v * (3 - 2 * v)


for shot in EPISODE["shots"]:
    if shot["id"] not in a.shots.split(","):
        continue
    plan = FILM["shots"][shot["id"]]
    count = round(shot["end"] * a.fps) - round(shot["start"] * a.fps)
    out = pathlib.Path(a.out).resolve() / shot["id"]
    out.mkdir(parents=True, exist_ok=True)
    (eye0, look0), (eye1, look1), data.lens = VIEWS[plan["view"]]
    for f in [count * 2 // 3] if a.still else range(count):
        picture = out / f"f_{f:04d}.jpg"
        if picture.exists() and not a.still:
            continue
        t = (f - count if plan.get("fromEnd") else f) / a.fps
        at = along(plan["race"], t) * 30
        for ball, left, way in balls:
            # Between two simulated pictures the marble is placed in proportion.
            k = min(int(at), len(way) - 1)
            n, part = min(k + 1, len(way) - 1), at - int(at)
            ball.location = (left + way[k][0] + (way[n][0] - way[k][0]) * part, 0, way[k][1] + (way[n][1] - way[k][1]) * part)
            ball.rotation_quaternion = Quaternion(way[k][2:6]).slerp(Quaternion(way[n][2:6]), part)
        built = along(plan.get("build", [[0, 1]]), t)
        for plank, wait in planks:
            here = ease((built - wait) / 0.3)
            plank.location.y = -9 * (1 - here)
            plank.scale = (max(here, 0.001),) * 3
            plank.hide_render = here <= 0
        go = ease(f / max(1, count - 1))
        cam.location = Vector(eye0).lerp(Vector(eye1), go)
        cam.rotation_euler = (Vector(look0).lerp(Vector(look1), go) - cam.location).to_track_quat("-Z", "Y").to_euler()
        r.filepath = str(picture)
        bpy.ops.render.render(write_still=True)
    print("SHOT", shot["id"], count, flush=True)
print("RENDERED", a.shots)
