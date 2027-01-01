"""The cat of Clanker Studio, rebuilt for Blender: same skull, same coat, same green eyes as tools/domino/cat.js, with strands of real fur.

Space: x to the right of the picture, y away from the camera, z up, metres. At yaw 0 the cat looks at the camera (-y).
One unit of a pose is her height without ears while she sits; `size` says how many metres that is.
Every pose is a plain dict, every picture is a function of time, so films can be split between programs.
"""
import math

import bpy
import numpy as np
from mathutils import Matrix, Vector

import stage
from cast import Paint, linear

V = Vector
RGB = lambda c: np.array(linear(c)[:3])          # noqa: E731
ORANGE, STRIPE, WHITE, PINK, GREY = map(RGB, ("#e8862e", "#a8480f", "#fff3e2", "#f0a08c", "#eee5d8"))
COATS = dict(orange=(ORANGE, STRIPE, WHITE), grey=tuple(map(RGB, ("#8d949e", "#4d545f", "#f4f4f2"))), cream=tuple(map(RGB, ("#f0cf98", "#cf9a58", "#fffaf0"))))
EYE = .0806          # radius of an eye in units


def near(a, b, x):
    return np.clip((x - a) / (b - a), 0, 1)


def lerp(a, b, k):
    return a + (b - a) * np.asarray(k)[..., None]


# ------------------------------------------------------------------ shapes: functions of the unit sphere
def egg(rx, ry, rz):
    return lambda p: p * (rx, ry, rz)


def skull(p):
    """The head of cat.js: a round skull with cheeks, a short muzzle and hollows for the eyes; 7.2 times as large, turned to -y."""
    x, y, z = p[:, 0], p[:, 2], -p[:, 1]
    front = np.maximum(0, z)
    muzzle = np.exp(-((x / .36) ** 2) - ((y + .3) / .27) ** 2) * front
    cheeks = np.exp(-(((np.abs(x) - .62) / .35) ** 2) - ((y + .3) / .4) ** 2) * .12
    hollow = np.exp(-(((np.abs(x) - .4) / .24) ** 2) - ((y - .06) / .24) ** 2) * front
    return p * (1 + .27 * muzzle + cheeks - .17 * hollow)[:, None] * (.3096, .2592, .2592)


def cone(p):
    """An ear: round at the foot, pointed at the top, hollow in front."""
    h = np.clip((p[:, 2] + 1) / 2, 0, 1)
    r = .104 * (1 - h) ** .8 * (1 + .25 * np.sin(h * math.pi))
    a = np.arctan2(p[:, 1], p[:, 0])
    return np.stack([np.cos(a) * r, np.sin(a) * r * .42 + .02 * h, h * .235], 1)


def shell(reach, r=.0885):
    """A cap of a ball, `reach` in parts of half a turn: an eyelid."""
    def make(p):
        a, b = np.arccos(np.clip(p[:, 2], -1, 1)) * reach, np.arctan2(p[:, 1], p[:, 0])
        return np.stack([np.sin(a) * np.cos(b) * r, np.sin(a) * np.sin(b) * r, np.cos(a) * r], 1)
    return make


# ------------------------------------------------------------------ the coat
def face_paint(coat, old):
    o, s, w = coat

    def paint(p):
        x, y, z = p[:, 0] / 7.2, p[:, 2] / 7.2, -p[:, 1] / 7.2
        muzzle = 1 - near(.011, .02, np.hypot(np.hypot(x, (y + .011) * 1.1), (z - .036) * .7))
        blaze = np.where(z > 0, (1 - near(.002, .007, np.abs(x))) * near(-.01, .004, y) * (1 - near(.012, .03, y)), 0)
        lines = np.sin(x * 900 + np.sin(y * 260) * .8)
        top = near(.012, .022, y) * near(-.1, .5, lines)
        side = near(.024, .032, np.abs(x)) * near(0, .6, np.sin(y * 620 + z * 200))
        c = lerp(np.tile(o, (len(p), 1)), s, np.maximum(top, side) * .96)
        c = lerp(c, w, np.maximum(np.maximum(muzzle, blaze * .9), near(.02, .034, -y)))
        return lerp(c, GREY, old * .75 * np.clip(1.15 - near(.012, .040, np.hypot(x * .8, y + .004)), 0, 1))          # age begins around eyes and mouth
    return paint


