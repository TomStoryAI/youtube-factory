"""The bedroom set: round tree-trunk room, bed, window, garland, toys and the winding stairs.

Units are metres, z is up, the back wall is at +y, the camera looks from -y.
Angles on the wall are measured from the back (+y) towards the right (+x).
"""
import math
import random

import bpy
from mathutils import Matrix, Vector, noise

import paintkit as pk
from paintkit import MeshB, flat, lin, wood

R = 4.0                     # room radius
SPRING = 2.5                # wall height before the ceiling starts to curve
WIN = dict(x=0.0, z=1.72, r=0.80)
DOOR_A = math.radians(38)
DOOR_HALF, DOOR_SPRING = 0.64, 1.42
OUT = Vector((math.sin(DOOR_A), math.cos(DOOR_A), 0))      # from the room through the door
SIDE = Vector((math.cos(DOOR_A), -math.sin(DOOR_A), 0))    # to the right, seen from the room
DOOR = OUT * R

SHAFT_R = 1.62
SHAFT = OUT * (R + 1.35)    # axis of the winding stairs
PHI0 = math.atan2(-OUT.y, -OUT.x)                          # where you step in from the room
STEP_A, STEP_H, STEP_N = math.radians(17), 0.19, 31
FIRST = PHI0 - math.radians(40)                            # front edge of the first step

BED_POS, BED_ROT = Vector((-1.62, 0.85, 0)), math.radians(-30)
BED = Matrix.Translation(BED_POS) @ Matrix.Rotation(BED_ROT, 4, "Z")   # x: head to foot, -y: our side
BED_L, BED_W, MATTRESS = 2.6, 1.42, 0.60
LAMP = Vector((0.95, 1.9, 2.62))
SHAFT_LAMP = SHAFT + Vector((math.cos(PHI0 - 2.15), math.sin(PHI0 - 2.15), 0)) * 1.28 + Vector((0, 0, 2.95))


def on_wall(a, z, inset=0.0):
    """Point on the wall/ceiling. z above SPRING follows the curved ceiling."""
    if z <= SPRING:
        r = R - inset
        return Vector((r * math.sin(a), r * math.cos(a), z))
    q = min((z - SPRING) / 1.9, math.radians(86))
    r = (R - inset) * math.cos(q)
    return Vector((r * math.sin(a), r * math.cos(a), SPRING + (1.75 - inset) * math.sin(q)))


def stair_floor(phi):
    """Height of the tread below the angle phi (measured like PHI0, falling as you climb)."""
    i = math.floor((FIRST - phi) / STEP_A)
    return 0.0 if i < 0 else min(i + 1, STEP_N) * STEP_H


def stair_point(phi, r):
    return SHAFT + Vector((math.cos(phi) * r, math.sin(phi) * r, 0))


def materials():
    pk.GLOWS[:] = [(LAMP, 2.1, .85), (SHAFT_LAMP, 1.9, .5)]
    M = {}
    M["wall"] = wood("wall", "#B98548", "#80532E", "#CFA064", plank=.30, fine=.75, grain=.9)
    M["ceil"] = wood("ceil", "#9C6A3A", "#6B4325", "#B98648", plank=.36, fine=.95, grain=1.0, lo=.06)
    M["floor"] = wood("floor", "#C89353", "#8C5D33", "#DBAE70", plank=.27, length=1.7, fine=.9, grain=.75)
    M["beam"] = wood("beam", "#8E5D33", "#5C391F", "#A87443", grain=1.15)
    M["bed"] = wood("bed", "#96592F", "#633619", "#AE6F3E", plank=.21, fine=.6, grain=.9)
    M["frame"] = wood("frame", "#8A5630", "#5A351B", "#A06A3C", grain=1.0)
    M["step"] = wood("step", "#B57F48", "#7A4E2B", "#CB9A5F", grain=.9)
    M["sheet"] = flat("sheet", "#E9EFF1", "#AFC6D8", "#F8F5EC", mottle=.05, lo=.30, crease=0)
    M["pillow"] = cloth("pillow", "#F4EFE0", "#BFCBD3", "#FBF8EE")
    M["metal"] = flat("metal", "#6A5140", "#3E2D22", "#A9855C", glow=.15)
    M["glass"] = flat("glass", "#FFE08A", "#FFE08A", lit=False, mottle=.05, glow=0)
    M["flame"] = flat("flame", "#FFF6D2", "#FFF6D2", lit=False, mottle=0, glow=0)
    M["cone"] = flat("cone", "#8B5A35", "#573620", "#AF7B4C")
    M["orange"] = flat("orange", "#F08A24", "#C4611A", "#F8A94C", mottle=.06)
    M["leaf"] = needles("leaf", "#5C9C40", "#3F7A34", "#86BE58")
    M["fir"] = needles("fir", "#3F7D4A", "#2A5A38", "#7DB06A")
    M["rug"] = flat("rug", "#C39A62", "#8E673C", "#D9B67E", mottle=.2, ink=.28, crease=.35)
    for n, a, b, c in (("red", "#D6412E", "#9C2A22", "#E8644A"), ("blue", "#4A78B4", "#2F5284", "#6E9ACB"),
                       ("yellow", "#EDB945", "#BD8528", "#F7D478"), ("green", "#6BA04A", "#457234", "#8FBE66"),
                       ("cream", "#EEDFB4", "#BFA878", "#F7EDCF"), ("dino", "#5FA04A", "#3B7036", "#88C066")):
        M[n] = flat(n, a, b, c, mottle=.06)
    M["dot"] = flat("dot", "#2B2118", "#1C1510", mottle=0)
    M["white"] = flat("white", "#FBF8F0", "#C8D6DE", mottle=0)
    M["sky"] = sky()
    M["outtree"] = flat("outtree", "#7C9F8A", "#7C9F8A", lit=False, mottle=.25, glow=0, ink=.0, crease=.35)
    M["outsnow"] = flat("outsnow", "#F2F5F2", "#F2F5F2", lit=False, mottle=.07, glow=0, ink=.25, crease=0)
    M["flake"] = flat("flake", "#FFFFFF", "#FFFFFF", lit=False, mottle=0, glow=0, ink=0, crease=0, contour=0)
    M["rail"] = wood("rail", "#A3683A", "#6B4022", "#BC824C", grain=.8)
    return M


