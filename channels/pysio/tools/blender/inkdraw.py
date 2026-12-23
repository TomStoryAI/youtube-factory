"""Flat 2D drawing in Blender: brush ink lines and watercolour fills, no 3D shading.

Picture coordinates: x to the right, y down, like on paper (1 unit = 1 pixel at scale 1).
* fill()    a flat shape; washes with visible edges lie along its shadow side
* stroke()  a brush line that swells, thins out and is slightly rough
"""
import contextlib
import hashlib
import math
import random

import bpy
import numpy as np
from mathutils import Vector, noise
from mathutils.geometry import delaunay_2d_cdt

from paintkit import Nodes, lin

INK, BLUEINK = "#1E1814", "#1C3240"


class Fingerprint:
    """While it is on, nothing is built: everything that would be drawn goes into one number instead.

    Same number, same picture. That is how the renderer knows which pictures it already has.
    """

    def __init__(self):
        self.h = None

    def start(self):
        self.h = hashlib.sha1()

    def stop(self):
        h, self.h = self.h, None
        return h.hexdigest()[:20]

    def add(self, page, kind, pts, mat, *more):
        a = np.round(np.asarray([(p[0], p[1]) for p in pts] if not isinstance(pts, np.ndarray) else pts[:, :2], float), 2)
        spec = SPEC.get(mat.name if hasattr(mat, "name") else mat, mat)
        self.h.update(a.tobytes())
        self.h.update(repr((kind, np.round(page.T, 5).tolist(), page.s, page.at, round(page.z, 4), spec, more) + ((page.warped,) if page.warped else ())).encode())
        page.z += page.step


FINGER = Fingerprint()
SPEC = {}                               # how every paint was mixed
KEEP = {}                               # shapes already worked out; most of a figure is the same in every drawing


def kept(key, make):
    if key not in KEEP:
        if len(KEEP) > 6000:
            KEEP.clear()
        KEEP[key] = make()
    return KEEP[key]


def smooth(pts, closed=False, step=3.0):
    """Catmull-Rom curve through the points, evenly spaced."""
    q = np.array([p[:2] for p in pts], float)
    return kept(("smooth", q.tobytes(), closed, step), lambda: _smooth(q, closed, step)).copy()


def _smooth(pts, closed, step):
    p = [np.array(q[:2], float) for q in pts]
    n = len(p)
    out = []
    for i in range(n if closed else n - 1):
        if closed:
            a, b, c, d = p[i - 1], p[i], p[(i + 1) % n], p[(i + 2) % n]
        else:
            b, c = p[i], p[i + 1]
            a = p[i - 1] if i else 2 * b - c
            d = p[i + 2] if i + 2 < n else 2 * c - b
        k = max(2, int(np.linalg.norm(c - b) / step))
        for j in range(k):
            t = j / k
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed:
        out.append(p[-1])
    return np.array(out)


def ellipse(cx, cy, rx, ry, rot=0.0, n=40):
    a = np.linspace(0, 2 * math.pi, n, endpoint=False)
    x, y = rx * np.cos(a), ry * np.sin(a)
    c, s = math.cos(rot), math.sin(rot)
    return np.stack([cx + x * c - y * s, cy + x * s + y * c], -1)


def inside(poly, q):
    x, y = q[:, 0:1], q[:, 1:2]
    a, b = poly, np.roll(poly, -1, 0)
    cond = (a[:, 1] > y) != (b[:, 1] > y)
    with np.errstate(divide="ignore", invalid="ignore"):
        xi = (b[:, 0] - a[:, 0]) * (y - a[:, 1]) / (b[:, 1] - a[:, 1]) + a[:, 0]
    return (np.sum(cond & (x < xi), 1) % 2) == 1


