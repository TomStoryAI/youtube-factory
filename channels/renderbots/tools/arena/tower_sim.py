"""Builds every tower of a folder in Blender's physics and tilts the table.

python <pysio>/guard.py check -b --factory-startup --python tools/arena/tower_sim.py -- <designs dir> <out.json>
"""
import json
import math
import pathlib
import sys

import bpy

SRC, OUT = map(pathlib.Path, sys.argv[sys.argv.index("--") + 1:][:2])
FPS, STILL, SWING, AFTER, TILT = 30, 1, 10, 2, 8
SIZE = {"flat": (1.0, 0.5), "up": (0.5, 1.0)}


def faults(presents):
    bad = [f"{len(presents)} presents"] if len(presents) > 24 else []
    boxes = [(x, z, *SIZE[how]) for x, z, how in presents]
    for i, (x, z, w, h) in enumerate(boxes):
        if z - h / 2 < -0.002:
            bad.append(f"present {i + 1} is inside the table")
        for j, (x2, z2, w2, h2) in enumerate(boxes[:i]):
            if (w + w2) / 2 - abs(x - x2) > 0.002 and (h + h2) / 2 - abs(z - z2) > 0.002:
                bad.append(f"presents {j + 1} and {i + 1} overlap")
    return bad


def lean(t):
    """Angle of the table in radians: once to the right, once to the left."""
    t -= STILL
    return math.radians(TILT) * math.sin(math.tau * t / SWING) if 0 < t < SWING else 0.0


def box(x, z, w, d, h, kind):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, 0, z))
    o = bpy.context.object
    o.scale = (w, d, h)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bpy.ops.rigidbody.object_add(type=kind)
    r = o.rigid_body
    # Blender multiplies both partners: 0.7746 squared is 0.6.
    r.collision_shape, r.friction, r.restitution = "BOX", 0.6 ** 0.5, 0
    r.use_margin, r.collision_margin, r.use_deactivation = True, 0.0, False
    r.linear_damping, r.angular_damping = 0.04, 0.1
    return o


def run(presents):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.frame_end = FPS * (STILL + SWING + AFTER) + 1
    bpy.ops.rigidbody.world_add()
    world = scene.rigidbody_world
    world.substeps_per_frame, world.solver_iterations = 20, 50
    world.point_cache.frame_end = scene.frame_end
    table = box(0, -0.25, 4, 3, 0.5, "PASSIVE")
    # An animated passive body only pushes others along when it counts as animated.
    table.rigid_body.type = "ACTIVE"
    table.rigid_body.kinematic = True
    for f in range(1, scene.frame_end + 1):
        angle = lean((f - 1) / FPS)
        # The table turns around the middle of its top, not around its own centre.
        table.location = (-0.25 * math.sin(angle), 0, -0.25 * math.cos(angle))
        table.rotation_euler.y = angle
        table.keyframe_insert("location", frame=f)
        table.keyframe_insert("rotation_euler", frame=f)
    for curve in table.animation_data.action.fcurves:
        for key in curve.keyframe_points:
            key.interpolation = "LINEAR"
    boxes = [box(x, z, SIZE[how][0], 1, SIZE[how][1], "ACTIVE") for x, z, how in presents]
    way = []
    for f in range(1, scene.frame_end + 1):
        scene.frame_set(f)
        if abs(table.matrix_world.to_euler().y - lean((f - 1) / FPS)) > 0.001:
            raise RuntimeError("the table does not follow the tilt")
        way.append([[round(v, 4) for v in (*o.matrix_world.translation, *o.matrix_world.to_quaternion())] for o in boxes])
    tops = [max((o.matrix_world @ v.co).z for v in o.data.vertices) for o in boxes]
    return round(max([t for t in tops if t > 0], default=0), 3), way


result = {}
for file in sorted(SRC.glob("*.json")):
    design = json.loads(file.read_text(encoding="utf8")).get("design") or {}
    presents = design.get("presents") or []
    bad = faults(presents) if presents else ["no design"]
    start = max((z + SIZE[how][1] / 2 for _, z, how in presents), default=0)
    height, way = (None, []) if bad else run(presents)
    result[file.stem] = dict(before=start, after=height, faults=bad, presents=presents, way=way)
    print("RUN", file.stem, "before", start, "after", height, "faults", bad[:3], "presents", len(presents), flush=True)
OUT.write_text(json.dumps(result), encoding="utf8")
