"""Stands every domino layout of a folder up in Blender's physics and pushes the first one.

python <pysio>/guard.py check -b --factory-startup --python tools/arena/domino_sim.py -- <designs dir> <out.json>
"""
import json
import math
import pathlib
import sys

import bpy
from mathutils import Matrix

SRC, OUT = map(pathlib.Path, sys.argv[sys.argv.index("--") + 1:][:2])
FPS, LIMIT = 30, 20
WIDE, THICK, TALL = 0.5, 0.12, 1.0
PUSH = 12          # frames in which the first domino is tipped by hand


def corners(d):
    x, y, a = d[0], d[1], math.radians(d[2])
    c, s = math.cos(a), math.sin(a)
    return [(x + c * u - s * v, y + s * u + c * v) for u, v in
            ((THICK / 2, WIDE / 2), (THICK / 2, -WIDE / 2), (-THICK / 2, -WIDE / 2), (-THICK / 2, WIDE / 2))]


def overlap(a, b):
    """Separating axis test for two rectangles."""
    for d in (a, b):
        for turn in (0, 90):
            r = math.radians(d[2] + turn)
            axis = (math.cos(r), math.sin(r))
            pa, pb = ([p[0] * axis[0] + p[1] * axis[1] for p in corners(q)] for q in (a, b))
            if max(pa) <= min(pb) + 1e-6 or max(pb) <= min(pa) + 1e-6:
                return False
    return True


def faults(dominoes):
    bad = [f"{len(dominoes)} dominoes"] if len(dominoes) > 100 else []
    for i, d in enumerate(dominoes):
        if not (0.299 <= d[0] <= 3.701 and 0.299 <= d[1] <= 6.701):
            bad.append(f"domino {i + 1} is too close to the edge")
        bad += [f"dominoes {j + 1} and {i + 1} overlap" for j, e in enumerate(dominoes[:i]) if overlap(d, e)]
    return bad


def run(dominoes):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps, scene.frame_end = FPS, FPS * LIMIT + 1
    bpy.ops.rigidbody.world_add()
    world = scene.rigidbody_world
    world.substeps_per_frame, world.solver_iterations = 20, 20
    world.point_cache.frame_end = scene.frame_end
    bpy.ops.mesh.primitive_cube_add(size=1, location=(2, 3.5, -0.5))
    bpy.context.object.scale = (30, 30, 1)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    objects = []
    for i, (x, y, heading) in enumerate([(0, 0, 0), *dominoes]):
        if i:
            bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, TALL / 2), rotation=(0, 0, math.radians(heading)))
            bpy.context.object.scale = (THICK, WIDE, TALL)
            bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        bpy.ops.rigidbody.object_add(type="ACTIVE" if i else "PASSIVE")
        o = bpy.context.object
        r = o.rigid_body
        r.collision_shape, r.friction, r.restitution = "BOX", 0.5 ** 0.5, 0.1
        r.use_margin, r.collision_margin, r.use_deactivation = True, 0.0, False
        if i:
            objects.append(o)
    # The push: the first domino is tipped over its lower front edge, then physics takes over.
    first = objects[0]
    x, y, heading = dominoes[0]
    stand = Matrix.Translation((x, y, TALL / 2)) @ Matrix.Rotation(math.radians(heading), 4, "Z")
    edge = Matrix.Translation((THICK / 2, 0, -TALL / 2))
    first.rotation_mode = "XYZ"
    for f in range(1, PUSH + 1):
        tip = Matrix.Rotation(math.radians(11) * ((f - 1) / (PUSH - 1)) ** 2, 4, "Y")
        first.matrix_world = stand @ edge @ tip @ edge.inverted()
        first.keyframe_insert("location", frame=f)
        first.keyframe_insert("rotation_euler", frame=f)
    first.rigid_body.kinematic = True
    first.rigid_body.keyframe_insert("kinematic", frame=PUSH - 1)
    first.rigid_body.kinematic = False
    first.rigid_body.keyframe_insert("kinematic", frame=PUSH)
    way = []
    for f in range(1, scene.frame_end + 1):
        scene.frame_set(f)
        way.append([[round(v, 4) for v in (*o.matrix_world.translation, *o.matrix_world.to_quaternion())] for o in objects])
        # Finished when nothing has moved for a second.
        if f > 60 and f % 15 == 0:
            moved = max(abs(p - q) for a, b in zip(way[-1], way[-31]) for p, q in zip(a[:3], b[:3]))
            if moved < 0.002:
                break
    fallen = sum(abs((o.matrix_world.to_3x3().col[2]).z) < 0.9 for o in objects)
    return fallen, way


result = {}
for file in sorted(SRC.glob("*.json")):
    design = json.loads(file.read_text(encoding="utf8")).get("design") or {}
    dominoes = design.get("dominoes") or []
    bad = faults(dominoes) if dominoes else ["no design"]
    fallen, way = (0, []) if bad else run(dominoes)
    score = 0 if bad else 2 * fallen - len(dominoes)
    result[file.stem] = dict(score=score, fallen=fallen, faults=bad, dominoes=dominoes, way=way)
    print("RUN", file.stem, "score", score, "fallen", fallen, "of", len(dominoes), "seconds", len(way) / FPS, "faults", bad[:3], flush=True)
OUT.write_text(json.dumps(result), encoding="utf8")