def reach(poly, q, d):
    """Distance from each point to the outline, going in direction d (towards the shadow side)."""
    a, b = poly, np.roll(poly, -1, 0)
    e = b - a
    den = d[0] * e[:, 1] - d[1] * e[:, 0]
    den = np.where(np.abs(den) < 1e-9, 1e-9, den)
    w = a[None] - q[:, None]
    t = (w[..., 0] * e[:, 1] - w[..., 1] * e[:, 0]) / den
    u = (w[..., 0] * d[1] - w[..., 1] * d[0]) / den
    t = np.where((u >= 0) & (u <= 1) & (t > -1e-6), t, 1e6)
    return t.min(1)


class Page:
    """Collects a drawing; later calls lie on top of earlier ones."""

    def __init__(self, name, scale=1.0, at=(0, 0), seed=1):
        self.name, self.s, self.at, self.z = name, scale, at, 0.0
        self.first = 0.0
        self.step = .002                    # each stroke lies this much above the last one; a drawing with n strokes is n * step thick
        self.warp = self.warped = None      # bends everything that is drawn, see round()
        self.rng = random.Random(seed)
        self.T = np.array([[1.0, 0, 0], [0, 1.0, 0], [0, 0, 1.0]])

    def world(self, v):
        p = np.array([(q[0], q[1]) for q in v], float)
        if self.warp:
            p = self.warp(p)
        p = p @ self.T[:2, :2].T + self.T[:2, 2]
        return np.stack([(p[:, 0] * self.s + self.at[0]) / 100, -(p[:, 1] * self.s + self.at[1]) / 100, np.full(len(p), self.z)], -1)

    @contextlib.contextmanager
    def move(self, pivot, to=None, rot=0.0, scale=1.0, flip=False):
        """Everything drawn inside is turned about `pivot`, scaled, maybe mirrored, and set down at `to`."""
        to = pivot if to is None else to
        sx, sy = scale if isinstance(scale, tuple) else (scale, scale)
        c, s = math.cos(rot), math.sin(rot)
        A = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]]) @ np.diag([-sx if flip else sx, sy, 1])
        back, there = np.eye(3), np.eye(3)
        back[:2, 2], there[:2, 2] = (-pivot[0], -pivot[1]), to
        old, self.T = self.T, self.T @ there @ A @ back
        yield
        self.T = old

    @contextlib.contextmanager
    def round(self, middle, half, turn):
        """Everything drawn inside sticks to a ball that is turned to the right by `turn` (radians); what gets to the back is gone.

        middle(y), half(y): middle and half width of the ball at the height y.
        """
        def warp(p):
            c, r = middle(p[:, 1]), half(p[:, 1])
            a = np.clip(np.arcsin(np.clip((p[:, 0] - c) / r, -1, 1)) + turn, -math.pi / 2, math.pi / 2)
            return np.stack([c + r * np.sin(a), p[:, 1]], -1)
        old = self.warp, self.warped
        if abs(turn) > 1e-4:
            self.warp, self.warped = warp, round(turn, 4)
        yield
        self.warp, self.warped = old

    def _mesh(self, verts, faces, mat, attrs=None):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.world(verts), [], faces)
        co = me.attributes.new("paper", "FLOAT_VECTOR", "POINT")
        co.data.foreach_set("vector", np.array([(v[0], v[1], 0) for v in verts], np.float32).ravel())
        for k, v in (attrs or {}).items():
            me.attributes.new(k, "FLOAT", "POINT").data.foreach_set("value", np.asarray(v, np.float32))
        me.materials.append(mat)
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        self.z += self.step
        return ob

    def fill(self, poly, mat, shadow=(-.55, .83), grid=6.0):
        poly = np.asarray(poly, float)
        if FINGER.h:
            return FINGER.add(self, "fill", poly, mat, tuple(shadow), grid)
        v, f, far = kept(("fill", poly.tobytes(), tuple(shadow), grid), lambda: self._fill(poly, shadow, grid))
        return self._mesh(v, f, mat, {"reach": np.minimum(far, 400)})

    @staticmethod
    def _fill(poly, shadow, grid):
        lo, hi = poly.min(0), poly.max(0)
        gx, gy = np.meshgrid(np.arange(lo[0], hi[0], grid), np.arange(lo[1], hi[1], grid))
        q = np.stack([gx.ravel(), gy.ravel()], -1)
        q = q[inside(poly, q)]
        n = len(poly)
        co = [Vector(p) for p in np.vstack([poly, q])]
        v, _, f, *_ = delaunay_2d_cdt(co, [(i, (i + 1) % n) for i in range(n)], [], 1, 1e-5)
        v = np.array([tuple(p) for p in v])
        d = np.array(shadow) / math.hypot(*shadow)
        # points on the outline itself are measured a pixel further in, otherwise the edge turns patchy
        back = v - d * 1.2
        ok = inside(poly, back)
        far = np.where(ok, reach(poly, np.where(ok[:, None], back, v), d), reach(poly, v + d * 1.2, d))
        return v, f, far

    def stroke(self, pts, w, color=INK, ends=(.15, .15), closed=False, rough=.10, heavy=0.0, raw=False, alpha=1.0):
        """w: thickest width. ends: how thin the line starts and stops. heavy: thicker on the shadow side."""
        if FINGER.h:
            return FINGER.add(self, "stroke", pts, "ink", w, color, ends, closed, rough, heavy, raw, alpha, round(self.rng.random(), 6))
        c = np.asarray(pts, float) if raw else smooth(pts, closed, 2.5)
        if closed:
            c = np.vstack([c, c[:1]])
        n = len(c)
        d = np.gradient(c, axis=0)
        if closed:
            d[0] = d[-1] = c[1] - c[-2]
        d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9
        nr = np.stack([-d[:, 1], d[:, 0]], -1)
        ln = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
        t = ln / max(ln[-1], 1e-6)
        off = self.rng.random() * 500
        body = np.ones(n) if closed else ends[0] + (1 - ends[0]) * np.minimum(1, t / .22) ** .7
        if not closed:
            body = np.minimum(body, ends[1] + (1 - ends[1]) * np.minimum(1, (1 - t) / .22) ** .7)
        slow = np.array([noise.noise(Vector((x / 70 + off, 0, 0))) for x in ln])
        if closed:                      # meet the start with the same width
            k = np.minimum(1, (1 - t) / .1)
            slow = slow * k + slow[0] * (1 - k)
        body = body * (1 + .38 * slow) * (1 + heavy * np.clip(nr @ np.array([.55, -.83]), -1, 1))
        side = [np.array([noise.noise(Vector((x / 5.5 + off, 9 * j, 3))) for x in ln]) for j in (1, 2)]
        L = c + nr * (w / 2 * body * (1 + rough * 2 * side[0]))[:, None]
        Rr = c - nr * (w / 2 * body * (1 + rough * 2 * side[1]))[:, None]
        v = np.vstack([L, Rr])
        f = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]
        return self._mesh(v, f, self.ink(color, alpha))

    def ink(self, color, alpha=1.0):
        # one material per ink for the whole film, not one per drawing
        return bpy.data.materials.get(f"ink{color}{alpha}") or ink(color, alpha)


