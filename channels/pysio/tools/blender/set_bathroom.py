"""The little round bathroom on the ground floor: same method and materials as the bedroom, blue tiles on the lower wall.

blender -b --factory-startup -P set_bathroom.py -- OUTDIR
Writes room.png (empty room), window.png (white where the window is open) and cams.json.
Metres, z up, we look west (+y): window over the tub on the left, wash basin on the right. The door to the hallway is behind us.
Tub, basin, mirror, shelf things, towel, mat and duck are drawn (props_bathroom.py).
"""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Matrix, Vector, noise

import paintkit as pk
import set_bedroom as sb
import set_playroom as sp
from paintkit import MeshB, lin

R, SPRING, RISE = 3.3, 2.25, 1.15
TILED = 1.02                                    # height of the tiles
WIN_A, WIN_Z, WIN_R = math.radians(-19), 1.62, .60
RIBS = (-78, -46, 3, 28, 68)
SHELF = (9, 25.5, 1.62)                          # angles and height of the little board
VIEW = ((.05, -4.05, 1.42), (.05, .6, .92), 31)


def on_wall(a, z, inset=0.0):
    if z <= SPRING:
        r = R - inset
        return Vector((r * math.sin(a), r * math.cos(a), z))
    q = min((z - SPRING) / 1.4, math.radians(87))
    r = (R - inset) * math.cos(q)
    return Vector((r * math.sin(a), r * math.cos(a), SPRING + (RISE - inset * .6) * math.sin(q)))


WIN_N = Vector((math.sin(WIN_A), math.cos(WIN_A), 0))
WIN_X = Vector((math.cos(WIN_A), -math.sin(WIN_A), 0))
WIN_C = WIN_N * (R - .02) + Vector((0, 0, WIN_Z))


def in_window(p, more=0.0):
    q = p - WIN_C
    return p.y > 0 and math.hypot(q.dot(WIN_X), q.z) < WIN_R + more


def tile_paint():
    p = pk.Paint("tiles")
    k = p.k
    b = k.mix(k.step(p.tint, .0, 1.0), lin("#A9CFDD"), lin("#C6E0E8"))
    return p.finish(b, lin("#83B0C4"), lin("#DDEFF3"), mottle=.07, ink=.45, crease=0, contour=.2)


def materials():
    sb.LAMP, sb.SHAFT_LAMP = Vector((.55, 1.2, 2.15)), Vector((20, 20, 20))
    M = sb.materials()
    M["tiles"] = tile_paint()
    return M


