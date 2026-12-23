"""Pysio as a 3D puppet, modelled from the character sheet (content/bible/pysio.md).

Own axes: he faces -y, up is +z, +x is his left hand side. The origin sits between his feet.
A pose is a plain dict (see REST). `Rig.solve` turns it into matrices, `Rig.bake` writes keyframes.
"""
import math
import random

import bpy
import numpy as np
from mathutils import Euler, Matrix, Quaternion, Vector

import paintkit as pk
from paintkit import MeshB, flat, lin

LOW_C, LOW_R = Vector((0, 0, .36)), (.385, .365, .345)
CHEST_P, MID_C, MID_R = Vector((0, 0, .55)), Vector((0, 0, .19)), (.295, .28, .262)
NECK_P, HEAD_C, HEAD_R = Vector((0, 0, .35)), Vector((0, 0, .25)), (.345, .325, .325)
SHOULDER = Vector((.225, -.02, .27))        # in chest space
FOOT_Z = .078

REST = dict(
    pos=Vector((0, 0, 0)), rot=Quaternion(), squash=0.0,
    chest=(0.0, 0.0, 0.0), head=(0.0, 0.0, 0.0),          # pitch (+ = forward), roll, yaw (+ = his left)
    hands=[None, None], palm=[None, None],                # world points / world thumb directions, his right then left
    feet=[None, None], footrot=[None, None],
    eyes=1.0, gaze=(0.0, 0.0), brow=0.0, worry=0.0, smile=1.0, mouth=0.0, wide=1.0, happy=0.0,
)


def face(u, v, lift=0.0):
    """Point on the head for sideways angle u (+ = his left) and height angle v."""
    n = Vector((math.sin(u) * math.cos(v), -math.cos(u) * math.cos(v), math.sin(v)))
    return HEAD_C + Vector((n.x * HEAD_R[0], n.y * HEAD_R[1], n.z * HEAD_R[2])) + n * lift


def face_rot(u, v):
    return (Euler((0, 0, u)).to_matrix() @ Euler((-v, 0, 0)).to_matrix()).to_quaternion()


def materials():
    M = {}
    p = pk.Paint("snow_head")
    k = p.k
    b = lin("#FAF7EF")
    for sg in (-1, 1):
        c = face(.66 * sg, -.13)
        d = k.vm("DISTANCE", p.obj, tuple(c))
        b = k.mix(k.m("MULTIPLY", k.m("SUBTRACT", 1.0, k.step(d, .045, .105)), .92), b, lin("#F0897F"))
        g = face(.60 * sg, -.02)
        b = k.mix(k.m("SUBTRACT", 1.0, k.step(k.vm("DISTANCE", p.obj, tuple(g)), .010, .017)), b, lin("#FFFFFF"))
    M["head"] = p.finish(b, k.mix(.62, b, lin("#9DBAD4")), b, mottle=.035, lo=.30, soft=.13, crease=0, glow=.35, hero=True)
    M["snow"] = flat("snow", "#FAF7EF", "#AAC4DA", "#FFFDF6", mottle=.035, lo=.33, soft=.13, crease=0, glow=.35, hero=True)
    M["dot"] = flat("coal", "#2B2118", "#1D1510", "#54483E", mottle=0, crease=0, hi=.85, glow=0, hero=True)
    M["ink"] = flat("inkline", "#2B2118", "#2B2118", lit=False, mottle=0, crease=0, glow=0, hero=True)
    M["eye"] = flat("eyewhite", "#FFFFFF", "#FFFFFF", lit=False, mottle=0, crease=0, glow=0, hero=True)
    M["mouth"] = flat("mouth", "#5A2320", "#5A2320", lit=False, mottle=0, crease=0, glow=0, hero=True)
    M["tongue"] = flat("tongue", "#E2736A", "#E2736A", lit=False, mottle=0, crease=0, glow=0, ink=.4, hero=True)
    M["mitten"] = flat("mitten", "#D6412E", "#9E2A24", "#EB6A50", mottle=.10, crease=0, glow=.4, hero=True)
    M["hat"] = knit("hat", 34, .010, .8)
    M["brim"] = knit("brim", 40, 0.0, 1.0)
    M["cuff"] = knit("cuff", 13, 0.0, 1.0, "#CF3D2C", "#93261F", "#E8644A", "#5E1A16")
    p = pk.Paint("pom")
    k = p.k
    b = k.mix(p.tint, lin("#2C5E3A"), lin("#69A065"))
    M["pom"] = p.finish(b, k.mix(.45, b, lin("#1E3D2A")), b, crease=0, ink=.2, mottle=.05, glow=.4, contour=.55, hero=True)
    M["scarf"] = plaid()
    return M