def cloth(name, base, shadow, light):
    """Bed linen: soft tones and a few loose ink strokes that suggest folds."""
    p = pk.Paint(name)
    k = p.k
    n = k.noise(k.vm("MULTIPLY", p.obj, (2.4, 5.5, 3.0)), 1.0, 1)
    ln = k.m("SUBTRACT", 1.0, k.step(k.m("ABSOLUTE", k.m("SUBTRACT", n, .5)), .003, .013))
    gate = k.step(k.noise(p.obj, 3.1, 1), .55, .62)
    f = k.m("MULTIPLY", k.m("MULTIPLY", ln, gate), .75)
    wash = k.m("MULTIPLY", k.step(k.noise(p.obj, 2.2, 3), .54, .66), .40)
    b = k.mix(wash, lin(base), lin("#EADFBE"))
    b = k.mix(f, b, lin("#5A4A3A"))
    return p.finish(b, lin(shadow), lin(light), mottle=.05, lo=.24, crease=.5)


def needles(name, base, shadow, light):
    p = pk.Paint(name)
    k = p.k
    b = k.mix(k.step(p.tint, .1, .9), lin(shadow), lin(light))
    b = k.mix(.30, b, lin(base))
    b = k.mix(k.step(p.tint, .955, .96), b, lin("#EEF3EE"))
    return p.finish(b, k.mix(.35, b, lin("#1E3D2A")), b, crease=0, mottle=.1, ink=.17, contour=.42)


def sky():
    p = pk.Paint("sky")
    k = p.k
    z = k.sep(p.pos)[2]
    c = k.mix(k.step(z, .2, 3.6), lin("#FBEFCB"), lin("#F6D27E"))
    c = k.mix(k.m("MULTIPLY", k.step(k.noise(p.pos, .9, 3), .5, .7), .55), c, lin("#FFF8E4"))
    return p.finish(c, c, c, lit=False, ink=0, crease=0, glow=0, mottle=.04)


