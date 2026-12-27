"""Films an arena episode: towers on tilting tables, marble tracks on top of each other, or bridges with trucks.

Started by race_film.py when src/data/e<id>.json has a "kind" (tower, fast, bridge). That file holds the lanes, the
camera views and the test time of every shot; the Remotion scenes read the same file, so numbers and picture agree.
Every movement comes from work/evidence/way.json: presents and marbles from Blender's physics, bridges from bridge_fall.mjs.
"""
import argparse
import json
import math
import pathlib
import sys

import bpy
from mathutils import Quaternion, Vector

ap = argparse.ArgumentParser()
for name in ("runs", "film", "episode", "shots", "out"):
    ap.add_argument("--" + name, required=True)
ap.add_argument("--size", type=int, default=1080)
ap.add_argument("--samples", type=int, default=24)
ap.add_argument("--still", type=int, default=0)
ap.add_argument("--fps", type=int, default=60)
a = ap.parse_args(sys.argv[sys.argv.index("--") + 1:])

RUNS = json.loads(pathlib.Path(a.runs).read_text(encoding="utf8"))
FILM = json.loads(pathlib.Path(a.film).read_text(encoding="utf8"))
EPISODE = json.loads(pathlib.Path(a.episode).read_text(encoding="utf8"))
KIND, LANES = FILM["kind"], FILM["lanes"]
COLOUR = dict(haiku=(1.0, 0.70, 0.16), opus=(1.0, 0.33, 0.27), sonnet=(0.24, 0.50, 1.0), deepseek=(0.24, 0.50, 1.0))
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


def box(x, y, z, w, d, h, mat, angle=0.0, bevel=0.03, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=(0, -angle, 0))
    o = bpy.context.object
    o.scale = (w, d, h)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(mat)
    if bevel:
        m = o.modifiers.new("bevel", "BEVEL")
        m.width, m.segments = bevel, 2
    if parent:
        o.parent = parent
    return o


def cylinder(x, y, z, radius, depth, mat, parent=None):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, location=(x, y, z), rotation=(math.radians(90), 0, 0), vertices=32)
    o = bpy.context.object
    bpy.ops.object.shade_smooth()
    o.data.materials.append(mat)
    if parent:
        o.parent = parent
    return o


def mix(way, at):
    """The two pictures around a moment and the share of the second one."""
    k = max(0, min(int(at), len(way) - 1))
    return way[k], way[min(k + 1, len(way) - 1)], max(0.0, at - int(at)) if k < len(way) - 1 else 0.0


navy, cream = material("navy", NAVY), material("cream", (0.80, 0.77, 0.70), rough=0.7, coat=0)
white = material("white", CREAM, rough=0.4)
movers = []          # functions (test time, plan of the shot)