def knit(name, ribs, wave, amount, base="#3B7A47", shadow="#24502F", light="#5C9C5C", line="#173322"):
    p = pk.Paint(name)
    k = p.k
    u, v, _ = k.sep(p.uv)
    if wave:
        u = k.m("ADD", u, k.m("MULTIPLY", k.m("SINE", k.m("MULTIPLY", v, 46.0)), wave * .45))
    d = k.m("ABSOLUTE", k.m("SUBTRACT", k.m("FRACT", k.m("MULTIPLY", u, float(ribs))), .5))
    ln = k.m("MULTIPLY", k.m("SUBTRACT", 1.0, k.step(d, .03, .12)), .62 * amount)
    b = k.mix(ln, lin(base), lin(line))
    return p.finish(b, k.mix(ln, lin(shadow), lin(line)), k.mix(ln, lin(light), lin(line)), crease=0, mottle=.16, glow=.4, hero=True)


def plaid():
    p = pk.Paint("scarf")
    k = p.k
    u, v, _ = k.sep(p.uv)

    def band(x, n, w):
        d = k.m("ABSOLUTE", k.m("SUBTRACT", k.m("FRACT", k.m("MULTIPLY", x, n)), .5))
        return k.m("SUBTRACT", 1.0, k.step(d, w, w + .03))
    b = k.mix(k.m("MULTIPLY", band(v, 7.0, .16), .6), lin("#D13E2C"), lin("#E2663F"))
    b = k.mix(k.m("MULTIPLY", band(u, 3.0, .10), .5), b, lin("#E9794A"))
    b = k.mix(k.m("MULTIPLY", band(v, 14.0, .025), .55), b, lin("#6E1C18"))
    b = k.mix(k.m("MULTIPLY", band(u, 6.0, .025), .45), b, lin("#6E1C18"))
    return p.finish(b, k.mix(.55, b, lin("#6E1C18")), k.mix(.25, b, lin("#F08A5C")), crease=0, mottle=.1, glow=.4, hero=True)


