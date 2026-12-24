"""Drops the marble on the three boards of predict.md in Blender's physics.

python <pysio>/guard.py check -b --factory-startup --python tools/arena/predict_sim.py -- <out.json>
"""
import json
import math
import pathlib
import sys

import bpy

OUT = pathlib.Path(sys.argv[sys.argv.index("--") + 1])
FPS, BALL = 30, 0.25
BOARDS = [
    dict(start=(0.6, 9.4), ramps=[(0.1, 9.0, 2.2, 8.0)]),
    dict(start=(0.6, 9.4), ramps=[(0.1, 9.0, 4.2, 7.8), (7.9, 6.6, 5.2, 5.2)]),
    dict(start=(0.6, 9.4), ramps=[(0.1, 9.0, 4.6, 8.4), (7.9, 7.2, 3.4, 6.4), (0.1, 4.6, 2.4, 3.4)]),
]


def solid(shape, friction=0.5):
    o = bpy.context.object
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bpy.ops.rigidbody.object_add(type="PASSIVE")
    r = o.rigid_body
    r.collision_shape, r.friction, r.restitution = shape, friction, 0.0
    r.use_margin, r.collision_margin = True, 0.0


def box(x, z, w, h, angle=0.0, y=0.0, friction=0.5):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=(0, -angle, 0))
    bpy.context.object.scale = (w, 1, h)
    solid("BOX", friction)


def run(board, substeps):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps, scene.frame_end = FPS, FPS * 12
    bpy.ops.rigidbody.world_add()
    world = scene.rigidbody_world
    world.substeps_per_frame, world.solver_iterations = substeps, 30
    world.point_cache.frame_end = scene.frame_end
    box(-0.5, 5, 1, 14)
    box(8.5, 5, 1, 14)
    box(4, -0.5, 10, 1)
    for y in (-0.76, 0.76):
        box(4, 5, 10, 14, y=y, friction=0)
    for x1, z1, x2, z2 in board["ramps"]:
        box((x1 + x2) / 2, (z1 + z2) / 2, math.hypot(x2 - x1, z2 - z1), 0.15, math.atan2(z2 - z1, x2 - x1))
    sx, sz = board["start"]
    bpy.ops.mesh.primitive_uv_sphere_add(radius=BALL, segments=32, ring_count=16, location=(sx, 0, sz))
    ball = bpy.context.object
    bpy.ops.rigidbody.object_add(type="ACTIVE")
    r = ball.rigid_body
    r.collision_shape, r.friction, r.restitution, r.mass = "SPHERE", 1.0, 0.0, 1
    r.use_margin, r.collision_margin, r.use_deactivation = True, 0.0, False
    r.linear_damping, r.angular_damping = 0.04, 0.1
    way, landed = [], None
    for f in range(1, scene.frame_end + 1):
        scene.frame_set(f)
        m = ball.matrix_world
        way.append([round(v, 4) for v in (m.translation.x, m.translation.z, *m.to_quaternion())])
        if landed is None and len(way) > 1:
            a, b = way[-2], way[-1]
            if b[1] < BALL + 0.02 or (b[1] < 1.6 and a[1] < 1.6 and b[1] > a[1] and way[-3][1] > a[1]):
                # The touch lies between two pictures: go on from the last one before it by free fall.
                k = -2 if a[1] > BALL + 0.02 else -3
                before, last = way[k - 1], way[k]
                vz = (last[1] - before[1]) * FPS - 9.81 / FPS / 2
                fall = (vz + math.sqrt(vz * vz + 2 * 9.81 * max(0, last[1] - BALL))) / 9.81
                landed = round(last[0] + (last[0] - before[0]) * FPS * fall, 3)
                stop = f + 45
        if landed is not None and f >= stop:
            break
    return landed, way


result = {}
for i, board in enumerate(BOARDS, 1):
    x, way = run(board, 60)
    other = run(board, 200)[0]
    result[str(i)] = dict(x=x, x_fine=other, way=way, **board)
    print("RUN board", i, "lands at", x, "with finer steps", other, "path", [p[:2] for p in way[::9]], flush=True)
OUT.write_text(json.dumps(result), encoding="utf8")
