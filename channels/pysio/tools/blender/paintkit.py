"""Paint kit: everything that makes a 3D Blender scene look like an inked gouache comic page.

* MeshB      small mesh builder (boxes, tubes, lathes, balls, sheets) with metric UVs
* materials  flat paint in three tones with brushy edges, wood grain, plaid, knit, foliage
* ink        two extra render passes (InkID, InkN) that the compositor turns into contour lines
* page       paper grain and the ragged painted border

No image file is loaded anywhere; textures are procedural or computed here with numpy.
"""
import math
import random

import bpy
import numpy as np
from mathutils import Matrix, Vector, noise

UP = Vector((0, 0, 1))


def lin(hexcol, a=1.0):
    h = hexcol.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, a)


# ------------------------------------------------------------------ meshes
class MeshB:
    """Collects geometry; every face knows its UV (u across, v along the grain), part and tint."""

    def __init__(self):
        self.v, self.f, self.uv, self.part, self.tint, self.smooth = [], [], [], [], [], []
        self.cur = 0
        self.curtint = 0.5

    def next(self, tint=None):
        self.cur += 1
        self.curtint = random.random() if tint is None else tint
        return self.cur

    def face(self, idx, uvs, smooth=False):
        self.f.append(idx)
        self.uv.extend(uvs)
        self.part.append(self.cur)
        self.tint.append(self.curtint)
        self.smooth.append(smooth)

    def box(self, size, mat=None, cuts=4, taper=0.0, new=True):
        """Box centred on the origin; the longest side is the grain direction."""
        if new:
            self.next()
        mat = mat or Matrix()
        ax = max(range(3), key=lambda i: size[i])
        o1, o2 = [i for i in range(3) if i != ax]
        L, A, B = size[ax], size[o1], size[o2]
        off = random.random() * 40
        base = len(self.v)
        n = cuts + 1
        for i in range(n + 1):
            t = i / n
            k = 1 - taper * t
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                p = [0, 0, 0]
                p[ax] = (t - .5) * L
                p[o1] = a * A / 2 * k
                p[o2] = b * B / 2 * k
                self.v.append(mat @ Vector(p))
        w = [A, B, A, B]
        for i in range(n):
            acc = off
            for s in range(4):
                a = base + i * 4 + s
                b = base + i * 4 + (s + 1) % 4
                v0, v1 = i / n * L + off, (i + 1) / n * L + off
                self.face([a, b, b + 4, a + 4],
                          [(acc, v0), (acc + w[s], v0), (acc + w[s], v1), (acc, v1)])
                acc += w[s]
        e = base + n * 4
        cap = [(off, off), (off + A, off), (off + A, off + B), (off, off + B)]
        self.face([base + 3, base + 2, base + 1, base], cap)
        self.face([e, e + 1, e + 2, e + 3], cap)

    def tube(self, pts, radii, sides=12, caps=True, squash=1.0, new=True, upv=None):
        if new:
            self.next()
        pts = [Vector(p) for p in pts]
        n = len(pts)
        if not hasattr(radii, "__len__"):
            radii = [radii] * n
        base, off, acc = len(self.v), random.random() * 40, 0
        rmean = sum(radii) / n
        prev = None
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
            if prev is None:
                ref = Vector(upv) if upv else (UP if abs(d.z) < .9 else Vector((1, 0, 0)))
                x = d.cross(ref).normalized()
            else:
                x = (prev - d * prev.dot(d)).normalized()
            prev = x
            y = x.cross(d)
            for s in range(sides):
                a = 2 * math.pi * s / sides
                self.v.append(p + x * math.cos(a) * radii[i] + y * math.sin(a) * radii[i] * squash)
        for i in range(n - 1):
            ln = (pts[i + 1] - pts[i]).length
            for s in range(sides):
                a, b = base + i * sides + s, base + i * sides + (s + 1) % sides
                r = rmean * 2 * math.pi / sides
                u0, u1 = s * r + off, (s + 1) * r + off
                self.face([a, b, b + sides, a + sides],
                          [(u0, acc), (u1, acc), (u1, acc + ln), (u0, acc + ln)], True)
            acc += ln
        if caps:
            e = base + (n - 1) * sides
            uvc = [(off + math.cos(6.283 * s / sides) * radii[0], math.sin(6.283 * s / sides) * radii[0])
                   for s in range(sides)]
            self.face(list(range(base + sides - 1, base - 1, -1)), uvc)
            self.face(list(range(e, e + sides)), uvc)

    def lathe(self, prof, seg=32, mat=None, new=True, fn=None, close=False):
        """prof: list of (radius, z). fn(angle, i, vec) may bend the surface."""
        if new:
            self.next()
        mat = mat or Matrix()
        base, m = len(self.v), len(prof)
        for i, (r, z) in enumerate(prof):
            for s in range(seg):
                a = 2 * math.pi * s / seg
                p = Vector((r * math.cos(a), r * math.sin(a), z))
                self.v.append(mat @ (fn(a, i, p) if fn else p))
        for i in range(m if close else m - 1):
            j = (i + 1) % m
            for s in range(seg):
                t = (s + 1) % seg
                self.face([base + i * seg + s, base + i * seg + t, base + j * seg + t, base + j * seg + s],
                          [(s / seg, i / m), ((s + 1) / seg, i / m),
                           ((s + 1) / seg, (i + 1) / m), (s / seg, (i + 1) / m)], True)

    def ball(self, c, r, seg=24, rings=14, mat=None, new=True, fn=None):
        r = r if hasattr(r, "__len__") else (r, r, r)
        prof = [(math.sin(math.pi * i / rings) + 1e-5, -math.cos(math.pi * i / rings))
                for i in range(rings + 1)]
        M = Matrix.Translation(Vector(c)) @ (mat or Matrix()) @ Matrix.Diagonal((*r, 1))
        self.lathe(prof, seg, M, new, fn)

    def sheet(self, fn, nu, nv, uvfn=None, keep=None, new=True, smooth=True):
        """Grid surface; fn(i/nu, j/nv) -> point. keep(point) may drop faces (holes)."""
        if new:
            self.next()
        base = len(self.v)
        P = [[Vector(fn(i / nu, j / nv)) for i in range(nu + 1)] for j in range(nv + 1)]
        for row in P:
            self.v.extend(row)
        uvfn = uvfn or (lambda a, b: (a, b))
        for j in range(nv):
            for i in range(nu):
                if keep and not keep((P[j][i] + P[j + 1][i + 1]) / 2):
                    continue
                a = base + j * (nu + 1) + i
                self.face([a, a + 1, a + nu + 2, a + nu + 1],
                          [uvfn(i / nu, j / nv), uvfn((i + 1) / nu, j / nv),
                           uvfn((i + 1) / nu, (j + 1) / nv), uvfn(i / nu, (j + 1) / nv)], smooth)

    def blade(self, p, d, side, w):
        """One pine needle: a slim triangle."""
        b = len(self.v)
        self.v += [p - side * w, p + side * w, p + d]
        self.face([b, b + 1, b + 2], [(0, 0), (1, 0), (.5, 1)])

    def build(self, name, mat, wobble=0.0, parent=None):
        vs = self.v
        if wobble:
            vs = [p + noise.noise_vector(p * 1.7) * wobble for p in vs]
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(p) for p in vs], [], self.f)
        uv = me.uv_layers.new(name="UVMap")
        uv.data.foreach_set("uv", np.array(self.uv, dtype=np.float32).ravel())
        for key, data in (("part", self.part), ("tint", self.tint)):
            at = me.attributes.new(key, "FLOAT", "FACE")
            at.data.foreach_set("value", np.array(data, dtype=np.float32))
        me.polygons.foreach_set("use_smooth", self.smooth)
        me.materials.append(mat)
        me.update()
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        if parent:
            ob.parent = parent
        return ob