def _mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.surface_render_method = "BLENDED"
    k = Nodes(m.node_tree)
    at = k.n("ShaderNodeAttribute", attribute_name="paper").outputs["Vector"]
    return m, k, at


def _finish(m, k, color, alpha=1.0):
    em = k.n("ShaderNodeEmission")
    k.set(em.inputs[0], color)
    mix = k.n("ShaderNodeMixShader")
    k.set(mix.inputs[0], alpha)
    k.t.links.new(k.n("ShaderNodeBsdfTransparent").outputs[0], mix.inputs[1])
    k.t.links.new(em.outputs[0], mix.inputs[2])
    k.t.links.new(mix.outputs[0], k.n("ShaderNodeOutputMaterial").inputs[0])
    return m


def ink(color, alpha=1.0):
    """Ink with a little dry-brush life in it."""
    m, k, at = _mat(f"ink{color}{alpha}")
    m.use_fake_user = True
    n = k.noise(k.scale(at, .16), 1.0, 3)
    c = k.mix(k.m("MULTIPLY", k.step(n, .56, .74), .22), lin(color), lin("#6B5A4C"))
    return _finish(m, k, c, alpha)


def wash(name, base, layers, mottle=.05, light=None, size=1.0, pattern=None):
    """layers: (width in px along the shadow side, colour, strength), widest first."""
    SPEC[name] = repr((name, base, layers, mottle, light, size, pattern and pattern.__name__))
    m, k, at = _mat(name)
    r = k.attr("reach")
    slow = k.noise(k.scale(at, .016 / size), 1.0, 3)
    fine = k.noise(k.scale(at, .085 / size), 1.0, 3)
    c = lin(base)
    if light:
        c = k.mix(k.m("MULTIPLY", k.step(slow, .52, .60), .55), c, lin(light))
    if pattern:
        c = pattern(k, at, c)
    for i, (w, col, st) in enumerate(layers):
        jit = k.m("ADD", k.m("MULTIPLY", k.m("SUBTRACT", k.noise(k.vm("ADD", k.scale(at, .02 / size), (7.0 * i, 3.0, 0)), 1.0, 2), .5), w * 1.2),
                  k.m("MULTIPLY", k.m("SUBTRACT", fine, .5), 3.5 * size))
        e = k.m("ADD", r, jit)
        inside_ = k.m("SUBTRACT", 1.0, k.step(e, w - 1.6 * size, w + 1.6 * size))
        rim = k.m("SUBTRACT", 1.0, k.step(k.m("ABSOLUTE", k.m("SUBTRACT", e, w - 3.0 * size)), 0.0, 4.0 * size))   # pigment gathers at the edge
        f = k.m("MULTIPLY", inside_, k.m("ADD", st, k.m("MULTIPLY", rim, .10)))
        c = k.mix(k.m("MINIMUM", f, 1.0), c, lin(col))
    v = k.m("ADD", 1.0 - mottle, k.m("MULTIPLY", slow, 2 * mottle))
    v = k.m("MULTIPLY", v, k.m("ADD", .97, k.m("MULTIPLY", fine, .06)))
    return _finish(m, k, k.mix(1.0, c, k.comb(v, v, v), "MULTIPLY"))