# ------------------------------------------------------------------ the shell
def shell(M):
    A0, A1 = math.radians(-118), math.radians(118)
    span = A1 - A0

    def hole(p):
        if p.y > 0 and math.hypot(p.x - WIN["x"], p.z - WIN["z"]) < WIN["r"] + .06:
            return False
        d = p.x * SIDE.x + p.y * SIDE.y
        if p.x * OUT.x + p.y * OUT.y > 0 and abs(d) < DOOR_HALF + .06:
            if p.z < DOOR_SPRING or math.hypot(d, p.z - DOOR_SPRING) < DOOR_HALF + .06:
                return False
        return True

    b = MeshB()
    b.sheet(lambda u, v: on_wall(A0 + span * u, v * SPRING), 420, 64,
            lambda u, v: (u * span * R, v * SPRING), hole)
    b.build("Wall", M["wall"])
    b = MeshB()
    b.sheet(lambda u, v: on_wall(A0 + span * u, SPRING + v * 2.85), 90, 26,
            lambda u, v: (v * 2.9, u * span * R))
    b.build("Ceiling", M["ceil"]).visible_shadow = False

    b = MeshB()
    c, s = math.cos(math.radians(62)), math.sin(math.radians(62))

    def fl(u, v):
        return Vector((-7 + 14 * u, -9 + 15.5 * v, 0))
    b.sheet(fl, 4, 4, lambda u, v: ((-7 + 14 * u) * c * 1.0 - (-9 + 15.5 * v) * s * .55 + 30,
                                    (-7 + 14 * u) * s + (-9 + 15.5 * v) * c + 30))
    b.build("Floor", M["floor"])

    # trunks that lean along the wall and bend into the ceiling
    b = MeshB()
    rng = random.Random(4)
    for deg, r0, top in ((-82, .20, 3.6), (-52, .17, 5.2), (-24, .15, 5.2), (19, .16, 5.2), (59, .20, 5.2), (88, .20, 3.6)):
        a = math.radians(deg)
        pts, rad = [], []
        for i in range(30):
            z = i / 29 * (top - .05)
            sway = .035 * math.sin(z * 2.3 + deg)
            pts.append(on_wall(a + sway, z, .04))
            rad.append(r0 * (1 + .55 * math.exp(-z * 5) - .22 * z / 5) * (1 + .07 * math.sin(z * 5 + deg)))
        b.tube(pts, rad, 14)
    b.build("Trunks", M["beam"], wobble=.03).visible_shadow = False
    b = MeshB()
    b.tube([on_wall(math.radians(-118 + 4 * i), SPRING + .04 * math.sin(i * 1.3), .02) for i in range(60)], .085, 10)
    for z, x in ((3.35, .3), (3.95, .3)):
        b.tube([on_wall(math.radians(-110 + 4 * i), z, x * .1) for i in range(56)], .06, 8)
    b.build("RingBeams", M["beam"], wobble=.02).visible_shadow = False
    b = MeshB()
    for i in range(59):
        a = math.radians(-116 + 4 * i)
        if abs(a - DOOR_A) < math.radians(12):
            continue
        mid = on_wall(a, .085, .03)
        b.box((.29, .05, .17), Matrix.Translation(mid) @ Matrix.Rotation(-a, 4, "Z"), 0, new=False)
    b.build("Skirting", M["frame"])


def ring_frame(b, center, r, depth, width, normal, x, a0=0.0, a1=2 * math.pi, seg=56):
    """Rectangular profile swept along an arc: window ring and door arch."""
    b.next()
    prof = [(-width / 2, -depth / 2), (width / 2, -depth / 2), (width / 2, depth / 2), (-width / 2, depth / 2)]

    def pt(i, j):
        a = a0 + (a1 - a0) * i / seg
        d = x * math.cos(a) + Vector((0, 0, 1)) * math.sin(a)
        dr, dn = prof[j % 4]
        return center + d * (r + dr + .012 * math.sin(3 * a + 1)) + normal * dn
    acc = 0
    for j in range(4):
        w = width if j % 2 == 0 else depth
        base = len(b.v)
        for i in range(seg + 1):
            b.v += [pt(i, j), pt(i, j + 1)]
        for i in range(seg):
            q = base + 2 * i
            v0, v1 = (a1 - a0) * r * i / seg, (a1 - a0) * r * (i + 1) / seg
            b.face([q, q + 2, q + 3, q + 1], [(acc, v0), (acc, v1), (acc + w, v1), (acc + w, v0)], True)
        acc += w


def window(M):
    b = MeshB()
    c = Vector((WIN["x"], R - .03, WIN["z"]))
    n, x = Vector((0, 1, 0)), Vector((1, 0, 0))
    ring_frame(b, c, WIN["r"] + .10, .20, .17, n, x)
    ring_frame(b, c + n * .06, WIN["r"] + .005, .16, .07, n, x)
    b.box((.075, .07, WIN["r"] * 2), Matrix.Translation(c + n * .06))
    b.box((WIN["r"] * 2, .07, .075), Matrix.Translation(c + n * .055))
    b.build("Window", M["frame"], wobble=.012)
    # snow on the bars
    b = MeshB()
    for zz, x0, x1 in ((0.035, -.76, -.05), (0.035, .05, .76)):
        pts = [c + Vector((x0 + (x1 - x0) * i / 12, .04, zz + .02 + .02 * math.sin(i * 1.4))) for i in range(13)]
        b.tube(pts, [.012 + .045 * math.sin(math.pi * (i + .3) / 12.6) for i in range(13)], 8)
    pts = [c + Vector((math.cos(a) * (WIN["r"] - .05), .06, math.sin(a) * (WIN["r"] - .05)))
           for a in [math.radians(205 + 130 * i / 20) for i in range(21)]]
    b.tube(pts, [.02 + .07 * math.sin(math.pi * (i + .3) / 20.6) for i in range(21)], 8)
    b.build("WindowSnow", M["white"])
    outside(M)


