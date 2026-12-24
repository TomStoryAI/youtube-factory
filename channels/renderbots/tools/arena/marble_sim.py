"""Runs every marble-run design of a folder in Blender's own physics and writes the marble's way.

python <pysio>/guard.py check -b --factory-startup --python tools/arena/marble_sim.py -- <designs dir> <out.json>
"""
import json
import math
import pathlib
import sys

import bpy

SRC, OUT = map(pathlib.Path, sys.argv[sys.argv.index("--") + 1:][:2])
FPS, LIMIT = 30, 40
BALL, START, THICK = 0.3, (0.8, 13.4), 0.15


def faults(planks):
    bad = []
    if len(planks) > 10:
        bad.append(f"{len(planks)} planks")
    for i, (x1, z1, x2, z2) in enumerate(planks):
        length = math.hypot(x2 - x1, z2 - z1)
        if not 0.01 < length < 3.401:
            bad.append(f"plank {i + 1} is {length:.2f} long")
        if min(x1, x2) < -0.001 or max(x1, x2) > 4.001 or min(z1, z2) < -0.001 or max(z1, z2) > 14.001:
            bad.append(f"plank {i + 1} leaves the board")
        s = ((START[0] - x1) * (x2 - x1) + (START[1] - z1) * (z2 - z1)) / max(length ** 2, 1e-9)
        s = max(0, min(1, s))
        if math.hypot(x1 + s * (x2 - x1) - START[0], z1 + s * (z2 - z1) - START[1]) < 0.749:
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
    world.substeps_per_frame, world.solver_iterations = 20, 30
    world.point_cache.frame_end = scene.frame_end
    box(-0.5, 7, 1, 16)
    box(4.5, 7, 1, 16)
    box(2, -0.5, 6, 1)
    box(2.6, 0.4, 0.06, 0.8)
    # Smooth panes in front and behind keep the marble on the board without slowing it down.
    for y in (-0.81, 0.81):
        box(2, 7, 6, 16, y=y, friction=0)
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
        if done is None and x > 2.6 and z < 0.7:
            done = (f - 1) / FPS
        if done is not None and (f - 1) / FPS > done + 1:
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
    print("RUN", file.stem, "seconds", done, "end", end, "faults", bad, "planks", len(planks), flush=True)
OUT.write_text(json.dumps(result), encoding="utf8")