# ------------------------------------------------------------------ materials
class Nodes:
    """Tiny helper so that shader maths reads like maths."""

    def __init__(self, tree):
        self.t = tree
        tree.nodes.clear()

    def n(self, kind, **props):
        nd = self.t.nodes.new(kind)
        for k, v in props.items():
            setattr(nd, k, v)
        return nd

    def set(self, sock, val):
        if isinstance(val, bpy.types.NodeSocket):
            self.t.links.new(val, sock)
        else:
            sock.default_value = val

    def m(self, op, a, b=0.0, c=0.0, clamp=False):
        nd = self.n("ShaderNodeMath", operation=op, use_clamp=clamp)
        for s, v in zip(nd.inputs, (a, b, c)):
            self.set(s, v)
        return nd.outputs[0]

    def vm(self, op, a, b=(0, 0, 0)):
        nd = self.n("ShaderNodeVectorMath", operation=op)
        self.set(nd.inputs[0], a)
        self.set(nd.inputs[1], b)
        return nd.outputs[1] if op in ("LENGTH", "DISTANCE", "DOT_PRODUCT") else nd.outputs[0]

    def scale(self, a, f):
        nd = self.n("ShaderNodeVectorMath", operation="SCALE")
        self.set(nd.inputs[0], a)
        self.set(nd.inputs["Scale"], f)
        return nd.outputs[0]

    def step(self, x, lo, hi):
        nd = self.n("ShaderNodeMapRange", interpolation_type="SMOOTHSTEP")
        for s, v in zip(nd.inputs, (x, lo, hi, 0.0, 1.0)):
            self.set(s, v)
        return nd.outputs[0]

    def mix(self, f, a, b, blend="MIX"):
        nd = self.n("ShaderNodeMix", data_type="RGBA", blend_type=blend)
        self.set(nd.inputs[0], f)
        self.set(nd.inputs[6], a)
        self.set(nd.inputs[7], b)
        return nd.outputs[2]

    def noise(self, vec, scale=1.0, detail=2.0):
        nd = self.n("ShaderNodeTexNoise")
        self.set(nd.inputs["Vector"], vec)
        nd.inputs["Scale"].default_value = scale
        nd.inputs["Detail"].default_value = detail
        return nd.outputs[0]

    def white(self, vec):
        nd = self.n("ShaderNodeTexWhiteNoise", noise_dimensions="3D")
        self.set(nd.inputs[0], vec)
        return nd.outputs[0]

    def comb(self, x=0.0, y=0.0, z=0.0):
        nd = self.n("ShaderNodeCombineXYZ")
        for s, v in zip(nd.inputs, (x, y, z)):
            self.set(s, v)
        return nd.outputs[0]

    def sep(self, v):
        nd = self.n("ShaderNodeSeparateXYZ")
        self.set(nd.inputs[0], v)
        return nd.outputs

    def attr(self, name):
        return self.n("ShaderNodeAttribute", attribute_name=name).outputs["Fac"]


