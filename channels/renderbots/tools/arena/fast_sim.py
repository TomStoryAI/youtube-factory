"""Runs every track from fast.md in Blender's physics and writes the marble's way.

python <pysio>/guard.py check -b --factory-startup --python tools/arena/fast_sim.py -- <designs dir> <out.json> [substeps]
"""
import json
import math
import pathlib
import sys

import bpy

ARGS = sys.argv[sys.argv.index("--") + 1:]
SRC, OUT = map(pathlib.Path, ARGS[:2])
SUBSTEPS = int(ARGS[2]) if len(ARGS) > 2 else 20
FPS, LIMIT, FINISH = 60, 15, 11.4
BALL, START, THICK = 0.25, (0.5, 4.5), 0.12


def faults(planks):
    bad = [f"{len(planks)} planks"] if len(planks) > 12 else []
    for i, (x1, z1, x2, z2) in enumerate(planks):
        length = math.hypot(x2 - x1, z2 - z1)
        if not 0.01 < length < 4.01:
            bad.append(f"plank {i + 1} is {length:.2f} long")
        if min(x1, x2) < -0.001 or max(x1, x2) > 12.001 or min(z1, z2) < -0.001 or max(z1, z2) > 5.001:
            bad.append(f"plank {i + 1} leaves the board")
        s = ((START[0] - x1) * (x2 - x1) + (START[1] - z1) * (z2 - z1)) / max(length ** 2, 1e-9)
        s = max(0, min(1, s))
        if math.hypot(x1 + s * (x2 - x1) - START[0], z1 + s * (z2 - z1) - START[1]) < 0.349:
            bad.append(f"plank {i + 1} is too close to the start")
    return bad


def body(o, kind, shape, friction, bounce):
    bpy.context.view_layer.objects.active = o
    bpy.ops.rigidbody.object_add(type=kind)
    r = o.rigid_body
    r.collision_shape, r.friction, r.restitution = shape, friction, bounce
    r.use_margin, r.collision_margin = True, 0.0
    return r


def box(x, z, sx, sz, angle=0.0, y=0.0, friction=0.5):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=(0, -angle, 0))
    o = bpy.context.object
    o.scale = (sx, 1, sz)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    # Blender multiplies the values of both partners; the marble carries the other factor.
    body(o, "PASSIVE", "BOX", friction, 1.0)


def run(planks):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.frame_end = FPS * LIMIT + 1
    bpy.ops.rigidbody.world_add()
    world = scene.rigidbody_world
    world.substeps_per_frame, world.solver_iterations = SUBSTEPS, 30
    world.point_cache.frame_end = scene.frame_end
    box(-0.5, 3, 1, 8)
    box(7, -0.5, 16, 1)
    box(FINISH, 0.25, 0.06, 0.5)
    box(FINISH, 3.5, 0.06, 3)
    for y in (-0.76, 0.76):
        box(7, 3, 16, 8, y=y, friction=0)
    for x1, z1, x2, z2 in planks:
        box((x1 + x2) / 2, (z1 + z2) / 2, math.hypot(x2 - x1, z2 - z1), THICK, math.atan2(z2 - z1, x2 - x1))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=BALL, segments=32, ring_count=16, location=(START[0], 0, START[1]))
    ball = bpy.context.object
    r = body(ball, "ACTIVE", "SPHERE", 1.0, 0.3)
    r.mass, r.linear_damping, r.angular_damping, r.use_deactivation = 1, 0.04, 0.1, False
    way, done = [], None
    for f in range(1, scene.frame_end + 1):
        scene.frame_set(f)
        m = ball.matrix_world
        x, z = m.translation.x, m.translation.z
        way.append([round(x, 4), round(z, 4), *[round(v, 4) for v in m.to_quaternion()]])
        if done is None and x >= FINISH:
            before = way[-2][0]
            done = round((f - 2 + (FINISH - before) / (x - before)) / FPS, 3)
        if done is not None and (f - 1) / FPS > done + 0.5:
            break
    return done, way


result = {}
for file in sorted(SRC.glob("*.json")):
    design = json.loads(file.read_text(encoding="utf8")).get("design") or {}
    planks = design.get("planks") or []
    bad = faults(planks) if planks else ["no design"]
    done, way = (None, []) if bad else run(planks)
    result[file.stem] = dict(seconds=done, faults=bad, planks=planks, way=way)
    end = way[-1][:2] if way else None
    print("RUN", file.stem, "seconds", done, "end", end, "faults", bad[:3], "planks", len(planks), flush=True)
OUT.write_text(json.dumps(result), encoding="utf8")
