"""Motion test of the drawn Pysio: cheeks, empty nose spot, shock. 12 drawings per second, like classic cartoons.

blender -b --factory-startup -P motion_test.py -- PLATEDIR OUTDIR first last       (drawing numbers)
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy

import drawn_pysio as dp
import poses as ps
from inkdraw import Page

RATE, LENGTH = 12, 6.5


def ease(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def out(x):
    return 1 - (1 - min(1.0, max(0.0, x))) ** 3


def pop(x):
    """Fast, a little too far, settles."""
    x = min(1.0, max(0.0, x))
    return 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2


KIND = {"io": ease, "out": out, "pop": pop}


def tr(t, keys):
    if t <= keys[0][0]:
        return keys[0][1]
    for a, b in zip(keys, keys[1:]):
        if t < b[0]:
            k = KIND[b[2] if len(b) > 2 else "io"]((t - a[0]) / (b[0] - a[0]))
            if isinstance(a[1], tuple):
                return tuple(x + (y - x) * k for x, y in zip(a[1], b[1]))
            return a[1] + (b[1] - a[1]) * k
    return keys[-1][1]


# elbow x y, wrist x y, direction of the mitten x y
L_CHEEK, L_OFF = (92, 640, 170, 484, .45, -.89), (80, 648, 142, 508, .30, -.95)
R_CHEEK, R_OFF = (700, 620, 596, 462, -.38, -.92), (712, 628, 628, 488, -.22, -.97)
R_NOSE, R_NEAR = (700, 610, 556, 446, -.86, -.50), (712, 616, 592, 462, -.80, -.60)
L_IN, R_IN = (104, 694, 236, 652, .62, -.78), (676, 690, 540, 640, -.62, -.78)
L_OUT, R_OUT = (92, 640, 48, 520, -.45, -.89), (680, 640, 724, 520, .48, -.88)

LEFT = [(0, L_OFF), (.30, L_OFF), (.45, L_CHEEK), (.62, L_CHEEK), (.80, L_OFF), (1.30, L_OFF), (1.45, L_CHEEK), (3.70, L_CHEEK), (4.05, L_IN), (4.30, L_OUT, "pop")]
RIGHT = [(0, R_OFF), (.80, R_OFF), (.95, R_CHEEK), (1.10, R_CHEEK), (1.28, R_OFF), (1.45, R_CHEEK), (1.75, R_CHEEK), (2.15, R_NEAR), (2.32, R_NOSE), (2.60, R_NOSE),
         (2.78, R_NEAR), (2.94, R_NOSE), (3.70, R_NOSE), (4.05, R_IN), (4.30, R_OUT, "pop")]
ROT = [(0, .02), (.45, .055), (.62, .055), (.95, -.02), (1.1, -.02), (1.45, .02), (2.2, .02), (2.4, .07), (3.7, .08), (4.05, .10), (4.28, -.05, "pop"), (5.0, -.05), (5.2, -.02), (6.5, -.02)]
SHIFT = [(0, 0.0), (3.7, 0.0), (4.05, 16.0), (4.25, -20.0, "out"), (4.5, -10.0), (6.5, -10.0)]
SQUASH = [(0, 0.0), (3.7, 0.0), (4.05, .055), (4.22, -.05, "out"), (4.45, .012), (4.65, 0.0)]
WORRY = [(0, 0.0), (2.35, 0.0), (2.75, 1.0)]
GAZE = [(0, (3, -3)), (.3, (3, -3)), (.5, (-7, 4)), (.7, (-7, 4)), (.95, (9, 4)), (1.2, (9, 4)), (1.5, (3, -3)), (2.1, (3, -3)), (2.35, (7, 6)), (3.0, (7, 6)), (3.12, (-8, 0)), (3.36, (-8, 0)),
        (3.48, (10, 0)), (3.8, (10, 0)), (4.0, (2, 7)), (4.2, (2, -4)), (5.05, (2, -4)), (5.17, (-6, -3)), (5.45, (-6, -3)), (5.57, (8, -5)), (6.5, (8, -5))]
WIDE = [(0, 1.0), (4.05, .96), (4.25, 1.20, "out"), (4.6, 1.14), (6.5, 1.14)]
BUBBLE = [(4.62, 0.0), (4.95, 1.0, "pop")]
BLINK = (.12, 1.72, 3.94, 5.92)


def draw(t, M):
    br = math.sin(t * 2 * math.pi / 2.2)
    P = Page("fig", .64, (640, 142), 1)
    sq = tr(t, SQUASH) - .004 * br
    le, ri = tr(t, LEFT), tr(t, RIGHT)
    shut = any(b <= t < b + .10 for b in BLINK) or 3.86 < t < 4.06
    w = tr(t, WORRY)
    oh = t >= 4.14
    brow = "up" if oh else ("calm", "worried", w)
    mouth = "oh" if oh else ("smile", "worried", w)
    lag = (tr(t - .10, SHIFT) - tr(t, SHIFT)) * .004 + (tr(t - .10, ROT) - tr(t, ROT)) * .5
    with P.move((390, 960), scale=(1 + .6 * sq, 1 - sq)):
        ps.lower(P, M)

        def arm(a, s, thumb):
            ps.arm(P, M, s, a[:2], a[2:4], a[4:], thumb, .92)
        if oh:
            ps.chest(P, M)
            ps.buttons(P, M, (0, 1, 2))
            arm(le, ps.L, -1)
            arm(ri, ps.R, 1)
        else:
            ps.chest(P, M)
            ps.buttons(P, M, (0, 1, 2))
        ps.head(P, M, tr(t, ROT) + .006 * br, (0, tr(t, SHIFT) - 1.5 * br), eyes="shut" if shut else "open", gaze=tr(t, GAZE), wide=tr(t, WIDE), brows=brow, mouth=mouth)
        dp.scarf(P, M, lag)
        if not oh:
            arm(le, ps.L, -1)
            arm(ri, ps.R, -1 if t > 1.95 else 1)
    k = tr(t, BUBBLE)
    if k > .02:
        B = Page("bub", 1, seed=12)
        B.z = 3
        with B.move((1010, 326), scale=k):
            with B.move((1236, 236), rot=.012 * math.sin(t * 2.1), to=(1236, 236 + 3 * math.sin(t * 2.6))):
                ps.bubble(B, M, 1236, 236, 212, 158, (1002, 330))
                with B.move((140, 80), (1236, 236), .06, .96):
                    ps.carrot(B, M)


def main():
    a = sys.argv[sys.argv.index("--") + 1:]
    plates, out_, f0, f1 = a[0], os.path.abspath(a[1]), int(a[2]), int(a[3])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(3)
    sc = bpy.context.scene
    M = ps.mats()
    im = ps.load(f"{plates}/bed.png")
    ps.picture_plane("room", im, -1)
    ps.lap(ps.over("b", 7), M)
    ps.picture_plane("front", im, 5, ps.grown(f"{plates}/bed_front.png"))
    ps.picture_plane("rim", *(lambda q: (q[0], 6, q[1]))(ps.page_frame()))
    ps.camera(sc)
    keep = set(bpy.data.objects)
    for f in range(f0, f1 + 1):
        for o in [o for o in bpy.data.objects if o not in keep]:
            me = o.data
            bpy.data.objects.remove(o)
            bpy.data.meshes.remove(me)
        draw(f / RATE, M)
        sc.render.filepath = os.path.join(out_, f"d_{f:04d}.png")
        bpy.ops.render.render(write_still=True)


main()
