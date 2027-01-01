"""Things and weather for the four silent films, and the people who act with the cat. Metres; x right, y away from the camera, z up."""
import math

import numpy as np
from mathutils import Matrix, Vector

import moods as M
import stage
from cast import Paint, linear
from figure import drift, ease, keys, mix, sitting

V = Vector
Z = stage.SEAT
YELLOW, RED, CREAM = "#dba13a", "#a4493a", "#efe6d2"


def bench(colour=M.GREEN, wear=.35, **more):
    return dict(bench=dict(colour=colour, wear=wear, **more))


# ------------------------------------------------------------------ light
DAWN = dict(M.MORNING, sky=("#6f8fb8", "#c9c6d6", "#f6cfc0"), cloud="#e9c9cf", clouds=.9, seed=2.4, haze="#d7d3dc", water="#6b8298", waves=.2, hills=M.tinted("#b3bccf", "#95a4b8", "#71879a"),
            ground=("#4c5436", "#5d6b43"), grass=("#55704a", "#9db07e"), sun=(150, 12, 1.8, "#ffd0b4"), sun_soft=14, glow=(-16, 20, "#ffd2bd", .9, .8),
            lamps=[("key", (-3.6, -3.6, 3.2), 2.4, 210, "#dfe6f8"), ("fill", (3.4, -3.8, 1.6), 3.0, 110, "#ffdccb")], exposure=.15)
SUMMER = dict(M.MORNING, seed=3.1, exposure=.1)
# a wall behind the bench, the sun low from the front left: everything on the bench is there twice
WALL = dict(M.GOLD, sky=("#5f78a8", "#e9b48e", "#ffd08c"), sun=(-25, 13, 4.3, "#ffb870"), sun_soft=.9, lamps=[("fill", (2.6, -4.6, 2.6), 3.4, 60, "#9fb2e6")], tree=None, glow=None, exposure=.05)
WALL_DAY = dict(WALL, sun=(-25, 40, .5, "#dfe8f4"), sun_soft=40, lamps=[("fill", (-2.0, -4.8, 3.0), 4, 260, "#dbe4f2")], sky=("#8393a6", "#aab4bf", "#c6ccd0"), exposure=.05)
WALL_RAIN = dict(WALL_DAY, fall=("rain", 1100, .085, 7.5, ["#cfd9e4"]), ground=("#3d3b27", "#4a4c30"), grass=("#46562f", "#74804a"), flowers=[], exposure=-.1)
WALL_SNOW = dict(WALL_DAY, ground=("#dfe6f0", "#f2f5fa"), grass=None, flowers=[], fall=("snow", 380, .0078, .42, ["#ffffff"]), exposure=.05)
WALL_AUTUMN = dict(WALL, litter=[("#c9641f", 300, .026), ("#dba03a", 260, .024)], grass=("#8a8340", "#cdb562"), flowers=[], fall=("leaf", 14, .026, .26, ["#d98a34", "#b9561f", "#e0a94a"]))


def sun_of(st):
    import bpy
    return bpy.data.objects["sun"].data