GLOWS = []          # (world position, radius, strength) of warm lantern halos, used by every material


class Paint:
    """One painted material: colour -> three tones -> emission, plus the two ink passes."""

    def __init__(self, name):
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.k = k = Nodes(self.mat.node_tree)
        self.tc = k.n("ShaderNodeTexCoord")
        self.obj = self.tc.outputs["Object"]
        self.uv = self.tc.outputs["UV"]
        self.geo = k.n("ShaderNodeNewGeometry")
        self.pos = self.geo.outputs["Position"]
        self.part = k.attr("part")
        self.tint = k.attr("tint")
        self.fine = 0.0

    def finish(self, base, shadow, light, soft=0.10, lo=0.16, hi=0.70, ink=1.0, crease=1.0,
               glow=1.0, mottle=0.12, lit=True, coords=None, contour=1.0, hero=False):
        k = self.k
        coords = coords or self.obj
        if lit:
            d = k.n("ShaderNodeBsdfDiffuse")
            d.inputs["Color"].default_value = (1, 1, 1, 1)
            s2 = k.n("ShaderNodeShaderToRGB")
            k.t.links.new(d.outputs[0], s2.inputs[0])
            bw = k.n("ShaderNodeRGBToBW")
            k.t.links.new(s2.outputs[0], bw.inputs[0])
            brush = k.m("MULTIPLY", k.m("SUBTRACT", k.noise(coords, 7.0, 3), .5), .22)
            lum = k.m("ADD", bw.outputs[0], brush)
            c = k.mix(k.step(lum, lo - soft, lo + soft), shadow, base)
            c = k.mix(k.m("MULTIPLY", k.step(lum, hi - .12, hi + .12), .85), c, light)
        else:
            c = base
        # watercolour pooling: slow light/dark clouds inside every wash
        if mottle:
            v = k.m("ADD", 1.0 - mottle, k.m("MULTIPLY", k.noise(coords, 2.3, 4), 2 * mottle))
            c = k.mix(1.0, c, k.comb(v, v, v), "MULTIPLY")
        for p, r, s in GLOWS if glow else []:
            g = k.m("SUBTRACT", 1.0, k.m("DIVIDE", k.vm("DISTANCE", self.pos, tuple(p)), r), clamp=True)
            c = k.mix(k.m("MULTIPLY", k.m("MULTIPLY", g, g), s * glow), c, lin("#FFD98A"))
        em = k.n("ShaderNodeEmission")
        k.set(em.inputs[0], c)
        out = k.n("ShaderNodeOutputMaterial")
        k.t.links.new(em.outputs[0], out.inputs[0])
        rnd = k.n("ShaderNodeObjectInfo").outputs["Random"]
        idv = k.comb(k.m("MULTIPLY", rnd, 97.0), k.m("MULTIPLY", self.part, 1.37), 0.0)
        a = k.white(idv)
        b = k.white(k.vm("ADD", idv, (11.3, 5.1, 2.0)))
        if hero:        # the hero never loses a contour: hand-picked ids, far from everything in the set
            oc = k.sep(k.n("ShaderNodeObjectInfo").outputs["Color"])
            a = k.m("ADD", oc[0], k.m("MULTIPLY", k.white(k.comb(self.part, .5, .5)), .5))
            b = oc[1]
        aov = k.n("ShaderNodeOutputAOV", aov_name="InkID")
        k.set(aov.inputs[0], k.comb(k.m("MULTIPLY", a, ink), k.m("MULTIPLY", b, ink), self.fine))
        aon = k.n("ShaderNodeOutputAOV", aov_name="InkN")
        k.set(aon.inputs[0], k.scale(self.geo.outputs["Normal"], crease))
        aow = k.n("ShaderNodeOutputAOV", aov_name="InkW")
        aow.inputs[1].default_value = contour
        return self.mat