def shell(M):
    A0, A1 = math.radians(-120), math.radians(120)
    span = A1 - A0
    b = MeshB()
    b.sheet(lambda u, v: on_wall(A0 + span * u, TILED + v * (SPRING - TILED)), 380, 44, lambda u, v: (u * span * R, v * (SPRING - TILED)), lambda p: not in_window(p, .05))
    b.build("Wall", M["wall"])
    b = MeshB()
    b.sheet(lambda u, v: on_wall(A0 + span * u, SPRING + v * 2.1), 90, 26, lambda u, v: (u * span * R * .9, v * 2.4))
    b.build("Ceiling", M["ceil"]).visible_shadow = False
    # tiles: every one is its own little plate, so that ink runs between them
    b = MeshB()
    n, rows = 80, 6
    rng = random.Random(5)
    for i in range(n):
        for j in range(rows):
            a0, a1 = A0 + span * i / n, A0 + span * (i + 1) / n
            z0, z1 = .15 + (TILED - .15) * j / rows, .15 + (TILED - .15) * (j + 1) / rows
            mid = on_wall((a0 + a1) / 2, (z0 + z1) / 2)
            if in_window(mid, .02):
                continue
            b.next(rng.random())
            b.sheet(lambda u, v: on_wall(a0 + (a1 - a0) * (.02 + .96 * u), z0 + (z1 - z0) * (.02 + .96 * v), .004 * rng.random()), 2, 2, new=False)
    b.build("Tiles", M["tiles"])
    b = MeshB()
    b.sheet(lambda u, v: on_wall(A0 + span * u, v * (TILED + .02), -.012), 120, 6)
    b.build("Grout", M["cream"])
    # floor boards
    c, s = math.cos(math.radians(70)), math.sin(math.radians(70))

    def xy(u, v):
        return -6 + 12 * u, -8 + 13 * v
    b = MeshB()
    b.sheet(lambda u, v: Vector((*xy(u, v), 0)), 4, 4, lambda u, v: (xy(u, v)[0] * c - xy(u, v)[1] * s * .55 + 30, xy(u, v)[0] * s + xy(u, v)[1] * c + 30))
    b.build("Floor", M["floor"])
    # wooden border on top of the tiles, skirting below
    b = MeshB()
    for i in range(120):
        a = A0 + span * (i + .5) / 120
        m = on_wall(a, TILED + .02, .02)
        if not in_window(on_wall(a, TILED + .02), .16):
            b.box((R * span / 120 + .01, .05, .06), Matrix.Translation(m) @ Matrix.Rotation(-a, 4, "Z"), 0, new=False)
    b.build("Border", M["frame"])
    b = MeshB()
    for i in range(80):
        a = A0 + span * (i + .5) / 80
        b.box((R * span / 80 + .01, .05, .16), Matrix.Translation(on_wall(a, .08, .03)) @ Matrix.Rotation(-a, 4, "Z"), 0, new=False)
    b.build("Skirting", M["frame"])
    # beams that begin over the tiles and bend into the ceiling
    b = MeshB()
    for deg in RIBS:
        a = math.radians(deg)
        pts, rad = [], []
        for i in range(26):
            z = 1.55 + i / 25 * 2.2
            t = min(1, (z - 1.55) / .8)
            pts.append(on_wall(a + .02 * math.sin(z * 2 + deg), z, .03 + .30 * t ** 1.8))
            rad.append(.105 * (.55 + .45 * min(1, i / 4)) * (1 + .06 * math.sin(z * 5 + deg)))
        b.tube(pts, rad, 12)
    b.tube([on_wall(math.radians(-120 + 4 * i), SPRING + .02 * math.sin(i * 1.3), .04) for i in range(61)], .075, 10)
    b.build("Trunks", M["beam"], wobble=.02).visible_shadow = False


def window(M):
    b = MeshB()
    sb.ring_frame(b, WIN_C, WIN_R + .08, .18, .15, WIN_N, WIN_X)
    sb.ring_frame(b, WIN_C + WIN_N * .05, WIN_R + .005, .14, .06, WIN_N, WIN_X)
    rot = Matrix((WIN_X, WIN_N, Vector((0, 0, 1)))).transposed().to_4x4()
    b.box((.06, .06, WIN_R * 2), Matrix.Translation(WIN_C + WIN_N * .05) @ rot)
    b.box((WIN_R * 2, .06, .06), Matrix.Translation(WIN_C + WIN_N * .045) @ rot)
    b.build("Window", M["frame"], wobble=.01)
    b = MeshB()
    r = WIN_R - .04
    for x0, x1 in ((-r, -.04), (.04, r)):
        b.tube([WIN_C + WIN_X * (x0 + (x1 - x0) * i / 12) + WIN_N * .03 + Vector((0, 0, .045 + .015 * math.sin(i * 1.4))) for i in range(13)], [.010 + .036 * math.sin(math.pi * (i + .3) / 12.6) for i in range(13)], 8)
    b.tube([WIN_C + WIN_X * math.cos(a) * r + WIN_N * .05 + Vector((0, 0, math.sin(a) * r)) for a in [math.radians(205 + 130 * i / 20) for i in range(21)]], [.016 + .055 * math.sin(math.pi * (i + .3) / 20.6) for i in range(21)], 8)
    b.build("WindowSnow", M["white"])
    b = MeshB()
    b.sheet(lambda u, v: Vector((-9 + 18 * u, 12, -4 + 13 * v)), 2, 2)
    b.build("Sky", M["sky"]).visible_shadow = False