def fir_tree(b, s, p, h, r, seed):
    rng = random.Random(seed)
    tiers = 6
    for t in range(tiers):
        z0 = h * (.10 + .15 * t)
        rr = r * (1 - t / (tiers + .3))
        zt = z0 + h * .26

        def wave(a, i, v, t=t):
            k = 1 + .16 * math.sin(a * 7 + t * 2 + seed) * (1 if i == 0 else .3)
            return Vector((v.x * k, v.y * k, v.z - (.05 * h * abs(math.sin(a * 3.5 + t)) if i == 0 else 0)))
        T = Matrix.Translation(p)
        b.lathe([(rr, z0), (rr * .55, z0 + h * .12), (.01, zt)], 26, T, fn=wave)
        s.lathe([(rr * .74, z0 + h * .10), (rr * .60, z0 + h * .150), (.02, zt - h * .02)], 26, T, fn=wave)
    rng.random()


def outside(M):
    b = MeshB()
    b.sheet(lambda u, v: Vector((-9 + 18 * u, 13, -2 + 11 * v)), 2, 2)
    b.build("Sky", M["sky"]).visible_shadow = False
    t, s = MeshB(), MeshB()
    for x, y, h, r, z in ((-1.15, 6.4, 2.6, .85, .2), (1.25, 5.9, 2.9, 1.0, -.1), (-.15, 9.5, 2.0, .6, .6),
                          (.55, 10.5, 1.8, .5, .7), (-2.1, 8.5, 3.2, 1.0, .1), (1.9, 8.8, 3.4, 1.1, .1)):
        fir_tree(t, s, Vector((x, y, z)), h, r, int(x * 10 + y))
    s.sheet(lambda u, v: Vector((-6 + 7.45 * u, 4.6 + 8 * v, .55 + .12 * math.sin(u * 14 + v * 5) + v * .35)), 40, 12)
    for o in (t.build("OutsideTrees", M["outtree"]), s.build("OutsideSnow", M["outsnow"])):
        o.visible_shadow = False


def doorway(M):
    b = MeshB()
    n = -OUT
    c = DOOR + Vector((0, 0, DOOR_SPRING)) - OUT * .02
    ring_frame(b, c, DOOR_HALF + .09, .26, .19, n, SIDE, 0, math.pi, 30)
    rot = Matrix((SIDE, OUT, Vector((0, 0, 1)))).transposed().to_4x4()
    for sg in (-1, 1):
        b.box((.19, .26, DOOR_SPRING), Matrix.Translation(DOOR - OUT * .02 + SIDE * sg * (DOOR_HALF + .09)
                                                          + Vector((0, 0, DOOR_SPRING / 2))) @ rot)
    b.build("DoorArch", M["frame"], wobble=.015)


def stairs(M):
    b = MeshB()
    b.sheet(lambda u, v: stair_point(PHI0 + 2 * math.pi * u, SHAFT_R) + Vector((0, 0, 6.2 * v)), 150, 50,
            lambda u, v: (2 * math.pi * SHAFT_R * u, 6.2 * v),
            lambda p: math.hypot(p.x, p.y) > R + .01)
    b.build("ShaftWall", M["wall"])
    b = MeshB()
    b.lathe([(.01, 6.2), (SHAFT_R + .1, 6.2)], 24, Matrix.Translation(SHAFT))
    b.build("ShaftTop", M["beam"])

    b = MeshB()
    r0, r1, th = .10, SHAFT_R + .02, .055
    for i in range(STEP_N):
        a0, a1 = FIRST - i * STEP_A + .03, FIRST - (i + 1) * STEP_A - .02
        z = (i + 1) * STEP_H
        up = Vector((0, 0, 1))
        for zz, flip in ((z, 1), (z - th, -1)):
            b.next() if flip == 1 else None
            b.sheet(lambda u, v, zz=zz: stair_point(a0 + (a1 - a0) * v, r0 + (r1 - r0) * u) + up * zz, 6, 4,
                    lambda u, v, i=i: (v * .6 + i * 3.1, u * 1.5), new=False)
        b.sheet(lambda u, v: stair_point(a0, r0 + (r1 - r0) * u) + up * (z - th * (1 - v)), 6, 1,
                lambda u, v, i=i: (v * .06 + i, u * 1.5), new=False)
        b.next()        # riser
        b.sheet(lambda u, v: stair_point(a0 - .05, r0 + (r1 - r0) * u) + up * (z - th - (STEP_H - th) * (1 - v)), 6, 1,
                lambda u, v, i=i: (v * .15 + i * 2.3, u * 1.5))
    b.build("Steps", M["step"])

    b = MeshB()
    b.tube([SHAFT + Vector((0, 0, z * .2)) for z in range(31)], .115, 16)
    for k in range(14):
        b.lathe([(.12, -.03), (.145, -.02), (.145, .02), (.12, .03)], 18, Matrix.Translation(SHAFT + Vector((0, 0, .3 + .42 * k))))
    b.build("Newel", M["beam"], wobble=.01)

    b = MeshB()
    pts = [stair_point(p, RAIL_R) + Vector((0, 0, rail_z(p))) for p in [FIRST + .06 - .1 * i for i in range(100)]]
    b.tube(pts, .042, 10)
    for i in range(0, STEP_N - 2):
        a = FIRST - (i + .5) * STEP_A
        q = stair_point(a, RAIL_R)
        b.tube([q + Vector((0, 0, (i + 1) * STEP_H)), q + Vector((0, 0, rail_z(a)))], .024, 8)
    b.build("Rail", M["rail"])
    lantern(M, SHAFT_LAMP, .8, SHAFT_LAMP.z + .42)