def body_paint(coat, old, belly=False, wave=36):
    o, s, w = coat

    def paint(p):
        lines = np.sin(p[:, 2] * wave + np.sin(p[:, 0] * 13) * 1.3)
        c = lerp(np.tile(o, (len(p), 1)), s, near(.05, .6, lines) * .95)
        if belly:
            c = lerp(c, w, near(.05, .11, -p[:, 1]) * (1 - near(.06, .13, np.abs(p[:, 0]))))
        return lerp(c, GREY, np.full(len(p), old * .17))
    return paint


def plain(colour):
    return lambda p: np.tile(colour, (len(p), 1))


class Mats:
    """Fur reads its colour from the strand, skin from the point."""

    def __init__(self):
        p = Paint("fur")
        a = p.add("ShaderNodeAttribute")
        a.attribute_name = "shade"
        p.link(a.outputs["Color"], p.b.inputs["Base Color"])
        p.b.inputs["Roughness"].default_value, p.b.inputs["Specular IOR Level"].default_value = .62, .28
        self.fur = p.m
        self.skin = stage.shaded("skin", rough=1.0, through=0)
        self.black = stage.plain("pupil", "#060807", .08, Coat_Weight=1.0)
        self.nose = stage.plain("nose", "#e8707a", .32, Coat_Weight=.6)
        self.line = stage.plain("lash", "#2a1a14", .6)
        self.whisker = stage.plain("whisker", "#fffaf0", .4)
        self.gleam = stage.glow("gleam", "#ffffff", 2.2)
        q = Paint("iris")
        a = q.add("ShaderNodeAttribute")
        a.attribute_name = "shade"
        q.link(a.outputs["Color"], q.b.inputs["Base Color"])
        q.link(a.outputs["Color"], q.b.inputs["Emission Color"])
        q.b.inputs["Emission Strength"].default_value = .28
        q.b.inputs["Roughness"].default_value, q.b.inputs["Coat Weight"].default_value = .2, 1.0
        self.iris = q.m


def shade(ob, colours):
    c = np.ones((len(colours), 4), "f4")
    c[:, :3] = np.clip(colours, 0, 1)
    ob.data.attributes.new("shade", "FLOAT_COLOR", "POINT").data.foreach_set("color", c.ravel())


def fur(name, shape, paint, mats, long=.035, hairs=3000, comb=(0, 0, -1), lie=.75, droop=.25, width=.0042, seed=1, rings=26, sides=34, root=.55, thin=None):
    """A piece of the animal: its skin and the strands that grow on it, both in units of the pose."""
    v, f = stage._ball(rings, sides)
    co = shape(np.array(v))
    ob = stage.mesh(name, co, f, mats.skin)
    shade(ob, paint(co) * .5)
    rs = np.random.default_rng(seed)
    tri = np.array([t for q in f for t in ((q[0], q[1], q[2]), (q[0], q[2], q[3]))])
    a, b, c = co[tri[:, 0]], co[tri[:, 1]], co[tri[:, 2]]
    nrm = np.cross(b - a, c - a)
    area = np.linalg.norm(nrm, axis=1)
    pick = rs.choice(len(tri), hairs, p=area / area.sum())          # evenly over the surface
    u, w = rs.random((2, hairs, 1))
    flip = u + w > 1
    u, w = np.where(flip, 1 - u, u), np.where(flip, 1 - w, w)
    at = a[pick] + (b[pick] - a[pick]) * u + (c[pick] - a[pick]) * w
    n = nrm[pick] / np.maximum(area[pick, None], 1e-9)
    n *= np.sign((n * (at - co.mean(0))).sum(1))[:, None]
    flow = np.asarray(comb(at) if callable(comb) else np.tile(np.array(comb, float), (hairs, 1)))
    flow = flow - n * (flow * n).sum(1)[:, None]
    flow /= np.maximum(np.linalg.norm(flow, axis=1), .15)[:, None]
    d = n * (1 - lie * .6) + flow * lie + rs.normal(0, .20, (hairs, 3))
    d /= np.linalg.norm(d, axis=1)[:, None]
    length = long * rs.uniform(.55, 1.15, (hairs, 1))
    if thin is not None:
        length = length * thin(at)[:, None]
    down = np.array([0, 0, -1.0])
    pts = np.stack([at - n * long * .06 + d * length * k + (down * droop + flow * .25) * length * k * k for k in (0, .36, .70, 1.0)], 1)
    cu = bpy.data.hair_curves.new(name + ".fur")
    cu.add_curves([4] * hairs)
    cu.points.foreach_set("position", pts.astype("f4").ravel())
    rad = np.tile(np.array([1, .95, .68, .12]) * width * .5, hairs) * np.repeat(rs.uniform(.7, 1.2, hairs), 4)
    cu.points.foreach_set("radius", rad.astype("f4"))
    col = np.ones((hairs * 4, 4), "f4")
    base = paint(at) * rs.uniform(.80, 1.16, (hairs, 1))
    col[:, :3] = (base[:, None, :] * np.array([root, .80, .97, 1.03])[None, :, None]).reshape(-1, 3)
    cu.attributes.new("shade", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.clip(col, 0, 1).ravel())
    cu.materials.append(mats.fur)
    hair = bpy.data.objects.new(name + ".fur", cu)
    bpy.context.scene.collection.objects.link(hair)
    hair.parent = ob
    return ob