# ------------------------------------------------------------------ a bench without a back in front of a wall
def garden_wall(st, snow=False, azimuth=-25):
    import bpy
    for o in list(bpy.data.objects):          # the usual bench goes, a plain one comes
        if o.name.split(".")[0] in ("seat0", "seat1", "seat2", "seat3", "back0", "back1", "back2", "side", "leg", "brace", "arm", "snow"):
            bpy.data.objects.remove(o)
    p = Paint("plaster")
    co, n, big = p.add("ShaderNodeTexCoord"), p.add("ShaderNodeTexNoise"), p.add("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = 9, 8
    big.inputs["Scale"].default_value, big.inputs["Detail"].default_value = 1.1, 5
    p.link(co.outputs["Object"], n.inputs["Vector"])
    p.link(co.outputs["Object"], big.inputs["Vector"])
    ramp = p.add("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = .36, .66
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = linear("#b39a78"), linear("#d8c4a2")
    p.link(big.outputs[0], ramp.inputs[0])
    p.link(ramp.outputs[0], p.b.inputs["Base Color"])
    bump = p.add("ShaderNodeBump")
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = .25, .01
    p.link(n.outputs[0], bump.inputs["Height"])
    p.link(bump.outputs[0], p.b.inputs["Normal"])
    p.b.inputs["Roughness"].default_value = .95
    stage.box("wall", (9, .3, 4.4), (0, 1.10, 2.0), p.m, 0)
    wood, stone = stage.painted_wood(M.GREEN, .5), stage.plain("stone", "#9a948a", .9)
    for i, y in enumerate((-.15, .0, .15)):
        stage.box(f"plank{i}", (1.62, .138, .05), (0, y, Z - .025), wood, .010)
    for x in (-.60, .60):
        stage.box("block", (.14, .36, Z - .05), (x, 0, (Z - .05) / 2), stone, .02)
    # leaves of a tree that nobody sees, only their shadow lies on the wall
    rs = np.random.default_rng(3)
    a, h = math.radians(-azimuth), math.radians(13)
    to_sun = V((-math.sin(a) * math.cos(h), -math.cos(a) * math.cos(h), math.sin(h))) * 1.5
    v, f = [], []
    for _ in range(330):
        q = rs.beta(1.0, 1.7)
        c = V((-1.15 + 1.35 * q + rs.normal(0, .06), .95, 2.42 - .55 * q * rs.uniform(.2, 1.3) - rs.uniform(0, .34) * (1 - q))) + to_sun
        a, r = rs.uniform(0, math.tau), rs.uniform(.026, .046)
        d, e = V((math.cos(a), 0, math.sin(a))) * r, V((-math.sin(a), 0, math.cos(a))) * r * .42
        k = len(v)
        v += [c - d, c - e, c + d, c + e]
        f.append((k, k + 1, k + 2, k + 3))
    tree = stage.mesh("unseen", v, f, stage.plain("unseen", "#3b5a2a"), smooth=False)
    tree.visible_camera = False
    if snow:
        tree.hide_render = True
        white = stage.plain("snow", "#eef3fb", .6, Subsurface_Weight=.3, Subsurface_Scale=.02)
        stage.tube("cap", [(x, .17, Z + .004) for x in np.linspace(-.8, .8, 20)], [.022 + .006 * math.sin(i * 2.1) for i in range(20)], white)


class Vine:
    """Leaves and blossoms that hang into the picture above the wall, and blurred flowers close to the camera. They move in the wind."""

    def __init__(self, leaves=("#4f7a2e", "#86a84a"), many=900, bloom=(("#f2a0b4", 46), ("#fff1ea", 30)), front=(("#f2a0b4", 9), ("#fff4e6", 12), ("#e8b13c", 6)), twigs=False):
        rs = np.random.default_rng(12)
        u = rs.beta(.75, 1.35, many)          # 0 left, 1 right: most of it hangs on the left
        strand = np.round(u * 15) / 15
        x = -.98 + 2.0 * strand + rs.normal(0, .045, many)
        deep = (.52 - .40 * strand + .16 * np.sin(strand * 23)) * rs.random(many) ** .8
        c = np.stack([x, .78 + rs.uniform(-.06, .08, many), 2.46 - deep], 1)
        a, r = rs.uniform(0, math.tau, many), rs.uniform(.018, .036, many)[:, None]
        d = np.stack([np.cos(a) * .6, rs.normal(0, .5, many), -np.abs(np.sin(a)) - .3], 1)
        d /= np.linalg.norm(d, axis=1)[:, None]
        e = np.cross(d, np.stack([rs.normal(0, .4, many), -np.ones(many), rs.normal(0, .4, many)], 1))
        e /= np.linalg.norm(e, axis=1)[:, None]
        k = rs.random((many, 1))
        cols = (np.array(linear(leaves[0])[:3]) * (1 - k) + np.array(linear(leaves[1])[:3]) * k) * rs.uniform(.75, 1.2, (many, 1))
        self.co = np.stack([c - d * r, c + e * r * .52, c + d * r, c - e * r * .52], 1)
        if twigs:          # in winter one sees what the leaves hung on
            bark, q = stage.plain("bark", "#5a4536", .9), np.random.default_rng(80)
            for k in range(16):
                x0, long = -.98 + 2.0 * k / 15, .56 - .40 * k / 15 + .16 * math.sin(k / 15 * 23)
                line = [(x0 + .030 * math.sin(i * 1.3 + k) + .012 * i * (q.random() - .5), .78, 2.50 - long * i / 7) for i in range(8)]
                stage.tube("twig", line, [.0065 * (1 - .11 * i) for i in range(8)], bark, 6)
                for i in (2, 4, 5):
                    a = V(line[i])
                    stage.tube("twig", [a, a + V((.06 * q.choice([-1, 1]), 0, -.05)), a + V((.09 * q.choice([-1, 1]), 0, -.12))], [.0035, .0025, .0012], bark, 5)
        self.hang = (2.46 - self.co[:, :, 2]) * .05 + .002
        self.beat = (strand * 5)[:, None]
        self.ob = stage.cards("vine", self.co, stage.shaded("vine", through=.5), cols)
        for i, (colour, n) in enumerate(bloom):
            pick = np.random.default_rng(40 + i).choice(many, n, replace=False)
            stage.blossoms(c[pick] + [0, -.05, 0], np.full((n, 1), .030), colour, np.random.default_rng(50 + i))
        for i, (colour, n) in enumerate(front):          # out of focus, in the two lower corners
            q = np.random.default_rng(60 + i)
            side = np.where(q.random(n) < .5, -1, 1)
            at = np.stack([.04 + side * q.uniform(.30, .52, n), q.uniform(-2.7, -2.1, n), q.uniform(.20, .36, n)], 1)
            stage.blossoms(at, np.full((n, 1), .020) * q.uniform(.8, 1.3, (n, 1)), colour, q)
        if front:
            q = np.random.default_rng(70)
            n = 260
            side = np.where(q.random(n) < .5, -1, 1)
            at = np.stack([.04 + side * q.uniform(.26, .60, n), q.uniform(-2.7, -2.1, n), np.zeros(n)], 1)
            h, lean = q.uniform(.18, .36, (n, 1)), q.normal(0, .05, (n, 1))
            w = np.array([[.004, 0, 0]])
            top = at + np.concatenate([lean, np.zeros((n, 1)), h], 1)
            stage.cards("blades", np.stack([at - w, at + w, top + w * .2, top - w * .2], 1), stage.shaded("blades", through=.4), np.tile(np.array(linear(leaves[1])[:3]), (n, 1)) * q.uniform(.6, 1.1, (n, 1)))

    def sway(self, t):
        co = self.co.copy()
        co[:, :, 0] += self.hang * np.sin(t * 1.1 + self.beat)
        co[:, :, 1] += self.hang * .6 * np.sin(t * 1.7 + self.beat * 1.7)
        self.ob.data.vertices.foreach_set("co", co.astype("f4").ravel())
        self.ob.data.update()


# ------------------------------------------------------------------ small things
class Flower:
    """A large daisy with its stalk; the origin is where the mouth holds it."""

    def __init__(self, petals="#fff8ee", r=.040, long=.13):
        white, heart, green = stage.plain("petal", petals, .6, Subsurface_Weight=.2, Subsurface_Scale=.01), stage.plain("heart", "#eab02e", .7), stage.plain("stalk", "#5f8a3c", .6)
        v, f = [], []
        for k in range(13):
            a = math.tau * k / 13
            d, e = V((math.cos(a), math.sin(a), 0)), V((-math.sin(a), math.cos(a), 0))
            at = len(v)
            for q, w, z in ((.22, .05, .02), (.55, .17, .10), (.85, .18, .12), (1.0, .08, .08)):
                v += [(d * q - e * w + V((0, 0, z + .03 * (k % 2)))) * r, (d * q + e * w + V((0, 0, z + .03 * (k % 2)))) * r]
            f += [(at + 2 * i, at + 2 * i + 1, at + 2 * i + 3, at + 2 * i + 2) for i in range(3)]
        self.head = stage.mesh("petals", v, f, white)
        stage.ball("heart", (r * .30, r * .30, r * .16), heart, (0, 0, r * .08)).parent = self.head
        stage.tube("stalk", [(0, 0, 0), (r * .1, 0, -long * .5), (0, r * .15, -long)], [.0035, .003, .0032], green, 6).parent = self.head
        self.long = long

    def lay(self, at, turn=0.0, face=(-.45, -.75, .55), grab=0.0):
        """face: where the blossom looks; grab 0 to 1: how far down the stalk the point `at` lies."""
        z = V(face).normalized()
        x = V((0, 0, 1)).cross(z).normalized()
        m = Matrix((x, z.cross(x), z)).transposed().to_4x4() @ Matrix.Rotation(turn, 4, "Z")
        m.translation = V(at) + z * self.long * grab
        self.head.matrix_world = m

    def show(self, on):
        for o in (self.head, *self.head.children):
            o.hide_render = not on


class Ball:
    """A red rubber ball with a light band, so that one sees it roll; worn: the older, the duller."""

    def __init__(self, r=.046, worn=0.0):
        c = np.array(linear("#d3211d")[:3]) * (1 - worn * .45) + np.array(linear("#a08a78")[:3]) * worn * .30
        self.r, self.ob = r, stage.ball("redball", r, stage.plain("rubber", tuple(c), .28 + .5 * worn))
        band = stage.plain("band", "#f3dfc2", .5)
        ring = [(math.cos(a) * .985, math.sin(a) * .985, 0) for a in np.linspace(0, math.tau, 41)]
        stage.tube("band", ring, [.10] * 41, band, 8).parent = self.ob

    def at(self, x, y=-.10, z=Z):
        self.ob.matrix_world = Matrix.Translation((x, y, z + self.r)) @ Matrix.Rotation(x / self.r, 4, "Y") @ Matrix.Rotation(.5, 4, "X") @ Matrix.Scale(self.r, 4)
        for c in self.ob.children:
            c.matrix_parent_inverse.identity()


class Wrap:
    """Her yellow scarf around the neck of the cat."""

    def __init__(self, colour=YELLOW):
        wool = stage.plain("wrap", colour, .95, Sheen_Weight=.5)
        ring = [(math.cos(a) * .165, math.sin(a) * .160 - .01, .012 * math.sin(2 * a)) for a in np.linspace(0, math.tau, 31)]
        self.parts = [stage.tube("wrap", ring, [.050 + .006 * math.sin(i * 1.9) for i in range(31)], wool, 12),
                      stage.tube("wrap2", [(x * .96, y * .96, z + .062) for x, y, z in ring], [.040 + .005 * math.sin(i * 2.3) for i in range(31)], wool, 12),
                      stage.tube("end", [(.07, -.18, -.01), (.085, -.215, -.10), (.09, -.215, -.22), (.092, -.205, -.33)], [.040, .050, .054, .052], wool, 10)]

    def follow(self, cat, show=True, end=True):
        m = cat.head.matrix_world.copy()
        big = 1 + .20 * cat.kitten
        m = m @ Matrix.Scale(1 / big, 4) @ Matrix.Translation((0, .055, -.235))
        for p in self.parts:
            p.matrix_world = m
            p.hide_render = not show or (p is self.parts[2] and not end)          # the loose end only hangs while she sits


class Snow:
    """Snow that lies on the cat, and a heap that hides her."""

    def __init__(self, cat):
        white = stage.plain("snowcap", "#f1f5fc", .7, Subsurface_Weight=.3, Subsurface_Scale=.02)
        rs = np.random.default_rng(5)
        self.cat, self.bits = cat, []
        for part, many, top in ((cat.middle, 9, .19), (cat.rump, 8, .19), (cat.chest, 6, .17), (cat.head, 7, .235)):
            for _ in range(many):
                a, q = rs.uniform(0, math.tau), rs.uniform(0, .13)
                self.bits.append((part, V((math.cos(a) * q, math.sin(a) * q * 1.2, 0)), top, stage.ball("flake", 1, white), rs.uniform(.035, .075)))

    def follow(self, much=1.0):
        for part, d, top, ob, r in self.bits:
            m = part.matrix_world
            size = self.cat.size
            at = m.translation + d * size + V((0, 0, (top - d.length * .6) * size))
            k = max(1e-4, r * size * much)
            ob.matrix_world = Matrix.Translation(at) @ Matrix.Diagonal((k * 1.5, k * 1.5, k * .75, 1))


class Breath:
    """Warm breath in cold air: a soft card that grows and fades."""

    def __init__(self):
        p = Paint("breath")
        co, d, ramp = p.add("ShaderNodeTexCoord"), p.add("ShaderNodeVectorMath", operation="LENGTH"), p.add("ShaderNodeMapRange")
        p.link(co.outputs["Object"], d.inputs[0])
        ramp.interpolation_type = "SMOOTHSTEP"
        ramp.inputs["From Min"].default_value, ramp.inputs["From Max"].default_value = 1, 0
        p.link(d.outputs["Value"], ramp.inputs["Value"])
        self.k = p.add("ShaderNodeMath", operation="MULTIPLY")
        p.link(ramp.outputs[0], self.k.inputs[0])
        e, c, m = p.add("ShaderNodeEmission"), p.add("ShaderNodeBsdfTransparent"), p.add("ShaderNodeMixShader")
        e.inputs[0].default_value, e.inputs[1].default_value = linear("#f4f7ff"), 1.0
        p.link(self.k.outputs[0], m.inputs[0])
        p.link(c.outputs[0], m.inputs[1])
        p.link(e.outputs[0], m.inputs[2])
        p.link(m.outputs[0], next(q for q in p.t.nodes if q.type == "OUTPUT_MATERIAL").inputs[0])
        p.m.surface_render_method = "BLENDED"
        self.ob = stage.mesh("breath", [(-1, 0, -1), (1, 0, -1), (1, 0, 1), (-1, 0, 1)], [(0, 1, 2, 3)], p.m, smooth=False)
        self.ob.visible_shadow = False

    def at(self, place, t, every=2.6, begin=.3, size=.10, drift_to=(-.05, -.02, .07), much=.5):
        u = ((t - begin) % every) / 1.7 if t >= begin else 2
        self.k.inputs[1].default_value = much * math.sin(math.pi * min(1, u)) * (1 - min(1, u)) ** .4 if u < 1 else 0
        k = size * (.25 + .9 * min(1, u))
        self.ob.matrix_world = Matrix.Translation(V(place) + V(drift_to) * min(1, u)) @ Matrix.Scale(k, 4)


def paw_prints(points):
    """Small dents in the snow, two rows side by side."""
    blue = stage.plain("print", "#a9b9d2", .9)
    for i, (x, y, a) in enumerate(points):
        side = .022 * (1 if i % 2 else -1)
        c, s = math.cos(a), math.sin(a)
        for dx, dy, r in ((0, 0, .0135), (.019, -.011, .006), (.023, 0, .006), (.019, .011, .006)):
            stage.ball("print", (r, r, .0018), blue, (x + dx * c - (dy + side) * s, y + dx * s + (dy + side) * c, .0045))


class Cap:
    """A flat cap: one knows him by it, also as a shadow."""

    def __init__(self, colour="#5a5148"):
        cloth = stage.plain("cap", colour, .9)
        self.parts = [stage.ball("cap", (.108, .128, .060), cloth), stage.ball("peak", (.080, .075, .012), cloth)]
        self.where = [V((0, .002, .122)), V((0, -.112, .092))]

    def follow(self, fig):
        big = 1.11
        for p, w, s in zip(self.parts, self.where, ((.108, .128, .060), (.080, .075, .012))):
            m = fig.D["head"].to_4x4()
            m.translation = fig.J["head"] + fig.D["head"] @ (w * big)
            p.matrix_world = m @ Matrix.Diagonal((*s, 1))


# ------------------------------------------------------------------ acting
def man(b, t, x=.30, yaw=-8, look=(-.3, -2.4, .9), turn=.55, eyes=None, R=None, L=None, face=None, chest=(16, -4, -2), head=(0, 0, 0), breath=4.6, wear=(), blink=True, pelvis=None):
    """He sits. R and L are hands from b.grip(...); R is the one on the left side of the picture."""
    p = sitting(b, x, yaw=yaw)
    p.update(pelvis=pelvis or (-10, yaw, -1), chest=chest, look=(V(look), turn), eyes=V(eyes if eyes is not None else look), head=head, breath=breath, face=face or {}, blink=blink)
    if R:
        p["handR"] = R
    if L:
        p["handL"] = L
    b.pose(p, t)
    for w in wear:
        w.follow(b)
    return p


def on_cat(b, cat, t, stroke=1.0, side="R", down=.0, lift=.0, x=.0):
    """His hand on her head, going gently to and fro."""
    c = cat.crown()
    s = math.sin(t * 2.3) * stroke
    way = 1 if side == "R" else -1
    return b.grip(side, c + V((.018 * way + .024 * s + x, -.012 - .006 * s, .004 - .010 * abs(s) - down + lift)), (-.93 * way, -.28, -.12 - .1 * s), (-.05 * way, .12, -1), curl=(.3, .30, .30, .33, .36))


def on_seat(b, x, side="R", y=-.12):
    way = 1 if side == "R" else -1
    return b.grip(side, (x, y, Z + .022), (-.75 * way, -.8, -.03), (0, 0, -1), curl=.14)


def in_lap(b, x, side="R"):
    way = 1 if side == "R" else -1
    return b.grip(side, (x, -.27, .625 * min(1, b.size + .02)), (-.25 * way, -1, -.1), (0, 0, -1), curl=.32)


__all__ = ["drift", "ease", "keys", "mix", "V", "Z", "M"]