def blob(name, color, strength, soft=.35):
    """Wet-in-wet patch (cheeks, ground shadow): fades towards its edge. Uses `reach` as nothing but a stencil."""
    SPEC[name] = repr((name, color, strength, soft))
    m, k, at = _mat(name)
    d = k.attr("edge")
    n = k.noise(k.scale(at, .03), 1.0, 3)
    a = k.step(k.m("ADD", d, k.m("MULTIPLY", k.m("SUBTRACT", n, .5), .45)), 0.0, soft)
    return _finish(m, k, lin(color), k.m("MULTIPLY", a, strength))


def patch(page, cx, cy, rx, ry, mat, rot=0.0):
    """Disc for a blob material; attribute edge runs from 0 (rim) to 1 (middle)."""
    if FINGER.h:
        return FINGER.add(page, "patch", [(cx, cy), (rx, ry)], mat, rot)
    v, f, e = [(cx, cy)], [], [1.0]
    rings, seg = 8, 48
    for r in range(1, rings + 1):
        for x, y in ellipse(cx, cy, rx * r / rings, ry * r / rings, rot, seg):
            v.append((x, y))
            e.append(1 - r / rings)
    for s in range(seg):
        f.append((0, 1 + s, 1 + (s + 1) % seg))
        for r in range(rings - 1):
            a, b = 1 + r * seg + s, 1 + r * seg + (s + 1) % seg
            f.append((a, a + seg, b + seg, b))
    return page._mesh(v, f, mat, {"edge": e})