# ------------------------------------------------------------------ poses, in units; forward is -y
SIT = dict(hip=(0, .05, .19), chest=(0, -.03, .47), head=(0, -.10, .76), turn=(0, 0, 0), fl=(.084, -.18, 0), fr=(-.084, -.18, 0), hl=(.235, -.12, 0), hr=(-.235, -.12, 0),
           knee=.15, tail=(.9, .75, .62, .50, .42, .30, .2, .1), rise=-.45, girth=1.0)
STAND = dict(hip=(0, .30, .40), chest=(0, -.13, .42), head=(0, -.40, .66), turn=(0, 0, 0), fl=(.085, -.17, 0), fr=(-.085, -.17, 0), hl=(.095, .33, 0), hr=(-.095, .33, 0),
             knee=.30, tail=(.1, .1, .1, .05, 0, 0, 0, 0), rise=.75, girth=.94)
LOAF = dict(hip=(0, .22, .17), chest=(0, -.13, .20), head=(0, -.27, .47), turn=(0, 0, 0), fl=(.075, -.33, 0), fr=(-.075, -.33, 0), hl=(.20, .06, 0), hr=(-.20, .06, 0),
            knee=.13, tail=(.9, .7, .55, .40, .25, .15, .05, 0), rise=-.25, girth=1.03)
SLEEP = dict(LOAF, chest=(0, -.12, .17), head=(0, -.36, .24), turn=(4, 0, 0), hip=(0, .22, .16))          # the chin on the paws
CURL = dict(SLEEP, hip=(.16, .10, .16), chest=(-.16, .06, .16), head=(-.20, -.20, .20), turn=(6, 34, -24), fl=(-.06, -.22, 0), fr=(-.26, -.12, 0), hl=(.20, -.16, 0), hr=(.30, .02, 0),
            tail=(-.5, -.62, -.62, -.55, -.5, -.4, -.3, -.2), girth=1.08)          # a ring: the nose at the tail


def rot(pitch=0, yaw=0, roll=0):
    """Degrees: pitch > 0 looks down, yaw > 0 turns to the right of the picture, roll > 0 tilts to the right."""
    r = math.radians
    return Matrix.Rotation(r(yaw), 4, "Z") @ Matrix.Rotation(r(pitch), 4, "X") @ Matrix.Rotation(r(roll), 4, "Y")


def span(a, b, long=1.0, wide=1.0):
    """A matrix whose z axis runs from a to b, for a piece that is 1 long."""
    a, b = V(a), V(b)
    d = b - a
    z = d.normalized()
    x = V((1, 0, 0))
    x = (x - z * z.dot(x)).normalized()
    m = Matrix((x * wide, z.cross(x) * wide, z * d.length * long)).transposed().to_4x4()
    m.translation = (a + b) / 2
    return m


def number_of(name):
    return (sum(map(ord, name)) % 89) / 89


