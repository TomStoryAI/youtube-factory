"""Paper kit: cut-out figures on one real sheet that folds. Used by Unfolded Wrong and Paper Mishap.

Everything is drawn flat, in the coordinates in which the viewer sees it. A Page then carries the drawing onto the sheet
(front or back) and the folds bend sheet and figures together. animation.json of the channel says how many poses per second the
figures get (60 is smooth, 12 is stop motion); the camera always moves with every picture.

    sheet lies in X (right) / Y (up), Z points to the viewer; 1 unit is about 1 cm
    Node      a figure or a part of it: place, turn and size may be functions of time
    Fold      bends everything beyond a line; `closed` says how far (1 = folded over, 0 = flat)
    Page      where a drawing lies: which side of the sheet, which folds move it
    Film      collects all parts and renders them
"""
import argparse
import json
import math
import pathlib
import random
import shutil
import sys

import bpy
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

# Pictures and new poses per second. render.py passes on what animation.json of the channel says; fewer poses than pictures give
# the stop-motion look.
FPS, STEP = 60, 60
NERVOUS = 12          # changes per second of everything that shivers, whatever the number of poses
TAU = math.tau

INK, WHITE, CREAM = "#2b2a33", "#fbf7ee", "#f3e6cc"


# ================================================================== time
def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def ease(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def go(t, start, end):
    """0 before start, 1 after end, soft in between."""
    return ease((t - start) / max(1e-6, end - start))


def pop(t, start, length=0.45):
    """0 to 1 with a small overshoot."""
    x = clamp((t - start) / length)
    return 0.0 if x <= 0 else 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2


def keys(t, *table):
    """Soft way through (time, value) pairs; values may be tuples."""
    if t <= table[0][0]:
        return table[0][1]
    for (a, v), (b, w) in zip(table, table[1:]):
        if t < b:
            k = ease((t - a) / (b - a))
            return tuple(p + (q - p) * k for p, q in zip(v, w)) if isinstance(v, tuple) else v + (w - v) * k
    return table[-1][1]


def wave(t, period, size=1.0, phase=0.0):
    return size * math.sin(TAU * (t / period + phase))


def shiver(t, size, seed=0):
    """Small nervous movement, never the same twice. With many poses it runs softly from one place to the next instead of jumping."""
    k = int(t * NERVOUS + 0.01)
    here, there = (random.Random(n * 7919 + seed).random() * 2 - 1 for n in (k, k + 1))
    return size * (here if STEP <= NERVOUS else here + (there - here) * ease(t * NERVOUS - k))


def blink(t, seed=0, every=2.6):
    """1 = open, 0.1 = closed."""
    x = (t + seed * 0.77) % every
    return 0.1 if x < 0.13 else 1.0


# ================================================================== outlines
def circle(x, y, rx, ry=None, n=None, turn=0):
    ry = rx if ry is None else ry
    n = n or max(16, min(72, int(12 + 14 * max(rx, ry))))
    a = np.linspace(0, TAU, n, endpoint=False)
    p = np.stack([rx * np.cos(a), ry * np.sin(a)], 1)
    c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
    return p @ np.array([[c, s], [-s, c]]) + (x, y)


def rect(x0, y0, x1, y1, r=0.0):
    x0, x1, y0, y1 = min(x0, x1), max(x0, x1), min(y0, y1), max(y0, y1)
    r = min(r, (x1 - x0) / 2 - 1e-3, (y1 - y0) / 2 - 1e-3)
    if r <= 0.005:
        return np.array([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], float)
    out = []
    for cx, cy, a0 in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)):
        for k in range(6):
            a = math.radians(a0 + 18 * k)
            out.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return np.array(out)


def poly(*points):
    return np.array(points, float)


def blob(*points, n=8):
    """Closed soft outline through the points (Catmull-Rom)."""
    p = np.array(points, float)
    out = []
    m = len(p)
    for i in range(m):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % m], p[(i + 2) % m]
        for k in range(n):
            t = k / n
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out)


def curve(*points, n=8):
    """Open soft line through the points."""
    p = np.array(points, float)
    if len(p) < 3:
        return p
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]
        for k in range(n):
            t = k / n
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    out.append(p[-1])
    return np.array(out)