RAIL_R = 1.42


def rail_z(phi):
    """Handrail height above the ground; a smooth ramp above the steps."""
    return max(0.0, (FIRST - phi) / STEP_A + .5) * STEP_H + .60


# ------------------------------------------------------------------ dressing
def garland_piece(b, cones, pts, thick, rng, dens=190):
    ln = [0.0]
    for p, q in zip(pts, pts[1:]):
        ln.append(ln[-1] + (q - p).length)
    n = int(ln[-1] * dens)
    j = 0
    for i in range(n):
        s = i / n * ln[-1]
        while ln[j + 1] < s:
            j += 1
        f = (s - ln[j]) / (ln[j + 1] - ln[j])
        p, d = pts[j].lerp(pts[j + 1], f), (pts[j + 1] - pts[j]).normalized()
        if i % 11 == 0:
            b.next()
        b.curtint = rng.random()
        rnd = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1)))
        rad = (rnd - d * rnd.dot(d)).normalized()
        dr = (rad * rng.uniform(.6, 1) + d * rng.uniform(.35, 1.0) * (1 if rng.random() < .8 else -1)).normalized()
        view = Vector((0, 1, .1))
        side = dr.cross(view)
        side = side.normalized() if side.length > .1 else dr.orthogonal().normalized()
        b.blade(p + rad * thick * rng.uniform(0, .35), dr * thick * rng.uniform(1.0, 1.75), side, thick * .07)
    for _ in range(max(1, int(ln[-1] * 1.0))):
        k = rng.randrange(len(pts))
        pine_cone(cones, pts[k] + Vector((rng.uniform(-.05, .05), -.06, -thick * .9)), rng.uniform(.045, .06), rng)


def pine_cone(b, p, r, rng):
    prof = [(1e-3, -1.4), (.5, -1.2), (.42, -1.0), (.85, -.75), (.72, -.55), (1, -.2), (.82, 0), (.95, .3), (.7, .5), (.72, .8), (1e-3, 1.1)]
    b.lathe([(a * r, z * r) for a, z in prof], 12, Matrix.Translation(p) @ Matrix.Rotation(rng.uniform(-.5, .5), 4, "Y"))


def garlands(M):
    rng = random.Random(12)
    b, c = MeshB(), MeshB()
    marks = [(-100, 2.75, .28), (-66, 2.72, .32), (-36, 2.66, .36), (-6, 2.72, .16), (16, 2.95, .24), (44, 2.70, .26), (72, 2.75, .3), (100, 2.75, 0)]
    pts = []
    for (a, z, sag), (a2, z2, _) in zip(marks, marks[1:]):
        for i in range(12):
            t = i / 12
            zz = z + (z2 - z) * t - sag * 4 * t * (1 - t)
            pts.append(on_wall(math.radians(a + (a2 - a) * t), min(zz, SPRING), .30 + max(0, zz - SPRING) * .7) + Vector((0, 0, max(0, zz - SPRING))))
    garland_piece(b, c, pts, .165, rng, 620)
    pts = [stair_point(PHI0 - 1.0 - i * .25, 1.42) + Vector((0, 0, 2.55 + .16 * i * .25 * 2 - .09 * math.sin(i * math.pi / 3) ** 2)) for i in range(18)]
    garland_piece(b, c, pts, .11, rng, 420)
    b.build("Garland", M["fir"]).visible_shadow = False
    c.build("PineCones", M["cone"])