class Cat:
    def __init__(self, size=.36, old=0.0, coat="orange", kitten=0.0, hair=1.0, tag="", thin=1.0):
        """size: metres of her height while she sits; kitten 0 to 1: larger head and eyes, shorter legs; old 0 to 1; thin below 1: a starved one."""
        self.size, self.old, self.kitten, self.thin, self.coat = size, old, kitten, thin, COATS[coat]
        self.seed = number_of(tag + coat + str(size))
        self.shown = None
        o, s, w = self.coat
        m = self.m = Mats()
        k = tag
        many = lambda q: max(60, int(q * hair))          # noqa: E731
        wide = .0046 / math.sqrt(hair)
        long = .036 * (1 + .25 * kitten) * (1 - .12 * old)
        bp = lambda **q: body_paint(self.coat, old, **q)          # noqa: E731
        white = plain(lerp(w, GREY, old * .3))
        trunk = dict(lie=.8, width=wide)
        self.chest = fur(k + "chest", egg(.190, .178, .205), bp(belly=True), m, long, many(8500), seed=2, **trunk)
        self.middle = fur(k + "middle", egg(.228, .200, .225), bp(belly=True), m, long, many(9000), seed=3, **trunk)
        self.rump = fur(k + "rump", egg(.262, .220, .205), bp(), m, long, many(8500), seed=4, **trunk)
        self.neck = fur(k + "neck", egg(.155, .15, .15), bp(belly=True), m, long * 1.05, many(3600), seed=21, width=wide)
        self.haunch = {x: fur(k + "haunch" + x, egg(.105, .165, .155), bp(), m, long * .9, many(3200), seed=5 + i, width=wide) for i, x in enumerate("lr")}
        leg = lambda p: lerp(bp(wave=30)(p), white(p), near(.10, -.16, p[:, 2]))          # noqa: E731
        self.front = {x: fur(k + "front" + x, egg(.074, .076, .60), leg, m, long * .55, many(3000), seed=8 + i, width=wide) for i, x in enumerate("lr")}
        self.hind = {x: fur(k + "hind" + x, egg(.066, .070, .60), leg, m, long * .5, many(1900), seed=11 + i, width=wide) for i, x in enumerate("lr")}
        paws = lambda p: p * (.080, .096, .054) * (1 + .10 * np.maximum(0, -p[:, 1:2]) * np.cos(p[:, 0:1] * 9))          # noqa: E731
        self.paw = {x: fur(k + "paw" + x, paws, white, m, long * .34, many(1500), comb=(0, -1, -.2), seed=14 + i, root=.72, width=wide) for i, x in enumerate(("fl", "fr", "hl", "hr"))}
        self.tail = []          # eight short pieces, one after the other
        for i in range(8):
            r = .054 - .0016 * i
            tint = white if i == 7 else plain(lerp(lerp(o, s, .55 * (i % 2)), GREY, old * .17))
            self.tail.append(fur(f"{k}tail{i}", egg(r, r, .074), tint, m, long * .95, many(1000), comb=(0, 0, 1), droop=.05, seed=30 + i, rings=10, sides=14, width=wide))
        self._head(k, m, many, long, wide)
        self.parts = [self.chest, self.middle, self.rump, self.neck, *self.haunch.values(), *self.front.values(), *self.hind.values(), *self.paw.values(), *self.tail, self.head]
        self.all = [*self.parts, *(c for p in self.parts for c in p.children_recursive)]

    def _head(self, k, m, many, long, wide):
        o, s, w = self.coat

        def comb(p):          # away from the nose
            d = p - np.array([0, -.34, -.03])
            return d / np.linalg.norm(d, axis=1)[:, None]

        def short(p):          # short on the nose and around the eyes, long on the cheeks
            front = p[:, 1] < 0
            mid = np.exp(-((p[:, 0] / .10) ** 2) - ((p[:, 2] + .03) / .10) ** 2) * front
            eye = np.exp(-(((np.abs(p[:, 0]) - .124) / .085) ** 2) - ((p[:, 2] - .02) / .085) ** 2) * front
            return np.clip(1 - .62 * mid - .62 * eye + .35 * near(.2, .3, np.abs(p[:, 0])), .25, 1.4)

        def pink(p):
            inner = (p[:, 1] < .012) & (np.abs(p[:, 0]) < .062 * (1 - p[:, 2] / .22))
            return lerp(lerp(lerp(np.tile(o, (len(p), 1)), s, .25 * near(.1, .22, p[:, 2])), GREY, np.full(len(p), self.old * .17)), PINK, np.where(inner, .62, 0))
        self.head = h = fur(k + "head", skull, face_paint(self.coat, self.old), m, long * .92, many(20000), comb=comb, lie=.85, droop=.12, width=wide * .85, seed=40, rings=56, sides=72, thin=short)
        self.eyes, self.lids, self.under, self.smiles, self.ears, self.pupils, self.gleams = [], [], [], [], [], [], []
        group = lambda name, up: self._empty(k + name, up)          # noqa: E731
        for side in (-1, 1):
            hold = group("eye", h)
            hold.location = (side * .1262, -.1965, .0250)
            hold.rotation_euler = (math.radians(6), 0, math.radians(side * 7.5))
            hold.scale = (1.14 + .12 * self.kitten,) * 3
            ball = group("ball", hold)
            stage.ball(k + "eyeball", EYE, m.black).parent = ball
            self._iris(k, m).parent = ball
            self.eyes.append(ball)
            for x, z, r in ((-.028, .032, .0165), (.027, -.029, .0078)):          # the gleam stays where the light is, it does not turn with the eye
                g = stage.ball(k + "gleam", (r, r * .3, r), m.gleam, (x, -math.sqrt(.0835 ** 2 - x * x - z * z), z))
                g.parent = hold
                self.gleams.append(g)
            tint = lerp(lerp(lerp(o, s, .18), w, self.old * .42), GREY, self.old * .15)          # warm also when she is old, dark lids look ill
            lid = fur(k + "lid", shell(.56), plain(tint), m, .014, many(1300), comb=(0, -.3, -1), lie=.9, droop=0, seed=60 + side, rings=18, sides=30, width=wide * .7, root=.7)
            edge = math.pi * .56
            arc = [(math.sin(edge) * math.cos(b) * .0905, math.sin(edge) * math.sin(b) * .0905, math.cos(edge) * .0905) for b in np.linspace(-math.pi * .98, -math.pi * .02, 24)]
            stage.tube(k + "lash", arc, [.0022 + .0040 * math.sin(math.pi * i / 23) for i in range(24)], m.line, 6).parent = lid
            lid.parent = hold
            self.lids.append(lid)
            low = fur(k + "under", shell(.40), plain(lerp(lerp(o, w, .55), GREY, self.old * .5)), m, .012, many(500), comb=(0, -.3, -1), lie=.9, droop=0, seed=70 + side, rings=12, sides=30, width=wide * .7, root=.7)
            low.parent = hold
            self.under.append(low)
            arc = []
            for a in np.linspace(.25, math.pi - .25, 14):          # the line of a sleeping eye
                x, z = math.cos(a) * .078, -.020 - math.sin(a) * .030
                arc.append((x, -math.sqrt(max(0, .0925 ** 2 - x * x - z * z)), z))
            smile = stage.tube(k + "shut", arc, [.003 + .004 * math.sin(math.pi * i / 13) for i in range(14)], m.line, 6)
            smile.parent = hold
            self.smiles.append(smile)
            ear = fur(k + "ear", cone, pink, m, long * .5, many(2200), comb=(0, 0, 1), droop=0, seed=44 + side, rings=20, sides=24, width=wide * .8)
            ear.parent = h
            ear.location = (side * .184, -.006, .160)
            self.ears.append((ear, side))
            for i in range(4):
                a, b, c = V((side * .065, -.300, -.065 - i * .013)), V((side * .23, -.345, -.029 - i * .032)), V((side * (.40 - i * .014), -.26 + .02 * i, -.058 - i * .058 - .05 * self.old))
                line = [a.lerp(b, q).lerp(b.lerp(c, q), q) for q in np.linspace(0, 1, 12)]
                stage.tube(k + "whisker", line, [.0019 * (1 - .8 * q) for q in np.linspace(0, 1, 12)], m.whisker, 5).parent = h
            mouth = [(0, -.338, -.052), (side * .004, -.337, -.066), (side * .020, -.332, -.078), (side * .038, -.320, -.074)]
            stage.tube(k + "mouth", mouth, [.0030, .0032, .0030, .0012], m.line, 6).parent = h
        stage.ball(k + "nose", (.026, .0175, .018), m.nose, (0, -.344, -.032)).parent = h

    @staticmethod
    def _empty(name, up):
        e = bpy.data.objects.new(name, None)
        bpy.context.scene.collection.objects.link(e)
        e.parent = up
        return e

    def _iris(self, k, m):
        rings, sides = 26, 48
        a0, a1, a2, a3 = map(RGB, ("#d8f06a", "#7fc13c", "#2f7a2c", "#0c2410"))
        v, c = [], []
        for i in range(rings + 1):
            q = i / rings
            a = 1.05 * q
            base = a0 + (a1 - a0) * q / .55 if q < .55 else a1 + (a2 - a1) * (q - .55) / .33 if q < .88 else a2 + (a3 - a2) * min(1, (q - .88) / .1)
            for j in range(sides):
                b = math.tau * j / sides
                v.append((math.sin(a) * math.cos(b) * .0812, -math.cos(a) * .0812, math.sin(a) * math.sin(b) * .0812))
                c.append(base * (1 + .16 * math.sin(j * 7.3) * math.sin(j * 2.1 + 1)))
        f = [(i * sides + j, i * sides + (j + 1) % sides, (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j) for i in range(rings) for j in range(sides)]
        ob = stage.mesh(k + "iris", v, f, m.iris)
        shade(ob, np.array(c))
        n = 36
        self.cap = np.array([(i / 10, math.tau * j / n) for i in range(11) for j in range(n)])          # angle from the middle, angle around
        pf = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(10) for j in range(n)]
        pu = stage.mesh(k + "pupil", self._pupil(.6), pf, m.black)
        pu.parent = ob
        self.pupils.append(pu)
        return ob

    def _pupil(self, wide):
        a, b = self.cap[:, 0] * wide, self.cap[:, 1]
        return np.stack([np.sin(a) * np.cos(b) * .0822 * .90, -np.cos(a) * .0822, np.sin(a) * np.sin(b) * .0822], 1)

    # -------------------------------------------------------------- one picture
    def pose(self, p, t=0.0, at=(0, 0, 0), yaw=0.0, tilt=(0, 0), lid=.12, sad=0.0, gaze=(0, 0), ears=0.0, pupil=.74, breath=1.0, show=True, wag=0.0, blink=True):
        """p: a pose; lid 0 open to 1 shut; sad 0 to 1: the outer corners sink; gaze in degrees (right, up); ears 0 up, 1 laid back;
        tilt: the whole body (pitch, roll); wag: how much the tail moves."""
        if self.shown != show:
            for ob in self.all:
                ob.hide_render = not show
            self.shown = show
        if not show:
            return
        br = math.sin(t * math.tau / (3.3 + .9 * self.old) + self.seed * 9) * breath
        root = Matrix.Translation(V(at)) @ rot(tilt[0], yaw, tilt[1]) @ Matrix.Scale(self.size, 4)
        kit, up = self.kitten, p["hip"][2] > .25          # up: she stands on her legs
        low = 1 - .16 * kit * up
        g = p["girth"] * (1 + .012 * br) * self.thin
        hip, chest, head = V(p["hip"]), V(p["chest"]) + V((0, 0, .004 * br)), V(p["head"]) + V((0, 0, .003 * br - .08 * kit * up))
        hip.z, chest.z = hip.z * low, chest.z * low
        line = (chest - hip).normalized()
        x = V((1, 0, 0))
        x = (x - line * line.dot(x)).normalized()
        turn = Matrix((x, line.cross(x), line)).transposed().to_4x4()          # the pieces of the trunk turn with the line from hip to chest

        def place(ob, c, r, s=(1, 1, 1)):
            ob.matrix_world = root @ Matrix.Translation(V(c)) @ r @ Matrix.Diagonal((*s, 1))
        place(self.middle, (hip + chest) / 2, turn, (g, g, max(1, (chest - hip).length / .30) * 1.02))
        place(self.chest, chest, turn, (g, g, 1))
        place(self.rump, hip, turn, (g, g, 1))
        place(self.neck, chest.lerp(head, .52) + V((0, .05, 0)), turn, (.98, .98, max(1, (head - chest).length / .30)))
        knee = p["knee"]
        for n, sg in (("l", 1), ("r", -1)):
            fp, hp = V(p["f" + n]), V(p["h" + n])
            foot = fp + V((0, .018, .05))
            shoulder = chest + V((sg * .085 * g, -.045, -.05))
            if n in p.get("elbow", {}):          # a raised paw bends: its lower half starts at the elbow, outside of the cheeks
                shoulder = shoulder.lerp(V(p["elbow"][n][0]), p["elbow"][n][1])
            if (shoulder - foot).length < .12:
                shoulder = foot + V((0, .05, .12))
            self.front[n].matrix_world = root @ span(foot, shoulder, wide=1 if self.thin > .9 else .88)
            place(self.paw["f" + n], fp + V((0, 0, .050)), rot(min(50, fp.z * 500)))
            thigh = V((hip.x + sg * .178 * g, hip.y + (.01 if up else -.03), hip.z - .07 if up else knee))
            place(self.haunch[n], thigh, rot(-38 if up else 0), (1, .92 if up else 1, 1))
            ankle = hp + V((0, .03, .045))
            top = thigh + V((0, .03, -.03)) if up else thigh
            self.hind[n].matrix_world = root @ span(ankle, top if (top - ankle).length > .12 else ankle + V((0, .02, .12)))
            place(self.paw["h" + n], hp + V((0, 0, .050)), rot(min(50, hp.z * 500)), (.95, 1.1, 1))
        q, ang = hip + V((0, .15 if up else .13, -.02 if up else -.09)), math.radians(90)
        for i, (ob, bend) in enumerate(zip(self.tail, p["tail"])):
            ang += bend * .62 + wag * math.sin(t * 2.0 - i * .55) * .10
            lift = p["rise"] * ((1 - .11 * i) if p["rise"] > 0 else (i < 1))
            e = q + V((math.cos(ang), math.sin(ang), lift)).normalized() * .098
            e.z = max(e.z, .050)
            ob.matrix_world = root @ span(q, e, long=1 / (e - q).length)
            q = e
        self.head.matrix_world = root @ Matrix.Translation(head) @ rot(*p["turn"]) @ Matrix.Scale(1 + .20 * kit, 4)
        gap = 3.4 + self.seed
        n = math.floor(t / gap)
        b = max(0, 1 - abs(t - n * gap - 1.1 - (n * 7919 % 100) / 90) / .13) if blink else 0
        shut = min(1, max(lid, b * b * (3 - 2 * b)))
        for i, side in enumerate((-1, 1)):
            self.eyes[i].rotation_euler = (math.radians(-gaze[1]), 0, math.radians(gaze[0]))
            self.lids[i].rotation_euler = (Matrix.Rotation(math.radians(side * sad * 24 * (1 - shut)), 4, "Y") @ Matrix.Rotation(math.radians(-88 + 123 * shut), 4, "X")).to_euler()
            self.under[i].rotation_euler = (math.radians(178 - 16 * shut - 10 * sad), 0, 0)
            self.smiles[i].hide_render = shut < .93
            self.gleams[2 * i].hide_render = shut > .42
            self.gleams[2 * i + 1].hide_render = shut > .72
            pu = self.pupils[i].data
            pu.vertices.foreach_set("co", self._pupil(pupil).astype("f4").ravel())
            pu.update()
        flick = 9 * max(0, 1 - abs((t + self.seed) % 4.7 - 2.2) / .12)
        for ear, side in self.ears:
            ear.rotation_euler = (math.radians(7 - 26 * ears), math.radians(side * (24 + 34 * ears + flick * (side > 0))), math.radians(side * (46 * ears - 20)))

    def mouth(self, out=.02, down=.05):
        """Where the mouth holds something, in the world."""
        return self.head.matrix_world @ V((0, -.345 - out, -.032 - down))

    def crown(self):
        return self.head.matrix_world @ V((0, .02, .25))

    def only_shadow(self):
        """She is not there any more, only her shadow is."""
        for o in self.all:
            o.visible_camera = False