def flat(name, base, shadow, light=None, **kw):
    return Paint(name).finish(lin(base), lin(shadow), lin(light or base), **kw)


def wood(name, base, dark, light, plank=0.0, length=0.0, grain=1.0, fine=1.0, **kw):
    """Wood with ink grain. plank/length > 0 cuts the surface into boards (UV metres)."""
    p = Paint(name)
    k = p.k
    u, v, _ = k.sep(p.uv)
    cell = 0.0
    if plank:
        wob = k.m("MULTIPLY", k.m("SUBTRACT", k.noise(k.comb(u, v, 0.0), .9, 1), .5), plank * .35)
        cell = k.m("FLOOR", k.m("DIVIDE", k.m("ADD", u, wob), plank))
        if length:
            shift = k.m("MULTIPLY", k.white(k.comb(cell, 3.3, 0.0)), 7.0)
            row = k.m("FLOOR", k.m("ADD", k.m("DIVIDE", v, length), shift))
            cell = k.m("ADD", cell, k.m("MULTIPLY", row, 17.0))
    hsh = k.white(k.comb(cell, p.part, 1.7))
    if plank:
        p.fine = k.m("MULTIPLY", hsh, fine)
    # contour lines of a stretched noise field look like drawn wood grain, knots included
    gv = k.comb(k.m("MULTIPLY", u, 5.5), k.m("MULTIPLY", v, .55), k.m("MULTIPLY", hsh, 60.0))
    fr = k.m("FRACT", k.m("MULTIPLY", k.noise(gv, 1.0, 1.0), 13.0))
    line = k.m("SUBTRACT", 1.0, k.step(k.m("ABSOLUTE", k.m("SUBTRACT", fr, .5)), .03, .13))
    gap = k.step(k.noise(k.comb(k.m("MULTIPLY", u, 6.0), k.m("MULTIPLY", v, 1.6), hsh), 1.0, 2), .40, .52)
    line = k.m("MULTIPLY", line, k.m("MULTIPLY", gap, .85 * grain))
    streak = k.noise(k.comb(k.m("MULTIPLY", u, 13.0), k.m("MULTIPLY", v, .7), k.m("MULTIPLY", hsh, 30.0)), 1.0, 3)
    tone = k.m("ADD", k.m("MULTIPLY", hsh, .42), k.m("MULTIPLY", k.step(streak, .38, .68), .6), clamp=True)
    b = k.mix(tone, lin(base), lin(light))
    b = k.mix(k.m("MULTIPLY", k.step(streak, .56, .72), .30), b, lin(dark))
    b = k.mix(line, b, lin("#4A2C18"))
    sh = k.mix(line, lin(dark), lin("#3A2214"))
    hl = k.mix(.32, b, lin("#F2C27C"))
    kw.setdefault("coords", p.pos)
    return p.finish(b, sh, hl, **kw)