def line(points, w=0.12, w2=None):
    """A strip along the points, w wide at the start and w2 at the end, with round ends."""
    p = np.array(points, float)
    w2 = w if w2 is None else w2
    d = np.gradient(p, axis=0)
    d /= np.maximum(1e-9, np.linalg.norm(d, axis=1))[:, None]
    nrm = np.stack([-d[:, 1], d[:, 0]], 1)
    ws = np.linspace(w, w2, len(p))[:, None] / 2
    left, right = p + nrm * ws, p - nrm * ws

    def cap(c, direction, r):
        a0 = math.atan2(direction[1], direction[0])
        return [(c[0] + r * math.cos(a0 + a), c[1] + r * math.sin(a0 + a)) for a in np.linspace(-math.pi / 2, math.pi / 2, 7)[1:-1]]

    return np.array([*right, *cap(p[-1], d[-1], w2 / 2), *left[::-1], *cap(p[0], -d[0], w / 2)])


def star(x, y, r, r2, n=5, turn=90):
    return np.array([(x + (r if k % 2 == 0 else r2) * math.cos(math.radians(turn) + math.pi * k / n),
                      y + (r if k % 2 == 0 else r2) * math.sin(math.radians(turn) + math.pi * k / n)) for k in range(2 * n)])


def scallop(x0, x1, y, h, n, base):
    """Edge of waves (wool, water, grass) from x0 to x1 with a flat underside at `base`."""
    out = [(x1, base), (x1, y)]
    w = (x1 - x0) / n
    for i in range(n - 1, -1, -1):
        for a in np.linspace(0, math.pi, 7)[1:]:
            out.append((x0 + w * (i + 0.5) + w / 2 * math.cos(a), y + h * math.sin(a)))
    out.append((x0, base))
    return np.array(out)


def fluffy(x, y, rx, ry, n=11, bump=0.24):
    """Cloud or wool outline."""
    out = []
    for i in range(n):
        a0, a1 = TAU * i / n, TAU * (i + 1) / n
        for k in range(6):
            a = a0 + (a1 - a0) * k / 6
            r = 1 + bump * math.sin(math.pi * k / 6)
            out.append((x + rx * r * math.cos(a), y + ry * r * math.sin(a)))
    return np.array(out)


# ================================================================== folds and pages
class Fold:
    """Bends everything beyond `at` on the given axis (0 = x, 1 = y); side 1 = towards plus, -1 = towards minus."""

    def __init__(self, axis, at, side, length, radius, closed, lag=0.35):
        self.axis, self.at, self.side, self.length, self.radius, self.closed, self.lag = axis, at, side, length, radius, closed, lag
        self.strip = math.pi * radius

    def bend(self, p, t):
        u = self.side * (p[:, self.axis] - self.at)
        on = u > 0
        if not on.any() or (self.closed(t) <= 0 and self.closed(t - self.lag) <= 0):
            return p
        full = self.length + self.strip
        s = np.linspace(0, full * 1.02, 500)
        # The free edge comes later than the fold, so the paper bends on its way.
        c = np.array([self.closed(t - self.lag * x) for x in np.linspace(0, 1, 40)])
        angle = math.pi * np.interp(s / full, np.linspace(0, 1, 40), c) * np.clip(s / self.strip, 0, 1)
        ds = s[1]
        along = np.concatenate([[0], np.cumsum(np.cos((angle[1:] + angle[:-1]) / 2)) * ds])
        up = np.concatenate([[0], np.cumsum(np.sin((angle[1:] + angle[:-1]) / 2)) * ds])
        q, z, v = p.copy(), p[:, 2], u[on]
        a = np.interp(v, s, angle)
        q[on, self.axis] = self.at + self.side * (np.interp(v, s, along) - z[on] * np.sin(a))
        q[on, 2] = np.interp(v, s, up) + z[on] * np.cos(a)
        return q

    def back(self, x):
        """Place on the flat sheet of something seen at x while this fold is closed."""
        return 2 * self.at + self.side * self.strip - x


class Page:
    """folds: from the inner to the outer one. over: the closed fold on whose back the drawing is seen.
    crop: x0, y0, x1, y1, nothing is drawn beyond."""

    def __init__(self, folds=(), over=None, lift=None, base=0.0, crop=None):
        self.folds, self.over, self.base, self.crop = list(folds), over, base, crop
        self.lift = lift or (lambda t: 1.0)

    def place(self, p, t):
        q = p.copy()
        k = max(0.05, self.lift(t))
        q[:, 2] = 0.012 + self.base + q[:, 2] * k
        if self.crop:
            q[:, 0], q[:, 1] = np.clip(q[:, 0], self.crop[0], self.crop[2]), np.clip(q[:, 1], self.crop[1], self.crop[3])
        if self.over:
            q[:, self.over.axis] = self.over.back(q[:, self.over.axis])
            q[:, 2] = -SHEET - q[:, 2]
        for f in self.folds:
            q = f.bend(q, t)
        return q