def lantern(M, p, s, top):
    T = Matrix.Translation(p) @ Matrix.Scale(s, 4)
    b = MeshB()
    b.lathe([(.001, -.20), (.135, -.20), (.15, -.17), (.12, -.13), (.085, -.10), (.085, -.075)], 24, T)
    b.lathe([(.19, .125), (.175, .15), (.09, .20), (.075, .25), (.03, .28), (.001, .28)], 24, T)
    for a in range(4):
        q = math.radians(45 + 90 * a)
        d = Vector((math.cos(q), math.sin(q), 0))
        b.tube([T @ (d * .115 + Vector((0, 0, -.13))), T @ (d * .155 + Vector((0, 0, -.03))), T @ (d * .155 + Vector((0, 0, .06))), T @ (d * .13 + Vector((0, 0, .15)))], .010 * s, 6)
    b.tube([T @ Vector((math.cos(q) * .07, 0, .33 + math.sin(q) * .07)) for q in [i * math.pi / 8 for i in range(17)]], .010 * s, 6, caps=False)
    z, i = p.z + .42 * s, 0
    while z < top:
        w = Vector((1, 0, 0)) if i % 2 else Vector((0, 1, 0))
        b.tube([Vector((p.x, p.y, z)) + w * math.cos(q) * .018 + Vector((0, 0, math.sin(q) * .034)) for q in [k * math.pi / 5 for k in range(11)]], .007, 5, caps=False)
        z, i = z + .055, i + 1
    b.build("Lantern", M["metal"])
    b = MeshB()
    b.lathe([(.06, -.09), (.10, -.04), (.112, .02), (.095, .08), (.065, .13)], 24, T)
    b.build("LanternGlass", M["glass"]).visible_shadow = False
    b = MeshB()
    b.lathe([(.001, -.07), (.026, -.04), (.024, -.01), (.001, .06)], 12, Matrix.Translation(Vector((0, -.12 * s, 0))) @ T)
    b.build("LanternFlame", M["flame"]).visible_shadow = False


def superball(b, c, r, e=.35, seg=48, rings=24, mat=None, fn=None):
    """Soft box: a ball whose sides are pushed flat."""
    def sq(a, i, p):
        q = Vector([math.copysign(abs(x) ** e, x) if abs(x) > 1e-4 else 0.0 for x in p])
        return fn(q) if fn else q
    b.ball(c, r, seg, rings, mat, fn=sq)


def bed(M):
    root = bpy.data.objects.new("Bed", None)
    bpy.context.scene.collection.objects.link(root)
    root.matrix_world = BED
    hx, hy = BED_L / 2 + .06, BED_W / 2 + .05
    b = MeshB()
    for x, h in ((-hx, 1.34), (hx, .93)):
        for y in (-hy, hy):
            b.box((.125, .125, h), Matrix.Translation((x, y, h / 2)))
            b.lathe([(.05, h - .005), (.075, h + .015), (.05, h + .035)], 16, Matrix.Translation((x, y, 0)))
            b.ball((x, y, h + .105), .088, 20, 12)

        def top(t, h=h):
            return h - .20 + .20 * math.sin(math.pi * t)
        for sg in (-1, 1):
            b.sheet(lambda u, v, sg=sg, x=x: Vector((x + sg * .028, -hy + 2 * hy * u, .22 + v * (top(u) - .24))), 24, 6,
                    lambda u, v, x=x: (2 * hy * u + x, v * 1.0), new=sg < 0)
        arch = [Vector((x, -hy + .03 + (2 * hy - .06) * i / 20, top(i / 20))) for i in range(21)]
        b.tube(arch, .062, 8, upv=(1, 0, 0))
        b.box((.10, 2 * hy, .13), Matrix.Translation((x, 0, .27)), 6)
    for y in (-hy, hy):
        b.box((2 * hx, .075, .21), Matrix.Translation((0, y, .36)), 8)
    b.build("BedFrame", M["bed"], wobble=.012, parent=root)
    b = MeshB()
    superball(b, (0, 0, MATTRESS - .13), (BED_L / 2, BED_W / 2 + .015, .13), .3)
    b.build("Mattress", M["sheet"], parent=root)

    b = MeshB()

    def puff(q):
        x, y = q.x, q.y
        pin = 1 - .10 * (1 - y * y) if abs(x) > .5 else 1
        piy = 1 - .10 * (1 - x * x) if abs(y) > .5 else 1
        h = max(0, (1 - abs(x) ** 3.0) * (1 - abs(y) ** 3.0)) ** .55
        return Vector((x * pin, y * piy, (q.z * h) * (1 + .12 * math.sin(4 * x + 3 * y))))
    T = Matrix.Translation(PILLOW_AT) @ Matrix.Rotation(math.radians(24), 4, "Y") @ Matrix.Rotation(.05, 4, "Z")
    superball(b, (0, 0, 0), (.40, .62, .17), .42, 64, 28, None, puff)
    b.v = [T @ v for v in b.v]
    b.build("Pillow", M["pillow"], parent=root)

    b = MeshB()        # the carrot under the pillow: children can see it, Pysio cannot
    T = Matrix.Translation((-.90, -.66, MATTRESS + .06)) @ Matrix.Rotation(math.radians(-22), 4, "Z") @ Matrix.Rotation(math.radians(90), 4, "X")
    b.lathe([(.001, 0), (.035, .004), (.058, .03), (.061, .07), (.056, .10), (.057, .11), (.048, .17), (.046, .18), (.03, .27), (.001, .38)], 18, T @ Matrix.Rotation(math.pi, 4, "X"))
    b.build("Carrot", M["orange"], parent=root)
    b = MeshB()
    rng = random.Random(3)
    tip = T @ Vector((0, 0, 0))
    out = (T.to_3x3() @ Vector((0, 0, 1))).normalized()
    for i in range(26):
        if i % 4 == 0:
            b.next()
        b.curtint = rng.uniform(0, .9)
        d = (out + Vector((rng.uniform(-.6, .6), rng.uniform(-.2, .2), rng.uniform(-.25, .5)))).normalized()
        b.blade(tip, d * rng.uniform(.11, .19), d.cross(Vector((0, .5, 1))).normalized(), .014)
    b.build("CarrotLeaves", M["leaf"], parent=root)
    return root