def shelf(M):
    b = MeshB()
    a0, a1, z = math.radians(SHELF[0]), math.radians(SHELF[1]), SHELF[2]
    ln = (a1 - a0) * R

    def at(u, r, zz):
        a = a0 + (a1 - a0) * u
        return Vector((r * math.sin(a), r * math.cos(a), zz))
    for zz in (z, z - .05):
        b.sheet(lambda u, v, zz=zz: at(u, R - .02 - .24 * v, zz), 10, 2, lambda u, v: (v * .24 + 5, u * ln), new=False)
    b.sheet(lambda u, v: at(u, R - .26, z - .05 + .05 * v), 10, 1, lambda u, v: (v * .05 + 9, u * ln), new=False)
    for u in (0, 1):
        b.sheet(lambda p, v, u=u: at(u, R - .02 - .24 * p, z - .05 + .05 * v), 2, 1, new=False)
    for u in (.15, .85):
        b.next()
        low, p1 = at(u, R - .03, z - .24), at(u, R - .20, z - .055)
        b.tube([low, low.lerp(p1, .4) + Vector((0, 0, -.015)), p1], [.024, .027, .022], 8)
    # hooks for the towel
    h = math.radians(53)
    b.next()
    b.box((.46, .05, .10), Matrix.Translation(on_wall(h, 1.36, .02)) @ Matrix.Rotation(-h, 4, "Z"), 0)
    for d in (-.05, 0, .05):
        p = on_wall(h + d, 1.35, .05)
        b.tube([p, p + Vector((-math.sin(h), -math.cos(h), -.02)) * .06, p + Vector((-math.sin(h), -math.cos(h), .5)) * .08], .012, 8)
    b.build("Shelf", M["frame"], wobble=.004)


def garland(M):
    rng = random.Random(33)
    b, c = MeshB(), MeshB()
    marks = [(-100, 2.42, .22), (-62, 2.40, .22), (-28, 2.42, .16), (2, 2.44, .20), (30, 2.42, .22), (64, 2.42, .2), (100, 2.42, 0)]
    pts = []
    for (a, z, sag), (a2, z2, _) in zip(marks, marks[1:]):
        for i in range(12):
            t = i / 12
            zz = z + (z2 - z) * t - sag * 4 * t * (1 - t)
            pts.append(on_wall(math.radians(a + (a2 - a) * t), min(zz, SPRING), .40 + max(0, zz - SPRING) * .5) + Vector((0, 0, max(0, zz - SPRING))))
    sb.garland_piece(b, c, pts, .115, rng, 620)
    b.build("Garland", M["fir"]).visible_shadow = False
    c.build("PineCones", M["cone"])


def main():
    out = os.path.abspath(sys.argv[sys.argv.index("--") + 1])
    os.makedirs(out, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    random.seed(17)
    noise.seed_set(17)
    M = materials()
    shell(M)
    window(M)
    shelf(M)
    garland(M)
    sb.lights()
    pk.setup_render(sc)
    pk.setup_compositor(sc, 1920, 1080)
    sp.VIEWS["bath"] = VIEW
    with open(os.path.join(out, "cams.json"), "w") as f:
        json.dump({"bath": sp.aim(sc, "bath")}, f, indent=1)
    sc.eevee.taa_render_samples = 48
    sc.render.filepath = os.path.join(out, "room.png")
    bpy.ops.render.render(write_still=True)
    sc.use_nodes = False
    sc.eevee.taa_render_samples = 8
    sp.mask(sc, ("Sky",))
    sc.render.filepath = os.path.join(out, "window.png")
    bpy.ops.render.render(write_still=True)
    print("PLATES DONE")


if __name__ == "__main__":
    main()