SHEET = 0.02         # thickness of the big sheet


# ================================================================== figures
def _value(v, t):
    return v(t) if callable(v) else v


class Node:
    """at, rot (degrees), size (number or pair), z and show may be numbers or functions of time.

    `spin` turns a part around its own upright axis like a door (degrees, 0 = flat). `depth` scales the height over the
    page (a small copy of a whole stage), `clock` gives the figure its own time (a copy that stands still)."""

    def __init__(self, film, page, parent=None, at=(0, 0), rot=0, size=1, z=0.0, show=True, spin=None, depth=1.0, clock=None):
        self.film, self.page, self.parent = film, page, parent
        self.at, self.rot, self.size, self.z, self.show, self.spin = at, rot, size, z, show, spin
        self.depth, self.clock = depth, clock
        self.scale = depth * (parent.scale if parent else 1.0)

    def time(self, t):
        t = self.parent.time(t) if self.parent else t
        return self.clock(t) if self.clock else t

    def node(self, at=(0, 0), rot=0, size=1, z=0.0, show=True, spin=None, **more):
        return Node(self.film, self.page, self, at, rot, size, z, show, spin, **more)

    def visible(self, t):
        return bool(_value(self.show, self.time(t))) and (self.parent is None or self.parent.visible(t))

    def apply(self, p, now):
        t = self.time(now)
        size = _value(self.size, t)
        sx, sy = size if isinstance(size, (tuple, list)) else (size, size)
        a = math.radians(_value(self.rot, t))
        x, y = p[:, 0] * sx, p[:, 1] * sy
        z = p[:, 2] * self.depth
        if self.spin is not None:
            b = math.radians(_value(self.spin, t))
            x, z = x * math.cos(b) - z * math.sin(b), abs(sx) * p[:, 0] * math.sin(b) * (1 if sx > 0 else -1) + z * math.cos(b)
        dx, dy = _value(self.at, t)
        q = np.stack([x * math.cos(a) - y * math.sin(a) + dx, x * math.sin(a) + y * math.cos(a) + dy, z + _value(self.z, t)], 1)
        return self.parent.apply(q, now) if self.parent else q

    def cut(self, outline, colour, z=0.0, thick=0.05, holes=(), grid=None, show=None):
        """Cuts a piece of paper. z: how high it lies over the page."""
        node = self if show is None else self.node(show=show)
        self.film.add(node, outline, colour, z, thick, holes, grid)
        return self

    # ---------------- small things every figure needs
    def eye(self, x, y, r=0.32, look=(0, 0), z=0.2, white=WHITE, ink=INK, seed=0, pupil=0.5, lid=None):
        """Eye with a pupil; look = direction, a pair or a function of time."""
        e = self.node(at=(x, y), size=lambda t: (1, blink(t, seed) if lid is None else lid(t)), z=z)
        e.cut(circle(0, 0, r), white, 0)
        p = e.node(at=lambda t: tuple(r * (1 - pupil) * 0.9 * c for c in _value(look, t)))
        p.cut(circle(0, 0, r * pupil), ink, 0.05)
        p.cut(circle(r * 0.16, r * 0.18, r * 0.15, n=12), WHITE, 0.09, thick=0.03)
        return e

    def smile(self, x, y, w=0.6, bend=0.25, thick=0.09, z=0.2, colour=INK):
        return self.cut(line(curve((x - w / 2, y), (x, y - bend), (x + w / 2, y)), thick), colour, z)