PILLOW_AT = Vector((-.97, .02, MATTRESS + .17))


def rug(M):
    b = MeshB()
    T = Matrix.Translation((.78, 1.55, 0)) @ Matrix.Diagonal((1.15, .8, 1, 1))
    for i in range(9):
        r = .046 + i * .092
        b.lathe([(max(.0, r - .054), .0), (max(.0, r - .036), .022), (r, .03), (r + .036, .022), (r + .054, .0)], 56, T,
                fn=lambda a, j, p, r=r: p * (1 + .012 * math.sin(a * 26 * r + r * 40)))
    b.build("Rug", M["rug"])


def toys(M):
    def block(col, x, y, z, s, rot=0.0, size=None):
        b = MeshB()
        b.box(size or (s, s * .98, s * .99), Matrix.Translation((x, y, z)) @ Matrix.Rotation(rot, 4, "Z"), 0)
        b.build("Block", M[col])
    q = .17
    block("green", -3.12, -.65, q / 2, q, .1)
    block("red", -2.80, -.72, q / 2, q, -.2)
    block("blue", -2.96, -.67, q * 1.5, q, .05, (q * 2.1, q, q))
    block("yellow", -2.96, -.67, q * 2.5, q, .12)
    b = MeshB()
    b.lathe([(.14, 0), (.001, .15)], 4, Matrix.Translation((-2.96, -.67, q * 3)) @ Matrix.Rotation(.9, 4, "Z"))
    b.build("Roof", M["red"])
    block("yellow", -2.02, -1.40, q / 2, q, .5)
    block("red", -1.80, -1.35, q / 2, q, .2)
    block("yellow", -1.90, -1.38, q * 1.5, q * .9, .3)
    block("red", -2.35, -1.85, q / 2, q, .4)
    # dinosaur
    D = Matrix.Translation((-2.55, -1.25, 0)) @ Matrix.Rotation(.25, 4, "Z") @ Matrix.Scale(.92, 4)
    b = MeshB()
    b.tube([D @ Vector(p) for p in ((-.48, 0, .05), (-.36, 0, .07), (-.22, 0, .13), (-.08, 0, .20), (.03, 0, .30), (.10, 0, .42), (.14, 0, .50))],
           [.008, .035, .075, .12, .115, .075, .06], 16)
    b.ball(D @ Vector((.18, 0, .55)), (.115, .08, .075), 18, 10)
    for y in (-.075, .075):
        b.ball(D @ Vector((-.02, y, .12)), (.075, .05, .10), 14, 8)
        b.ball(D @ Vector((.03, y, .025)), (.08, .045, .032), 12, 8)
        b.tube([D @ Vector((.10, y, .34)), D @ Vector((.17, y * 1.2, .31)), D @ Vector((.20, y * 1.2, .34))], [.024, .02, .016], 8)
    for i in range(8):
        t = i / 7
        p = D @ Vector((-.36 + .42 * t, 0, .10 + .36 * t ** 1.4 + .03))
        b.lathe([(.03, 0), (.001, .065)], 6, Matrix.Translation(p) @ Matrix.Rotation(-.7, 4, "Y"))
    b.build("Dino", M["dino"])
    b = MeshB()
    for y in (-.062, .062):
        b.ball(D @ Vector((.20, y, .585)), .026, 12, 8)
    b.build("DinoEyes", M["white"])
    b = MeshB()
    for y in (-.082, .082):
        b.ball(D @ Vector((.212, y, .585)), .012, 10, 6)
    b.build("DinoPupils", M["dot"])
    # board game: a winding path of coloured fields, no letters
    G = Matrix.Translation((-1.45, -1.85, .012)) @ Matrix.Rotation(-.32, 4, "Z")
    b = MeshB()
    b.box((1.0, .72, .02), G, 0)
    b.build("Board", M["cream"])
    cols = ["red", "yellow", "blue", "green"]
    parts = {c: MeshB() for c in cols}
    path = []
    for i in range(34):
        t = i / 33
        path.append(Vector((-.40 + .8 * t, .22 * math.sin(t * math.pi * 3.0), .013)))
    for i in range(33):
        d = (path[i + 1] - path[i]).normalized()
        s = Vector((-d.y, d.x, 0)) * .045
        m = parts[cols[i % 4]]
        k = len(m.v)
        m.next()
        m.v += [G @ (path[i] - s), G @ (path[i + 1] - s), G @ (path[i + 1] + s), G @ (path[i] + s)]
        m.face([k, k + 1, k + 2, k + 3], [(0, 0), (1, 0), (1, 1), (0, 1)])
    for c in cols:
        parts[c].build("Fields_" + c, M[c])
    for c, x, y in (("blue", -.28, .16), ("red", .16, -.08), ("yellow", .30, .20), ("green", .62, -.12), ("yellow", .70, .10)):
        b = MeshB()
        p = G @ Vector((x, y, 0))
        b.lathe([(.045, 0), (.045, .015), (.018, .06), (.014, .09)], 14, Matrix.Translation(p))
        b.ball(p + Vector((0, 0, .105)), .028, 12, 8)
        b.build("Pawn", M[c])