# ================================================================== towers of presents
def tower(i, lane):
    left, y = (i - 1) * FILM["step"], (i - 1) * -1.7
    run, colour = RUNS[lane], COLOUR[lane.split("-")[0]]
    paper = [material(f"paper{lane}{k}", [min(1, c * f + p) for c in colour], rough=0.35) for k, (f, p) in enumerate(((1, 0), (0.78, 0), (0.7, 0.3)))]
    pivot = bpy.data.objects.new("table" + lane, None)
    scene.collection.objects.link(pivot)
    pivot.location = (left, y, 0)
    box(0, 0, -0.15, 4, 1.4, 0.3, navy, parent=pivot)
    box(0, -0.72, -0.15, 3.9, 0.05, 0.12, material("edge" + lane, colour), parent=pivot, bevel=0)
    box(left, y, -8.2, 0.5, 0.5, 15.6, navy)
    presents = []
    for k, (_, _, how) in enumerate(run["presents"]):
        w, h = (1.0, 0.5) if how == "flat" else (0.5, 1.0)
        o = box(0, 0, 0, w * 0.985, 0.985, h * 0.985, paper[(k * 7 + k // 3) % 3], bevel=0.035)
        ribbon = white if k % 3 != 2 else navy
        box(0, 0, 0, 0.13, 1.0, h * 1.0, ribbon, bevel=0, parent=o)
        box(0, 0, 0, w * 1.0, 1.0, 0.13, ribbon, bevel=0, parent=o)
        o.rotation_mode = "QUATERNION"
        presents.append(o)

    def move(t, plan):
        # The first `STILL` second the table is level, then one sine wave (tools/arena/tower_sim.py).
        swing = t - 1
        pivot.rotation_euler.y = math.radians(8) * math.sin(math.tau * swing / 10) if 0 < swing < 10 else 0
        now, then, part = mix(run["way"], t * run.get("fps", 30))
        built = along(plan["build"], move.shot) if "build" in plan else None
        for k, (o, p, q) in enumerate(zip(presents, now, then)):
            o.location = Vector((left, y, 0)) + Vector(p[:3]).lerp(Vector(q[:3]), part)
            o.rotation_quaternion = Quaternion(p[3:7]).slerp(Quaternion(q[3:7]), part)
            if built is not None:
                here = ease((built - k / len(presents)) * 5)
                o.location.z += 14 * (1 - here)
                for each in (o, *o.children):
                    each.hide_render = here <= 0
            else:
                for each in (o, *o.children):
                    each.hide_render = False
    movers.append(move)


# ================================================================== marble tracks, one above the other
def fast(i, lane):
    up = (len(LANES) - 1 - i) * FILM["step"]
    run, colour = RUNS[lane], COLOUR[lane.split("-")[0]]
    mine = material(lane, colour)
    box(6.3, 0.55, up + 2.4, 13.4, 0.2, 4.7, cream)
    box(6.3, 0, up - 0.08, 13.4, 1.0, 0.16, navy)
    box(-0.3, 0, up + 2.4, 0.2, 1.0, 4.7, navy)
    # The finish: a gate with a chequered strip behind the line x = 11.4.
    box(11.4, 0, up + 0.25, 0.1, 1.0, 0.5, navy)
    box(11.4, 0, up + 3.35, 0.1, 1.0, 2.7, navy)
    for r in range(18):
        for c in range(2):
            box(11.52 + c * 0.26, 0.43, up + 0.13 + r * 0.26, 0.26, 0.05, 0.26, navy if (r + c) % 2 else white, bevel=0)
    planks = [(box((x1 + x2) / 2, 0, up + (z1 + z2) / 2, math.hypot(x2 - x1, z2 - z1), 0.9, 0.12, mine, math.atan2(z2 - z1, x2 - x1), bevel=0.02), k)
              for k, (x1, z1, x2, z2) in enumerate(run["planks"])]
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.25, segments=48, ring_count=24)
    ball = bpy.context.object
    bpy.ops.object.shade_smooth()
    ball.data.materials.append(material("shine" + lane, NAVY, rough=0.08, coat=1))
    ball.data.materials.append(material("stripe" + lane, colour, rough=0.08, coat=1))
    for face in ball.data.polygons:
        face.material_index = int(face.center.x > 0)
    ball.rotation_mode = "QUATERNION"

    def move(t, plan):
        now, then, part = mix(run["way"], t * run.get("fps", 60))
        ball.location = (now[0] + (then[0] - now[0]) * part, 0, up + now[1] + (then[1] - now[1]) * part)
        ball.rotation_quaternion = Quaternion(now[2:6]).slerp(Quaternion(then[2:6]), part)
        # Behind the finish the marble leaves the board.
        ball.hide_render = ball.location.x > 12.9
        built = along(plan["build"], move.shot) if "build" in plan else 1.0
        for plank, k in planks:
            here = ease((built - k / len(planks) * 0.7) / 0.3)
            plank.location.y = -9 * (1 - here)
            plank.scale = (max(here, 0.001),) * 3
            plank.hide_render = here <= 0
    movers.append(move)


# ================================================================== bridges and trucks
def bridge(i, lane):
    up = (len(LANES) - 1 - i) * FILM["step"]
    data, colour = RUNS["lanes"][lane], COLOUR[lane.split("-")[0]]
    steel, road = material(lane, colour), material("road" + lane, (0.30, 0.32, 0.40), rough=0.6, coat=0)
    broken = material("broken" + lane, (0.10, 0.10, 0.13), rough=0.5)
    earth, grass = material("earth" + lane, (0.80, 0.62, 0.42), rough=0.8, coat=0), material("grass" + lane, (0.35, 0.72, 0.42), rough=0.8, coat=0)
    for side in (-3.2, 15.2):
        box(side, 0, up - 3.25, 6.2, 3.0, 5.9, earth, bevel=0.08)
        box(side, 0, up - 0.22, 6.3, 3.1, 0.3, grass, bevel=0.06)
    box(6, 0, up - 5.35, 12.4, 2.96, 1.7, material("water" + lane, (0.20, 0.55, 0.85), rough=0.05, coat=1), bevel=0)
    count = max(run["count"] for run in data["runs"])
    # Trusses in front and behind; the road lies between them.
    bars = [[box(0, y, 0, 1, 0.16, 0.16, steel, bevel=0.02) for y in (-0.95, 0.95)] for _ in range(count)]
    decks = [box(0, 0, 0, 1, 1.8, 0.12, road, bevel=0) for _ in range(count)]
    cart = bpy.data.objects.new("truck" + lane, None)
    scene.collection.objects.link(cart)
    body = [box(-0.35, 0, 1.0, 2.3, 1.3, 1.25, white, parent=cart, bevel=0.06), box(1.35, 0, 0.8, 0.9, 1.25, 0.95, steel, parent=cart, bevel=0.1),
            box(1.62, 0, 1.0, 0.4, 1.28, 0.36, navy, parent=cart, bevel=0.03), box(0.2, 0, 0.36, 3.2, 1.2, 0.14, navy, parent=cart)]
    for x in (-1, 1):
        for y in (-0.6, 0.6):
            cylinder(x, y, 0.3, 0.3, 0.25, navy, parent=cart)

    def lay(o, piece, y):
        x1, z1, x2, z2 = piece
        size = math.hypot(x2 - x1, z2 - z1)
        o.location = ((x1 + x2) / 2, y, up + (z1 + z2) / 2)
        o.rotation_euler = (0, -math.atan2(z2 - z1, x2 - x1), 0)
        o.scale.x = max(size, 0.001)

    def move(t, plan):
        wanted = plan.get("truck", 0)
        run = data["runs"][min(wanted, len(data["runs"]) - 1)]
        # A lane that already lost its bridge stays in ruins.
        at = t if wanted < len(data["runs"]) else 999
        now, then, part = mix(run["pictures"], at * RUNS["fps"])
        snapped = run["breakTime"] is not None and at >= run["breakTime"]
        for k in range(count):
            there = k < run["count"]
            for o in (*bars[k], decks[k]):
                o.hide_render = not there
            if not there:
                continue
            piece = [p + (q - p) * part for p, q in zip(now["pieces"][k], then["pieces"][k])]
            for o, y in zip(bars[k], (-0.95, 0.95)):
                lay(o, piece, y)
                o.data.materials[0] = broken if snapped and k >= run["count"] - 2 else steel
            decks[k].hide_render = not run["roads"][k]
            lay(decks[k], piece, 0)
        x1, z1, x2, z2 = [p + (q - p) * part for p, q in zip(now["truck"], then["truck"])]
        size = 0.72 + 0.28 * min(1, run["tonnes"] / RUNS["trucks"][-1])
        cart.location = ((x1 + x2) / 2, 0, up + (z1 + z2) / 2 + 0.06)
        cart.rotation_euler = (0, -math.atan2(z2 - z1, x2 - x1), 0)
        body[0].scale.z = 0.6 + 0.9 * run["tonnes"] / RUNS["trucks"][-1]
        body[0].location.z = 0.42 + 0.625 * body[0].scale.z
        cart.scale = (size,) * 3
        gone = plan.get("noTruck", False) or at > 900
        for o in cart.children:
            o.hide_render = gone
    movers.append(move)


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


for index, name in enumerate(LANES):
    dict(tower=tower, fast=fast, bridge=bridge)[KIND](index, name)

room = material("room", SKY, rough=0.6, coat=0)
bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 16, 0), rotation=(math.radians(90), 0, 0))
bpy.context.object.data.materials.append(room)
world = bpy.data.worlds.new("world")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (*[c ** 2.2 for c in SKY], 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.8
MID = Vector(FILM["middle"])


def light(place, power, size, colour):
    d = bpy.data.lights.new("light", "AREA")
    d.energy, d.size, d.color = power, size, colour
    o = bpy.data.objects.new("light", d)
    o.location = MID + Vector(place)
    o.rotation_euler = (-Vector(place)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)


light((-9, -15, 13), 4200, 6, (1, 0.95, 0.88))
light((12, -13, 3), 1500, 8, (0.85, 0.92, 1))
camera = bpy.data.cameras.new("camera")
cam = bpy.data.objects.new("camera", camera)
scene.collection.objects.link(cam)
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
r.use_persistent_data = True

for shot in EPISODE["shots"]:
    if shot["id"] not in a.shots.split(","):
        continue
    plan = FILM["shots"][shot["id"]]
    count = round(shot["end"] * a.fps) - round(shot["start"] * a.fps)
    out = pathlib.Path(a.out).resolve() / shot["id"]
    out.mkdir(parents=True, exist_ok=True)
    eye0, look0, eye1, look1, camera.lens = FILM["views"][plan["view"]]
    for f in [round((count - 1) * a.still / 100)] if a.still else range(count):
        picture = out / f"f_{f:04d}.jpg"
        if picture.exists() and not a.still:
            continue
        t = (f - count if plan.get("fromEnd") else f) / a.fps
        for move in movers:
            move.shot = t
            move(along(plan["race"], t), plan)
        go = ease(f / max(1, count - 1))
        cam.location = Vector(eye0).lerp(Vector(eye1), go)
        cam.rotation_euler = (Vector(look0).lerp(Vector(look1), go) - cam.location).to_track_quat("-Z", "Y").to_euler()
        r.filepath = str(picture)
        bpy.ops.render.render(write_still=True)
    print("SHOT", shot["id"], count, flush=True)
print("RENDERED", a.shots)