# ================================================================== film
def rgb(colour):
    c = [int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def paper_material(name, edge=False, through=0.16):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, k = m.node_tree.nodes, m.node_tree.links
    out, b = n["Material Output"], n["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.92
    b.inputs["Specular IOR Level"].default_value = 0.12
    info = n.new("ShaderNodeObjectInfo")
    uv = n.new("ShaderNodeUVMap")
    fine, soft = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeTexNoise")
    fine.inputs["Scale"].default_value, fine.inputs["Detail"].default_value = 9, 5
    soft.inputs["Scale"].default_value, soft.inputs["Detail"].default_value = 1.1, 3
    stretch = n.new("ShaderNodeMapping")          # fibres lie mostly in one direction
    stretch.inputs["Scale"].default_value = (1, 2.6, 1)
    k.new(uv.outputs[0], stretch.inputs[0])
    k.new(stretch.outputs[0], fine.inputs["Vector"])
    k.new(uv.outputs[0], soft.inputs["Vector"])
    tone = n.new("ShaderNodeMapRange")
    tone.inputs["From Min"].default_value, tone.inputs["From Max"].default_value = 0.3, 0.7
    tone.inputs["To Min"].default_value, tone.inputs["To Max"].default_value = 0.90, 1.05
    both = n.new("ShaderNodeMath")
    both.operation = "MULTIPLY_ADD"
    both.inputs[1].default_value = 0.55
    half = n.new("ShaderNodeMath")
    half.operation, half.inputs[1].default_value = "MULTIPLY", 0.45
    k.new(soft.outputs[0], half.inputs[0])
    k.new(fine.outputs[0], both.inputs[0])
    k.new(half.outputs[0], both.inputs[2])
    k.new(both.outputs[0], tone.inputs["Value"])
    mix = n.new("ShaderNodeVectorMath")
    mix.operation = "SCALE"
    k.new(info.outputs["Color"], mix.inputs[0])
    k.new(tone.outputs[0], mix.inputs["Scale"])
    colour = mix.outputs[0]
    if edge:
        light = n.new("ShaderNodeMix")
        light.data_type = "RGBA"
        light.inputs["Factor"].default_value = 0.45
        light.inputs["B"].default_value = (0.95, 0.92, 0.85, 1)
        k.new(colour, light.inputs["A"])
        colour = light.outputs["Result"]
    k.new(colour, b.inputs["Base Color"])
    bump = n.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 0.22, 0.03
    k.new(fine.outputs[0], bump.inputs["Height"])
    deep = n.new("ShaderNodeMath")
    deep.operation, deep.inputs[1].default_value = "MULTIPLY", 0.03
    k.new(info.outputs["Alpha"], deep.inputs[0])
    k.new(deep.outputs[0], bump.inputs["Distance"])
    k.new(bump.outputs[0], b.inputs["Normal"])
    glow = n.new("ShaderNodeBsdfTranslucent")
    k.new(colour, glow.inputs["Color"])
    add = n.new("ShaderNodeMixShader")
    add.inputs[0].default_value = through
    k.new(b.outputs[0], add.inputs[1])
    k.new(glow.outputs[0], add.inputs[2])
    k.new(add.outputs[0], out.inputs["Surface"])
    return m


class Film:
    def __init__(self, length, camera, table="#7fb7b0", sun=(-0.55, 0.75, 1.5), warmth=(1.0, 0.95, 0.87), tilt=9, fov=24):
        """camera: function of time -> (x, y, width of the view), optionally also the height it looks at."""
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.length, self.camera, self.tilt, self.fov = length, camera, tilt, fov
        self.parts, self.count = [], 0
        self.lines = [[], []]                       # where folds are: the outlines get extra points there
        s = self.scene = bpy.context.scene
        self.top, self.side = paper_material("paper"), paper_material("edge", edge=True)
        lamp = bpy.data.lights.new("sun", "SUN")
        lamp.energy, lamp.angle, lamp.color = 3.4, math.radians(7), warmth
        o = bpy.data.objects.new("sun", lamp)
        o.rotation_euler = Vector(sun).to_track_quat("Z", "Y").to_euler()
        s.collection.objects.link(o)
        self.sun = o
        w = bpy.data.worlds.new("w")
        s.world = w
        w.use_nodes = True
        w.node_tree.nodes["Background"].inputs[0].default_value = (0.80, 0.86, 1.0, 1)
        w.node_tree.nodes["Background"].inputs[1].default_value = 0.62
        cam = bpy.data.cameras.new("cam")
        cam.sensor_fit, cam.angle, cam.clip_start, cam.clip_end = "HORIZONTAL", math.radians(fov), 0.5, 1000
        self.cam = bpy.data.objects.new("cam", cam)
        s.collection.objects.link(self.cam)
        s.camera = self.cam
        if table:
            ground = self.page(base=-0.24).cut(rect(-90, -90, 100, 100), table, 0, grid=0)
            self.ground = ground

    # ---------------- building
    def page(self, folds=(), over=None, lift=None, base=0.0, crop=None, **how):
        return Node(self, Page(folds, over, lift, base, crop), **how)

    def sheet(self, x0, y0, x1, y1, colour, folds, **how):
        """The big sheet itself; its upper side is at height 0."""
        for f in folds:
            self.lines[f.axis] += [f.at + f.side * f.strip * k / 8 for k in range(9)]
        page = Page(folds, base=-0.012 - SHEET)
        self.add(Node(self, page), rect(x0, y0, x1, y1), colour, 0, SHEET, (), 0.45, bottom=True)

    def divide(self, loop, step=0.4):
        """More points on long edges and where a fold crosses them, so that the edge bends together with the sheet."""
        out = []
        for a, b in zip(loop, np.roll(loop, -1, 0)):
            n = max(1, math.ceil(math.hypot(*(b - a)) / step))
            at = {k / n for k in range(n)}
            for axis in (0, 1):
                if abs(b[axis] - a[axis]) > 1e-6:
                    at |= {u for u in ((c - a[axis]) / (b[axis] - a[axis]) for c in self.lines[axis]) if 0.01 < u < 0.99}
            last = -1
            for u in sorted(at):
                if u - last > 0.004:
                    out.append(a + (b - a) * u)
                    last = u
        return np.array(out)

    def add(self, node, outline, colour, z, thick, holes=(), grid=None, bottom=False):
        outline = np.asarray(outline, float)
        size = outline.max(0) - outline.min(0)
        if grid is None:
            grid = (0.45 if any(self.lines) else 0.7) if max(size) > (0.8 if any(self.lines) else 1.4) else 0
        loops = [outline, *[np.asarray(h, float) for h in holes]]
        if any(self.lines):
            loops = [self.divide(q) for q in loops]
        points, edges = [], []
        for loop in loops:
            n = len(points)
            points += [Vector(p) for p in loop]
            edges += [(n + i, n + (i + 1) % len(loop)) for i in range(len(loop))]
        border = len(points)
        if grid:
            lo, hi = outline.min(0), outline.max(0)
            axes = []
            for a in (0, 1):
                v = list(np.arange(lo[a] + grid / 2, hi[a], grid))
                v += [c for c in self.lines[a] if lo[a] < c < hi[a]]
                axes.append(v)
            points += [Vector((x, y)) for x in axes[0] for y in axes[1]]
        verts, _, faces, orig, _, _ = delaunay_2d_cdt(points, edges, [], 1, 1e-6)
        flat = np.array([v[:] for v in verts])

        def inside(p):
            hit = False
            for loop in loops:
                a, b = loop, np.roll(loop, -1, 0)
                cross = (a[:, 1] > p[1]) != (b[:, 1] > p[1])
                with np.errstate(divide="ignore", invalid="ignore"):
                    x = a[:, 0] + (p[1] - a[:, 1]) / (b[:, 1] - a[:, 1]) * (b[:, 0] - a[:, 0])
                hit ^= bool(np.sum(cross & (p[0] < x)) % 2)
            return hit

        keep = [f for f in faces if inside(flat[list(f)].mean(0))]
        keep = [f if _turn(flat[list(f)]) > 0 else tuple(reversed(f)) for f in keep]
        # Open edges of the kept faces are the cut edge of the paper.
        seen = {}
        for f in keep:
            for i in range(len(f)):
                seen[(f[i], f[(i + 1) % len(f)])] = 1
        rim = [e for e in seen if (e[1], e[0]) not in seen]
        n = len(flat)
        # Upper side, underside and cut edge have their own points: the upper side is shaded soft, the edge stays sharp.
        high, low = np.column_stack([flat, np.full(n, z + thick)]), np.column_stack([flat, np.full(n, z)])
        allv = np.vstack([high, low, high, low])
        quads = [(b + 2 * n, a + 2 * n, a + 3 * n, b + 3 * n) for a, b in rim]
        under = [tuple(i + n for i in reversed(f)) for f in keep] if bottom else []
        mesh = bpy.data.meshes.new(f"p{self.count}")
        mesh.from_pydata(allv.tolist(), [], [tuple(int(i) for i in f) for f in (*keep, *quads, *under)])
        mesh.materials.append(self.top)
        mesh.materials.append(self.side)
        index = np.zeros(len(mesh.polygons), int)
        index[len(keep):len(keep) + len(quads)] = 1
        mesh.polygons.foreach_set("material_index", index)
        mesh.polygons.foreach_set("use_smooth", index == 0)
        uv = mesh.uv_layers.new(name="uv")
        loopv = np.empty(len(mesh.loops), int)
        mesh.loops.foreach_get("vertex_index", loopv)
        shift = random.Random(self.count).random() * 50
        co = allv[loopv][:, :2] + allv[loopv][:, 2:3] + shift
        uv.data.foreach_set("uv", co.astype(np.float32).ravel())
        o = bpy.data.objects.new(mesh.name, mesh)
        o.color = (*rgb(colour), node.scale)          # the shader needs the scale for the height of the fibres
        self.scene.collection.objects.link(o)
        self.parts.append((o, node, allv))
        self.count += 1

    # ---------------- one moment
    def pose(self, t):
        for o, node, flat in self.parts:
            show = node.visible(t)
            o.hide_render = not show
            if not show:
                continue
            p = node.page.place(node.apply(flat, t), t)
            # Mirrored figures would show the inside of the paper.
            o.data.vertices.foreach_set("co", p.astype(np.float32).ravel())
            o.data.update()

    def aim(self, t):
        x, y, width, z = (*self.camera(t), 0)[:4]
        far = width / 2 / math.tan(math.radians(self.fov) / 2)
        a = math.radians(self.tilt)
        self.cam.location = (x, y - far * math.sin(a), z + far * math.cos(a))
        self.cam.rotation_euler = (a, 0, 0)
        # A near limit close to the paper keeps thin layers apart.
        self.cam.data.clip_start, self.cam.data.clip_end = far * 0.45, far * 4 + 10

    # ---------------- rendering
    def main(self):
        global FPS, STEP
        ap = argparse.ArgumentParser()
        ap.add_argument("--out", required=True)
        ap.add_argument("--frames", default="")          # from:to, to not included
        ap.add_argument("--stills", default="")          # seconds, separated by commas
        ap.add_argument("--width", type=int, default=1080)
        ap.add_argument("--samples", type=int, default=32)
        ap.add_argument("--every", type=int, default=1)
        ap.add_argument("--fps", type=int, default=FPS)
        ap.add_argument("--poses", type=int, default=STEP)
        a = ap.parse_args(sys.argv[sys.argv.index("--") + 1:])
        FPS, STEP = a.fps, a.poses
        s, out = self.scene, pathlib.Path(a.out)
        out.mkdir(parents=True, exist_ok=True)
        s.render.engine = "BLENDER_EEVEE_NEXT"
        s.eevee.taa_render_samples = a.samples
        s.eevee.use_raytracing = False
        s.eevee.use_shadows = True
        s.eevee.shadow_ray_count, s.eevee.shadow_step_count = 2, 6
        s.eevee.fast_gi_method = "AMBIENT_OCCLUSION_ONLY"
        s.render.resolution_x, s.render.resolution_y = a.width, a.width * 16 // 9
        s.render.image_settings.file_format = "JPEG"
        s.render.image_settings.quality = 95
        s.view_settings.view_transform = "Standard"
        if a.stills:
            for t in (float(x) for x in a.stills.split(",")):
                self.pose(int(t * STEP + 1e-6) / STEP)
                self.aim(t)
                s.render.filepath = str(out / f"s_{t:06.2f}.jpg")
                bpy.ops.render.render(write_still=True)
            return
        total = round(self.length * FPS)
        first, last = (int(x) for x in a.frames.split(":")) if a.frames else (0, total)
        before = None
        for f in range(first, min(last, total), a.every):
            path = out / f"f_{f:04d}.jpg"
            moment = int(f / FPS * STEP + 1e-6)
            now = (moment, *(round(v, 4) for v in self.camera(f / FPS)))
            if path.exists():
                before = (now, path)
                continue
            if before and before[0] == now:
                shutil.copyfile(before[1], path)
                continue
            self.pose(moment / STEP)
            self.aim(f / FPS)
            part = out / f"part_{f:04d}.jpg"
            s.render.filepath = str(part)
            bpy.ops.render.render(write_still=True)
            part.replace(path)
            before = (now, path)
        print(json.dumps(dict(parts=self.count, frames=[first, last])))


def _turn(p):
    x, y = p[:, 0], p[:, 1]
    return float(np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y))