class Rig:
    def __init__(self):
        self.M = M = materials()
        self.ob, self.tracks = {}, {}
        rng = random.Random(5)

        def add(name, build, mat, wob=0.0):
            b = MeshB()
            build(b)
            self.ob[name] = b.build("Pysio_" + name, M[mat], wobble=wob)
            return self.ob[name]

        add("low", lambda b: b.ball(LOW_C, LOW_R, 48, 28), "snow", .012)
        add("mid", lambda b: b.ball(MID_C, MID_R, 48, 28), "snow", .010)
        add("head", lambda b: b.ball(HEAD_C, HEAD_R, 56, 32), "head", 0)
        for i, (x, y, z) in enumerate(((.03, -.281, .222), (.03, -.272, .125))):
            add(f"btn{i}", lambda b, p=(x, y, z): b.ball(p, (.030, .016, .030), 9, 6), "dot")
        for i, z in enumerate((.485, .375)):
            y = -LOW_R[1] * math.sqrt(1 - ((z - .36) / LOW_R[2]) ** 2) - .003
            add(f"btn{i + 2}", lambda b, p=(.03, y, z): b.ball(p, (.031, .016, .031), 9, 6), "dot")

        # hat, tilted back a little, sitting low on the head
        T = Matrix.Translation(HEAD_C) @ Matrix.Rotation(math.radians(-15), 4, "X")

        def dome(b):
            prof = [(.312 * math.cos(q) ** .85 + 1e-4, .165 + .235 * math.sin(q)) for q in [i / 14 * math.pi / 2 for i in range(15)]]
            b.lathe(prof, 56, T)
        add("hat", dome, "hat", .008)

        def brim(b):
            pr = []
            for i in range(16):
                q = 2 * math.pi * i / 16
                pr.append((.309 + .030 * math.cos(q), .165 + .056 * math.copysign(abs(math.sin(q)) ** .6, math.sin(q))))
            b.lathe(pr, 56, T, close=True)
        add("brim", brim, "brim", .006)

        def pom(b):
            c = T @ Vector((0, 0, .455))
            b.next(.35)
            b.ball(c, .080, 16, 10, new=False)
            for i in range(1500):
                if i % 9 == 0:
                    b.next()
                b.curtint = rng.random()
                n = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()
                s = n.cross(Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1)))).normalized()
                b.blade(c + n * .055, (n + s.cross(n) * rng.uniform(-.3, .3)) * rng.uniform(.045, .072), s, .010)
        add("pom", pom, "pom")

        # face: every part has its own origin, so it can be scaled and moved
        for sd, sg in (("R", -1), ("L", 1)):
            add("eye" + sd, lambda b: b.ball((0, 0, 0), (.050, .016, .066), 28, 14), "eye")
            add("pup" + sd, lambda b: b.ball((0, 0, 0), (.0265, .012, .036), 22, 12), "ink")
            add("glint" + sd, lambda b: b.ball((0, 0, 0), (.0085, .006, .0105), 12, 8), "eye")
            add("lid" + sd, lambda b: b.tube([(.050 * math.cos(q), .010 * math.cos(q) ** 2, .030 * math.sin(q) + .012)
                                              for q in [math.pi + i / 12 * math.pi for i in range(13)]],
                                             [.0035 + .005 * math.sin(math.pi * i / 12) for i in range(13)], 6), "ink")
            add("brow" + sd, lambda b: b.tube([(x, .10 * x * x * 12, .020 * (1 - (x / .05) ** 2)) for x in [-.05 + .01 * i for i in range(11)]],
                                              [.003 + .006 * math.sin(math.pi * (i + 1) / 12) for i in range(11)], 6), "ink")
            add("dimple" + sd, lambda b, sg=sg: b.tube([(sg * (-.012 + .003 * i), 0, .010 * math.sin(i * .5)) for i in range(9)], .0042, 6), "ink")
        for i in range(6):
            add(f"dot{i}", lambda b: b.ball((0, 0, 0), (.0195, .012, .0195), 12, 8), "dot")
        add("mouth", lambda b: b.ball((0, 0, 0), (.090, .026, .075), 32, 16), "mouth")
        add("tongue", lambda b: b.ball((0, 0, 0), (.052, .024, .030), 24, 12), "tongue")

        # scarf
        def ring(b):
            pr = [(.232 + .068 * math.cos(q), .345 + .058 * math.sin(q)) for q in [2 * math.pi * i / 14 for i in range(14)]]
            tilt = Matrix.Rotation(math.radians(6), 4, "X")
            b.lathe(pr, 60, tilt, close=True,
                    fn=lambda a, i, p: p * 1.0 + Vector((0, 0, .012 * math.sin(3 * a + i * .4))))
            n = len(b.uv)
            b.uv = [(v * .42, u * 1.9) for u, v in b.uv[:n]]
        add("scarf", ring, "scarf", .008)

        def tail(b):
            pts = [Vector(p) for p in ((0, .02, .02), (-.006, -.050, -.045), (-.010, -.062, -.13), (-.014, -.068, -.22), (-.018, -.092, -.31), (-.022, -.118, -.40))]

            def at(t):
                x = t * (len(pts) - 1)
                i = min(int(x), len(pts) - 2)
                return pts[i].lerp(pts[i + 1], x - i)

            def f(u, v):
                a = 2 * math.pi * u
                return at(v) + Vector((.074 * math.copysign(abs(math.cos(a)) ** .6, math.cos(a)), .020 * math.sin(a), 0))
            b.sheet(f, 28, 24, lambda u, v: (abs(u * 2 - 1) * .33, v * .5))
            e = at(1.0)
            for i in range(8):
                b.next()
                x = -.064 + .128 * i / 7
                b.tube([e + Vector((x, 0, .01)), e + Vector((x * 1.05, -.004, -.03)), e + Vector((x * 1.12, 0, -.062))], [.010, .009, .005], 6)
        add("tail", tail, "scarf")

        def knot(b):
            b.ball((0, 0, 0), (.082, .055, .070), 20, 12)
            b.uv = [(v * .3, u * .5) for u, v in b.uv]
        add("knot", knot, "scarf", .006)

        for sd, sg in (("R", -1), ("L", 1)):
            add("foot" + sd, lambda b: b.ball((0, -.03, 0), (.135, .185, .085), 28, 16,
                                              fn=lambda a, i, p: Vector((p.x, p.y, max(p.z, -.80)))), "snow")

            def hand(b, sg=sg):
                b.ball((0, 0, .125), (.088, .062, .112), 26, 16)
                b.next()
                R = Matrix.Rotation(math.radians(40 * -sg), 4, "Y")
                b.ball((-sg * .084, 0, .095), (.034, .037, .066), 16, 10, R, new=False)
            add("hand" + sd, hand, "mitten")

            def cuff(b):
                pr = [(.072 + .017 * math.cos(q), .012 + .040 * math.sin(q)) for q in [2 * math.pi * i / 12 for i in range(12)]]
                b.lathe(pr, 28, close=True)
            add("cuff" + sd, cuff, "cuff")
            self._arm(sd)
        for i, o in enumerate(x for x in self.ob.values() if x.type != "EMPTY"):
            o.color = (1.5 + .75 * (i % 4), 1.5 + .75 * (i // 4 % 5), 0, 1)

    def _arm(self, sd):
        cu = bpy.data.curves.new("Pysio_arm" + sd, "CURVE")
        cu.dimensions = "3D"
        cu.bevel_depth, cu.bevel_resolution, cu.resolution_u = .086, 5, 10
        cu.use_fill_caps = True
        sp = cu.splines.new("NURBS")
        sp.points.add(3)
        for i, p in enumerate(sp.points):
            p.co = (0, 0, 0, 1)
            p.radius = (1.05, 1.0, .92, .80)[i]
        sp.order_u, sp.use_endpoint_u, sp.use_smooth = 4, True, True
        cu.materials.append(self.M["snow"])
        ob = bpy.data.objects.new("Pysio_arm" + sd, cu)
        bpy.context.scene.collection.objects.link(ob)
        self.ob["arm" + sd] = ob
        for i in range(4):
            e = bpy.data.objects.new(f"Pysio_arm{sd}{i}", None)
            e.empty_display_size = .04
            bpy.context.scene.collection.objects.link(e)
            self.ob[f"armpt{sd}{i}"] = e
            h = ob.modifiers.new(f"h{i}", "HOOK")
            h.object = e
            h.vertex_indices_set([i])
            h.matrix_inverse = Matrix()
            h.falloff_type = "NONE"

    # -------------------------------------------------------------- pose -> matrices
    @staticmethod
    def frames(p):
        """World matrices of the body segments for a pose."""
        s = p["squash"]
        root = Matrix.LocRotScale(p["pos"], p["rot"], Vector((1 + .5 * s, 1 + .5 * s, 1 - s)))

        def seg(at, a):
            return Matrix.Translation(at) @ Euler((a[0], a[1], a[2]), "XYZ").to_matrix().to_4x4()
        chest = root @ seg(CHEST_P, p["chest"])
        head = chest @ seg(NECK_P, p["head"])
        return root, chest, head

    def solve(self, p):
        root, chest, head = self.frames(p)
        out = dict(low=root, btn2=root, btn3=root, mid=chest, btn0=chest, btn1=chest, scarf=chest,
                   head=head, hat=head, brim=head)
        lag = p.get("lag", (0, 0))
        pc = HEAD_C + Vector((0, .10, .40))
        out["pom"] = head @ Matrix.Translation(pc) @ Euler((lag[0] * .8, lag[1] * .8, 0)).to_matrix().to_4x4() @ Matrix.Translation(-pc)
        kp = Vector((-.105, -.262, .315))
        out["knot"] = chest @ Matrix.Translation(kp)
        out["tail"] = chest @ Matrix.Translation(kp) @ Euler((min(lag[0], .05), lag[1], 0)).to_matrix().to_4x4()

        def on(u, v, lift=0.0, sc=(1, 1, 1), roll=0.0):
            q = face_rot(u, v) @ Quaternion((0, 1, 0), roll)
            return head @ Matrix.LocRotScale(face(u, v, lift), q, Vector([max(x, 1e-4) for x in sc]))
        op = max(0.0, min(1.25, p["eyes"]))
        shut = op < .16
        gx, gy = p["gaze"]
        for sd, sg in (("R", -1), ("L", 1)):
            u, v = .315 * sg, .115
            out["eye" + sd] = on(u, v, 0, (0, 0, 0) if shut else (1, 1, op))
            out["pup" + sd] = on(u + gx * .066, v + gy * .085 * op - .012, .0125, (0, 0, 0) if shut else (1, 1, min(1, op * 1.25)))
            out["glint" + sd] = on(u + gx * .066 + .022, v + gy * .085 * op + .035 * min(1, op), .0235, (0, 0, 0) if op < .45 else (1, 1, 1))
            hp = p["happy"]
            out["lid" + sd] = on(u, v - .03 + (.05 if hp > .5 else 0), .004, (1, 1, 1) if shut else (0, 0, 0), math.pi if hp > .5 else 0)
            out["brow" + sd] = on(u * 1.02, .405 + .10 * p["brow"] + .03 * p["worry"], .003, (1, 1, 1), sg * (.12 + .5 * p["worry"]))
        m, wd = p["mouth"], p["wide"]
        v0 = -.52 - .02 * m
        curve = .24 * p["smile"]
        for i in range(6):
            t = (i - 2.5) / 2.5
            u = t * (.40 + .16 * min(m, 1) * wd)
            hide = m > .10 and i in (2, 3) or m > .32 and i in (1, 4)
            out[f"dot{i}"] = on(u, v0 + curve * t * t + .05 * (1 - p["smile"]), .002, (0, 0, 0) if hide else (1, 1, 1))
        for sd, sg in (("R", -1), ("L", 1)):
            u = sg * (.50 + .16 * min(m, 1) * wd)
            out["dimple" + sd] = on(u, v0 + curve * 1.50 + .05 * (1 - p["smile"]), .002)
        ok = m > .06
        out["mouth"] = on(0, v0 + .035 * m, -.003, (.35 + .65 * wd * min(1, m * 1.4), 1, m) if ok else (0, 0, 0))
        out["tongue"] = on(0, v0 - .13 * m, .008, (.35 + .5 * wd * min(1, m * 1.4), 1, m * .85) if m > .4 else (0, 0, 0))

        inv = root.to_quaternion()
        for i, (sd, sg) in enumerate((("R", -1), ("L", 1))):
            sh = chest @ Vector((SHOULDER.x * sg, SHOULDER.y, SHOULDER.z))
            w = p["hands"][i]
            d = w - sh
            outw = inv @ Vector((sg, 0, 0))
            down = inv @ Vector((0, 0, -1))
            slack = max(0.0, .52 - d.length)
            bow = outw * (.03 + .32 * slack) + down * (.02 + .32 * slack)
            pts = [sh, sh.lerp(w, .36) + bow, sh.lerp(w, .74) + bow * .9, w]
            for j in range(4):
                out[f"armpt{sd}{j}"] = Matrix.Translation(pts[j])
            z = (pts[3] - pts[2]).normalized()
            hint = p["palm"][i] or (inv @ Vector((-sg * .5, -1, .25)))
            x = (hint - z * hint.dot(z)).normalized() * -sg      # the thumb sits on local -sg*x
            y = z.cross(x)
            H = Matrix((x, y, z)).transposed().to_4x4()
            H.translation = w
            out["hand" + sd] = H
            out["cuff" + sd] = H
            fr = p["footrot"][i] or p["rot"]
            out["foot" + sd] = Matrix.LocRotScale(p["feet"][i], fr, None)
        return out

    def bake(self, poses, start=1):
        """Write one keyframe per frame for every part."""
        n = len(poses)
        names = [k for k in self.ob if not k.startswith("arm") or k.startswith("armpt")]
        data = {k: np.zeros((n, 10)) for k in names}
        for f, p in enumerate(poses):
            res = self.solve(p)
            for k in names:
                lo, q, sc = res[k].decompose()
                if f and data[k][f - 1, 3:7].dot(q) < 0:
                    q.negate()
                data[k][f] = (*lo, *q, *sc)
        for k in names:
            keys(self.ob[k], data[k], start)
        return data


def keys(ob, arr, start=1):
    ob.rotation_mode = "QUATERNION"
    ob.animation_data_create()
    act = bpy.data.actions.new(ob.name)
    ob.animation_data.action = act
    n = len(arr)
    fr = np.arange(start, start + n, dtype=np.float32)
    ch = [("location", i, i) for i in range(3)] + [("rotation_quaternion", i, 3 + i) for i in range(4)] + [("scale", i, 7 + i) for i in range(3)]
    for path, idx, c in ch:
        if c >= arr.shape[1]:
            continue
        col = arr[:, c]
        fc = act.fcurves.new(path, index=idx)
        if np.ptp(col) < 1e-6:
            fc.keyframe_points.add(1)
            fc.keyframe_points[0].co = (start, col[0])
            continue
        fc.keyframe_points.add(n)
        co = np.empty(2 * n, dtype=np.float32)
        co[0::2], co[1::2] = fr, col
        fc.keyframe_points.foreach_set("co", co)
        fc.keyframe_points.foreach_set("interpolation", [1] * n)     # linear
        fc.update()
    if ob.animation_data.action_slot is None and act.slots:
        ob.animation_data.action_slot = act.slots[0]