# ------------------------------------------------------------------ page + ink
def np_noise(h, w, cell, seed, octaves=4):
    """Smooth value noise in 0..1 (numpy only)."""
    rng = np.random.default_rng(seed)
    out, amp, tot = np.zeros((h, w)), 1.0, 0.0
    for _ in range(octaves):
        gh, gw = max(2, int(h / cell)) + 3, max(2, int(w / cell)) + 3
        g = rng.random((gh, gw))
        y, x = np.arange(h) / cell, np.arange(w) / cell
        yi, xi = y.astype(int), x.astype(int)
        fy, fx = y - yi, x - xi
        fy, fx = (fy * fy * (3 - 2 * fy))[:, None], (fx * fx * (3 - 2 * fx))[None]
        a, b = g[yi][:, xi], g[yi][:, xi + 1]
        c, d = g[yi + 1][:, xi], g[yi + 1][:, xi + 1]
        out += amp * ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy)
        tot += amp
        amp *= .5
        cell = max(cell / 2, 1)
    return out / tot


def np_image(name, rgba):
    h, w = rgba.shape[:2]
    im = bpy.data.images.new(name, w, h, alpha=True, float_buffer=True)
    im.colorspace_settings.name = "Non-Color"
    im.pixels.foreach_set(rgba[::-1].astype(np.float32).ravel())
    im.update()
    im.pack()
    return im