def mix(a, b, k):
    """Between two poses."""
    out = {}
    for n in a:
        p, q = a[n], b[n]
        out[n] = tuple(u + (v - u) * k for u, v in zip(p, q)) if isinstance(p, tuple) else p + (q - p) * k
    return out


def walk(p, t, pace=1.55, step=.17, lift=.06):
    """Four legs in a quiet walk. pace: rounds a second. SPEED says how fast she has to move so that no foot slides."""
    q = dict(p)
    for name, off in (("fl", 0), ("hr", .22), ("fr", .5), ("hl", .72)):
        u = (t * pace + off) % 1
        x, y, _ = p[name]
        if u < .62:          # on the ground, moving backwards below her
            y, z = y - step + 2 * step * (u / .62), 0
        else:
            w = (u - .62) / .38
            w = w * w * (3 - 2 * w)
            y, z = y + step - 2 * step * w, lift * math.sin(math.pi * w)
        q[name] = (x, y, z)
    s = math.sin(t * pace * math.tau * 2)
    q["chest"] = tuple(V(p["chest"]) + V((0, 0, .010 * s)))
    q["hip"] = tuple(V(p["hip"]) + V((.008 * math.sin(t * pace * math.tau), 0, -.010 * s)))
    q["head"] = tuple(V(p["head"]) + V((0, -.012 * s, .010 * s)))
    return q


def speed(size, pace=1.55, step=.17):
    return size * 2 * step / .62 * pace