def snowfall(M, frames):
    """A few slow flakes outside the window; each one falls on an endless loop."""
    rng = random.Random(8)
    for i in range(46):
        b = MeshB()
        b.ball((0, 0, 0), rng.uniform(.012, .026), 8, 6)
        o = b.build("Flake", M["flake"])
        o.visible_shadow = False
        x, y, z = rng.uniform(-1.6, 1.6), rng.uniform(4.4, 6.2), rng.uniform(0, 3.4)
        sp, ph = rng.uniform(.26, .42), rng.uniform(0, 6.28)
        for f in range(1, frames + 1, 6):
            h = (z - sp * f / 24) % 3.4
            o.location = (x + .09 * math.sin(f / 30 + ph), y, h)
            o.keyframe_insert("location", frame=f)
        for fc in o.animation_data.action.fcurves:
            pts = fc.keyframe_points
            for k in pts:
                k.interpolation = "LINEAR"
            if fc.array_index == 2:
                for a, c in zip(pts, list(pts)[1:]):
                    if c.co[1] > a.co[1]:
                        a.interpolation = "CONSTANT"


def lights():
    def add(kind, name, at, energy, **kw):
        d = bpy.data.lights.new(name, kind)
        d.energy = energy
        for k, v in kw.items():
            setattr(d, k, v)
        o = bpy.data.objects.new(name, d)
        o.location = at
        bpy.context.scene.collection.objects.link(o)
        return o
    sun = add("SUN", "Key", (0, 0, 8), 3.3, angle=math.radians(4))
    sun.rotation_euler = (-Vector((-.48, -.62, .66))).to_track_quat("-Z", "Y").to_euler()
    add("POINT", "Stairwell", SHAFT + Vector((0, 0, 2.4)) - OUT * .75, 42, shadow_soft_size=.25)
    add("POINT", "StairwellFront", SHAFT - OUT * 1.15 + SIDE * .25 + Vector((0, 0, 1.0)), 13, shadow_soft_size=.3)
    add("POINT", "StairwellTop", SHAFT + Vector((0, 0, 4.6)) + SIDE * .5, 40, shadow_soft_size=.25)


def build(frames=732):
    random.seed(7)
    noise.seed_set(7)
    M = materials()
    shell(M)
    window(M)
    doorway(M)
    stairs(M)
    garlands(M)
    lantern(M, LAMP, 1.25, 4.1)
    bed(M)
    rug(M)
    toys(M)
    snowfall(M, frames)
    lights()
    return M