def page_images(w, h):
    s = w / 1920
    Y, X = np.mgrid[0:h, 0:w] / s
    W, H = 1920, 1080
    # ragged brush edge: the noise is stretched along the direction of the brush stroke
    sideways = .6 * np.repeat(np_noise(h, w // 8 + 2, 30 * s, 3, 4), 8, axis=1)[:, :w] + .4 * np_noise(h, w, 38 * s, 8, 4)
    upright = .6 * np.repeat(np_noise(h // 8 + 2, w, 34 * s, 4, 4), 8, axis=0)[:h, :] + .4 * np_noise(h, w, 38 * s, 9, 4)
    slow = np_noise(h, w, 210 * s, 5, 3)
    fine = np_noise(h, w, 9 * s, 6, 3)
    dx = np.minimum(X, W - X) - 34 - 62 * (sideways - .35) - 46 * (slow - .5) - 7 * (fine - .5)
    dy = np.minimum(Y, H - Y) - 24 - 40 * (upright - .35) - 34 * (slow - .5) - 10 * (fine - .5)
    cr = 95.0
    d = np.where((dx < cr) & (dy < cr),
                 cr - np.hypot(np.maximum(cr - dx, 0), np.maximum(cr - dy, 0)), np.minimum(dx, dy))
    wet = np.clip((d + 1.5) / 4, 0, 1)
    body = np.clip((d - 14 * fine - 3) / 5, 0, 1)
    inner = np.clip((d - 12 - 22 * (sideways + upright - .8)) / 16, 0, 1)
    mask = body * (.45 + .55 * inner)
    grain = .5 * np_noise(h, w, 3 * s, 11, 2) + .5 * np_noise(h, w, 7 * s, 12, 3)
    grain = 1 + (grain - .5) * .15
    wx, wy = np_noise(h, w, 46 * s, 21, 2) - .5, np_noise(h, w, 46 * s, 22, 2) - .5
    weight = np_noise(h, w, 60 * s, 31, 3)
    one = np.ones((h, w))
    return (np_image("page_mask", np.stack([mask, grain, weight, one], -1)),
            np_image("page_wobble", np.stack([wx, wy, wet * (.35 + .5 * slow), one], -1)))


def setup_compositor(scene, w, h, border=True):
    vl = scene.view_layers[0]
    for nm, ty in (("InkID", "COLOR"), ("InkN", "COLOR"), ("InkW", "VALUE")):
        a = vl.aovs.add()
        a.name, a.type = nm, ty
    scene.use_nodes = True
    t = scene.node_tree
    t.nodes.clear()
    L = t.links.new
    s = w / 1920
    maskim, wobim = page_images(w, h)

    def nd(kind, **kw):
        x = t.nodes.new(kind)
        for a, b in kw.items():
            setattr(x, a, b)
        return x

    def mth(op, a, b=0.0, clamp=False):
        x = nd("CompositorNodeMath", operation=op, use_clamp=clamp)
        for so, v in zip(x.inputs, (a, b)):
            if isinstance(v, bpy.types.NodeSocket):
                L(v, so)
            else:
                so.default_value = v
        return x.outputs[0]

    def sep(sock):
        x = nd("CompositorNodeSeparateColor")
        L(sock, x.inputs[0])
        return x.outputs

    def edges(sock, r, chans):
        """Largest difference across a small distance r, in four directions."""
        best = None
        for dx, dy in ((1, 0), (0, 1), (.7, .7), (.7, -.7)):
            two = []
            for sg in (-1, 1):
                tr = nd("CompositorNodeTranslate")
                if hasattr(tr, "interpolation"):
                    tr.interpolation = "BILINEAR"
                L(sock, tr.inputs[0])
                tr.inputs[1].default_value = dx * sg * r
                tr.inputs[2].default_value = dy * sg * r
                two.append(sep(tr.outputs[0]))
            for c in chans:
                e = mth("ABSOLUTE", mth("SUBTRACT", two[0][c], two[1][c]))
                best = e if best is None else mth("MAXIMUM", best, e)
        return best

    rl = nd("CompositorNodeRLayers")
    mask, grain, weight, _ = sep(nd("CompositorNodeImage", image=maskim).outputs[0])
    # contour (objects), board joints, and corners of furniture: three line weights
    big = edges(rl.outputs["InkID"], 1.55 * s, (0, 1))
    thin = edges(rl.outputs["InkID"], .85 * s, (2,))
    crease = edges(rl.outputs["InkN"], .95 * s, (0, 1, 2))
    # soft things (needles, wool) get a lighter contour: take the weakest weight close by
    er = nd("CompositorNodeDilateErode")
    er.mode = "DISTANCE"
    if "Size" in er.inputs:
        er.inputs["Size"].default_value = -max(1, round(2 * s))
    else:
        er.distance = -max(1, round(2 * s))
    L(rl.outputs["InkW"], er.inputs[0])
    th = mth("SUBTRACT", mth("MULTIPLY", weight, .16), .02)
    big = mth("MULTIPLY", mth("MULTIPLY", mth("SUBTRACT", big, th), 9.0, True), er.outputs[0])
    thin = mth("MULTIPLY", mth("MULTIPLY", mth("SUBTRACT", thin, .05), 7.0, True), .72)
    crease = mth("MULTIPLY", mth("MULTIPLY", mth("SUBTRACT", crease, .42), 3.0, True), .85)
    ink = mth("MAXIMUM", big, mth("MAXIMUM", thin, crease))
    col = rl.outputs["Image"]
    kw = nd("CompositorNodeKuwahara", variation="CLASSIC")
    L(col, kw.inputs[0])
    kw.inputs["Size"].default_value = max(1, round(3 * s))
    soft = nd("CompositorNodeMixRGB")
    soft.inputs[0].default_value = .6
    L(col, soft.inputs[1])
    L(kw.outputs[0], soft.inputs[2])
    mx = nd("CompositorNodeMixRGB")
    L(ink, mx.inputs[0])
    L(soft.outputs[0], mx.inputs[1])
    mx.inputs[2].default_value = lin("#2B2118")
    # a hand is never perfectly straight: shift the finished drawing by a pixel or two
    ws = sep(nd("CompositorNodeImage", image=wobim).outputs[0])
    cb = nd("CompositorNodeCombineXYZ")
    L(mth("MULTIPLY", ws[0], 7.0 * s), cb.inputs[0])
    L(mth("MULTIPLY", ws[1], 7.0 * s), cb.inputs[1])
    dp = nd("CompositorNodeDisplace")
    L(mx.outputs[0], dp.inputs["Image"])
    L(cb.outputs[0], dp.inputs["Vector"])
    img = dp.outputs[0]
    if border:
        pb = nd("CompositorNodeMixRGB")
        L(mask, pb.inputs[0])
        wash = nd("CompositorNodeMixRGB")          # thin first wash that shows at the rim
        L(ws[2], wash.inputs[0])
        wash.inputs[1].default_value = lin("#F3E7C9")
        wash.inputs[2].default_value = lin("#C08A52")
        L(wash.outputs[0], pb.inputs[1])
        L(img, pb.inputs[2])
        img = pb.outputs[0]
    cg = nd("CompositorNodeCombineColor")
    for i in range(3):
        L(grain, cg.inputs[i])
    mul = nd("CompositorNodeMixRGB", blend_type="MULTIPLY")
    mul.inputs[0].default_value = 1
    L(img, mul.inputs[1])
    L(cg.outputs[0], mul.inputs[2])
    out = nd("CompositorNodeComposite")
    L(mul.outputs[0], out.inputs[0])


def setup_render(scene, w=1920, h=1080, samples=24, fps=24):
    r = scene.render
    r.engine = "BLENDER_EEVEE_NEXT"
    r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
    r.fps = fps
    r.filter_size = 1.1
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGB"
    r.image_settings.compression = 20
    r.compositor_device = "GPU"
    r.compositor_precision = "FULL"
    e = scene.eevee
    e.taa_render_samples = samples
    e.use_raytracing = False
    e.use_shadows = True
    e.shadow_ray_count = 1
    e.shadow_step_count = 4
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    wd = scene.world or bpy.data.worlds.new("World")
    scene.world = wd
    wd.use_nodes = True
    bg = wd.node_tree.nodes["Background"]
    bg.inputs[0].default_value = lin("#F3E7C9")
    bg.inputs[1].default_value = 0.0
