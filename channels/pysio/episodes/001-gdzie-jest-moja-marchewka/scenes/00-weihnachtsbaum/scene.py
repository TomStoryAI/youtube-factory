"""Scene 0 (script beat 01): the big Christmas tree in the dawn wood, one slow push up to the bedroom window.

blender -b --factory-startup -P scene_tree.py -- PLATEDIR OUTDIR baum n,n,n | first-last        (24 pictures per second)

mats(M), still(M), draw(t, M), LENGTH are the interface for the film. The camera is a real moving camera, so lines stay
crisp. Two scales of drawing: the wood and the tree in picture units, everything around the bedroom window in units of
the last picture (`NEAR`), so its lines are fine from far away and right close up.
"""
import contextlib
import math
import os
import random
import sys

import bpy
import numpy as np

import drawn_pysio as dp
import inkdraw as d
import poses as ps
import speech
from inkdraw import INK, Page, blob, ellipse, patch, smooth, wash
from paintkit import lin
from parts import Part

HOLD = 4.8                              # the title (tools/blender/title.py) over the whole tree; then the camera sets off
LENGTH = HOLD + 12.5
WIN = (960.0, 640.0)                    # middle of the bedroom window
START, ZOOM = .90, 7.6                 # camera at the beginning (star clear of the paper border) and at the end
NEAR = 1 / ZOOM                         # one unit of the last picture
PINEINK = "#14291D"                     # contour of the needles: softer than the ink of things
COOL = "#3E5266"                        # ink of things far away


# ------------------------------------------------------------------ helpers
class Sheet(Page):
    """A page that can put many strokes of one colour into one object."""
    bag = None

    def _mesh(self, verts, faces, mat, attrs=None):
        if self.bag is None or attrs:
            return super()._mesh(verts, faces, mat, attrs)
        v0, f0 = self.bag.setdefault(mat.name, ([], []))
        n = len(v0)
        # points are kept as they are; the turn of the page is applied now
        w = np.array([(q[0], q[1]) for q in verts], float) @ self.T[:2, :2].T + self.T[:2, 2]
        v0.extend(map(tuple, w))
        f0.extend(tuple(i + n for i in q) for q in faces)

    @contextlib.contextmanager
    def together(self):
        if self.bag is not None:
            yield
            return
        self.bag = {}
        yield
        bag, self.bag = self.bag, None
        old, self.T = self.T, np.eye(3)
        for name, (v, f) in bag.items():
            super()._mesh(v, f, bpy.data.materials[name])
        self.T = old


def sheet(name, z, layer=None):
    p = Sheet(name, 1)
    p.z = z
    p.layer = layer
    return p


def bez(a, c, b, s):
    s = np.asarray(s, float)[..., None]
    a, c, b = (np.array(q, float) for q in (a, c, b))
    return a * (1 - s) ** 2 + 2 * c * s * (1 - s) + b * s ** 2


# ------------------------------------------------------------------ colours
def _sky():
    m, k, at = d._mat("t_sky")
    x = k.n("ShaderNodeSeparateXYZ")
    k.t.links.new(at, x.inputs[0])
    y = x.outputs[1]
    wide = k.vm("MULTIPLY", at, (.0011, .0034, 0))
    n = k.noise(wide, 1.0, 4)
    n2 = k.noise(k.vm("ADD", k.vm("MULTIPLY", at, (.0021, .0062, 0)), (5, 3, 0)), 1.0, 4)
    h = k.m("ADD", y, k.m("MULTIPLY", k.m("SUBTRACT", n, .5), 330))
    c = lin("#7FA3C6")
    for lo, hi, col in ((-60, 210, "#A3BFD4"), (150, 380, "#E3D2CE"), (280, 470, "#F3C6A6"), (390, 560, "#FBDD9C"), (520, 700, "#FFEDBE")):
        c = k.mix(k.step(h, lo, hi), c, lin(col))
    # clouds: washes with a visible, soft edge
    band = k.m("MULTIPLY", k.step(n2, .52, .60), k.m("SUBTRACT", 1.0, k.step(y, 330, 520)))
    c = k.mix(k.m("MULTIPLY", band, .56), c, lin("#FBE6D2"))
    dark = k.m("MULTIPLY", k.step(n2, .47, .40), k.m("SUBTRACT", 1.0, k.step(y, 260, 470)))
    c = k.mix(k.m("MULTIPLY", dark, .26), c, lin("#7E9CC4"))
    f = k.noise(k.scale(at, .05), 1.0, 3)
    v = k.m("ADD", .965, k.m("MULTIPLY", f, .07))
    return d._finish(m, k, k.mix(1.0, c, k.comb(v, v, v), "MULTIPLY"))


def _glow(name, color, strength, power=1.6):
    """Light that fades to its rim; its strength can be changed from picture to picture."""
    m, k, at = d._mat(name)
    a = k.m("POWER", k.attr("edge"), power)
    v = k.n("ShaderNodeValue")
    v.name = "power"
    v.outputs[0].default_value = strength
    return d._finish(m, k, lin(color), k.m("MULTIPLY", a, v.outputs[0]))


def _pane():
    """Lamp light behind the bedroom window: bright in the middle, honey at the rim."""
    m, k, at = d._mat("t_pane")
    e = k.attr("edge")
    n = k.noise(k.scale(at, .006), 1.0, 3)
    e = k.m("ADD", e, k.m("MULTIPLY", k.m("SUBTRACT", n, .5), .16))
    c = k.mix(k.step(e, .0, .30), lin("#E9A443"), lin("#F6C35F"))
    c = k.mix(k.step(e, .22, .52), c, lin("#FCDB88"))
    c = k.mix(k.step(e, .48, .90), c, lin("#FFEFBD"))
    return d._finish(m, k, c)


GROUPS = 5


def mats(M):
    M["t_sky"] = _sky()
    M["t_hill"] = wash("t_hill", "#C9D3E2", [(46, "#B4C2D8", .7), (16, "#9FB1CC", .6)], .04, "#DDE0E8", 2.0)
    M["t_wood"] = wash("t_wood", "#93A9BF", [(26, "#7F97B1", .7)], .06, "#A7B9CA")
    M["t_ground"] = wash("t_ground", "#F6EFE2", [(150, "#DCE2EC", .75), (60, "#C0CDE2", .7)], .035, "#FFF5DC", 2.4)
    M["t_ground2"] = wash("t_ground2", "#FBF5E8", [(110, "#DDE4EE", .8), (44, "#B9C9E0", .75)], .03, "#FFF8E6", 2.2)
    M["t_blue"] = blob("t_blue", "#8FA6CB", .50, .6)
    M["t_warm"] = blob("t_warm", "#FFDF9A", .60, .9)
    for n, (a, b, c, l) in {"pine": ("#3F7248", "#2D5838", "#1F4230", "#5C9055"), "far": ("#7E9C98", "#6B8A8A", "#57777C", "#93AEA6"), "mid": ("#5B8064", "#476B55", "#365646", "#769876")}.items():
        M["t_" + n] = wash("t_" + n, a, [(15, b, .8), (6, c, .75)], .09, l, .7)
    M["t_deep"] = wash("t_deep", "#28503A", [(40, "#1E3D2E", .7)], .08, "#33613F")
    M["t_snow"] = wash("t_snow", "#FCF8EE", [(11, "#D8E3EE", .85), (4.5, "#AFC5DD", .75)], .02, "#FFFCF2", .6)
    M["t_snowfar"] = wash("t_snowfar", "#EDF0F2", [(9, "#CBD7E5", .8), (4, "#AEC0D6", .7)], .02, "#FBF4E6", .6)
    M["t_bark"] = wash("t_bark", "#A06C42", [(46, "#7F5231", .75), (17, "#5F3B24", .75)], .12, "#B98352")
    M["t_door"] = wash("t_door", "#B4623A", [(12, "#8F4A2C", .75), (5, "#6B3521", .7)], .08, "#CB7D4C", .7)
    M["t_frame"] = wash("t_frame", "#C08A52", [(6, "#8F5F36", .8)], .08, "#D8A468", .6)
    M["t_brick"] = wash("t_brick", "#B9674A", [(9, "#8E4836", .8)], .1, "#CF8463", .6)
    M["t_lit"] = wash("t_lit", "#FFDF86", [(7, "#F3B24C", .8)], .04, "#FFF0B8", .6)
    M["t_star"] = wash("t_star", "#F9CF52", [(9, "#E9A83A", .7)], .04, "#FFE48A", .6)
    M["t_star2"] = wash("t_star2", "#FFE999", [], .03)
    for n, (a, b, c, l) in {"red": ("#D8432F", "#B02E24", "#85211D", "#EA6A50"), "gold": ("#EDB43C", "#CF8D28", "#A3691D", "#F9D573"), "blue": ("#4B82C0", "#326097", "#234670", "#74A4D6")}.items():
        M["t_b" + n] = wash("t_b" + n, a, [(8, b, .8), (3, c, .75)], .05, l, .5)
        M["n_b" + n] = wash("n_b" + n, a, [(52, b, .75), (20, c, .75)], .06, l, 1.6)            # the same, seen close
    # near drawing
    M["n_wall"] = wash("n_wall", "#A87244", [(150, "#875733", .75), (56, "#65401F", .7)], .13, "#C08A55", 2.0)
    M["n_frame"] = wash("n_frame", "#BE8246", [(46, "#97612F", .75), (17, "#6E4423", .75)], .10, "#D79E60", 1.6)
    M["n_bar"] = wash("n_bar", "#A9713D", [(15, "#7D4F2A", .8)], .08, "#C28A50", 1.4)
    M["n_pine"] = wash("n_pine", "#44784C", [(64, "#30603D", .8), (26, "#214631", .75)], .10, "#64985A", 1.8)
    M["n_snow"] = wash("n_snow", "#FDF9EF", [(62, "#DCE6EE", .85), (30, "#BCD0E3", .8), (11, "#9CB8D3", .7)], .025, "#FFFDF6", 1.4)
    M["n_pane"] = _pane()
    M["n_shape"] = blob("n_shape", "#D68F3C", .62, .5)
    M["n_cap"] = wash("n_cap", "#D9A640", [(7, "#A9761F", .8)], .05, "#F3CF75")
    M["n_shade"] = blob("n_shade", "#3B2412", .55, .9)
    for i in range(GROUPS):
        M[f"glow{i}"] = _glow(f"glow{i}", "#FFD873", .8)
    M["glow_star"] = _glow("glow_star", "#FFF0B0", .9, 1.3)
    M["glow_tree"] = _glow("glow_tree", "#FFE7A6", .75, 1.1)
    M["glow_win"] = _glow("glow_win", "#FFD680", .7, 1.3)
    M["bulb"] = wash("bulb", "#FFF3C4", [(2.4, "#FFD465", .9)], .0, None, .4)
    M["n_bulb"] = wash("n_bulb", "#FFF4C8", [(17, "#FFD768", .85), (7, "#F0AE3C", .7)], .02, None, 1.2)
    M["flake2"] = wash("flake2", "#FFFFFF", [], .0)
    M["smoke"] = _smoke()
    m, k, _ = d._mat("n_veil")
    M["n_veil"] = d._finish(m, k, lin("#FFDF98"), .46)
    return M


def _smoke():
    m, k, at = d._mat("smoke")
    a = k.attr("edge")
    return d._finish(m, k, lin("#FBF6EC"), k.m("MULTIPLY", k.step(a, 0.0, .8), .82))


# ------------------------------------------------------------------ boughs
def bough(P, M, b, p, w, mat="t_pine", snow="t_snow", lw=2.0, sag=0.0, teeth=None, cover=.72, ink=PINEINK, dark="#1B3828", light="#7FAE68", dense=1):
    """One branch: a feathered shape from b to its tip p, needles, and snow lying on it."""
    b, p = np.array(b, float), np.array(p, float)
    L = np.linalg.norm(p - b)
    c = b + (p - b) * .55 + np.array([0, sag * L])
    rng = P.rng
    n = teeth or max(8, int(L / (w * .24)))

    def at(s):
        q = bez(b, c, p, s)
        t = bez(b, c, p, s + .01) - bez(b, c, p, s - .01)
        t = t / (np.linalg.norm(t) + 1e-9)
        return q, t, np.array([-t[1], t[0]])

    def prof(s):
        return max(0.0, (1 - s)) ** .72 * (.70 + 1.0 * s) * min(1.0, .30 + 4 * s)          # round root, slim tip
    sides = []
    for sg in (1, -1):
        e = []
        for i in range(n):
            s = i / n
            q, t, nr = at(s)
            e.append(q + nr * sg * w * prof(s) * .80)
            s2 = min(.985, s + (1.25 + rng.uniform(-.2, .3)) / n)
            q, t, nr = at(s2)
            e.append(q + nr * sg * w * prof(s + .4 / n) * rng.uniform(.98, 1.14) + t * w * .12)
        sides.append(e)
    q, t, nr = at(1.0)
    line = np.array(sides[0] + [q + t * w * .10 + nr * w * .10, q + t * w * .42, q + t * w * .10 - nr * w * .10] + sides[1][::-1])
    P.fill(_even(line, w * .16), M[mat], (-.35, .94), max(4.0, w * .20))
    with P.together():
        P.stroke(_even(line, w * .08), lw, ink, raw=True, ends=(.5, .5), rough=.12)
        for i in range(n * 2 * dense):
            s = rng.uniform(.04, .93)
            sg = 1 if i % 2 else -1
            q, t, nr = at(s)
            r = w * prof(s)
            a = q + nr * sg * r * rng.uniform(.05, .30)
            e = q + nr * sg * r * rng.uniform(.55, .85) + t * w * rng.uniform(.25, .5)
            P.stroke([a, (a + e) / 2 + t * w * .05, e], lw * .8, dark if i % 3 else light, (.7, .1), rough=.15)
        P.stroke([at(s)[0] for s in (.05, .3, .55, .8, .97)], lw * .9, dark, (.6, .1), rough=.1)
    if snow:
        top, low, m = [], [], max(4, int(4 * cover + L / w * .5))
        for i in range(m + 1):
            s = .01 + cover * i / m
            q, t, nr = at(s)
            r = w * prof(s) * (1 - .35 * (i / m) ** 3)
            up = nr if nr[1] < 0 else -nr               # upper side
            flat = abs(t[1])                            # hanging branches carry the snow in the middle
            top.append(q + up * r * (.56 + .07 * math.sin(i * 1.7 + b[0])) + np.array([0, -w * .16]) * (1 - flat))
            low.append(q - up * r * ((.06 + .34 * flat) + (.17 if i % 2 else .0)) + rng.uniform(-.04, .04) * w)
        q, t, nr = at(min(.97, cover + .09))
        shape = top + [q] + low[::-1]
        P.fill(smooth(shape, True, max(2, w * .06)), M[snow], (-.3, .95), max(3.0, w * .14))
        P.stroke(shape, lw * .95, ink, closed=True, rough=.12, heavy=.2)


def _even(c, step):
    out = [c[0]]
    for a, b in zip(c, c[1:]):
        k = max(1, int(np.linalg.norm(b - a) / step))
        out += [a + (b - a) * (i + 1) / k for i in range(k)]
    return np.array(out)


def tiers(x, top, base, half, n):
    """(height of the tips, height of the branch roots, half width) of each storey, lowest first."""
    out = []
    H = base - top
    for i in range(n):
        f = i / n
        low = base - H * f * .90
        out.append((low, max(top + H * .012, low - H / n * 1.85), half * (1 - f) ** 1.06 + half * .035))
    return out


def fir(P, M, x, top, base, half, n=7, m=7, mat="t_mid", snow="t_snowfar", lw=1.7, ink=PINEINK, name="fir", trunk=True, cover=.72, skip=None, dark="#24443A", light="#9DB79A"):
    P.rng.seed(name)
    if trunk:
        w = half * .13
        P.fill(np.array([(x - w, base - half * .5), (x + w, base - half * .5), (x + w * 1.25, base + half * .30), (x - w * 1.25, base + half * .30)]), M["t_bark"], grid=6)
        with P.together():
            P.stroke([(x - w, base - half * .3), (x - w * 1.25, base + half * .30)], lw, ink, (.6, .6))
            P.stroke([(x + w, base - half * .3), (x + w * 1.25, base + half * .30)], lw, ink, (.6, .6))
    cone = [(x, top + (base - top) * .04), (x + half * .72, base - half * .22), (x, base - half * .08), (x - half * .72, base - half * .22)]
    P.fill(np.array(cone, float), M["t_deep" if mat == "t_pine" else mat], grid=14)
    for i, (low, root, hw) in enumerate(tiers(x, top, base, half, n)):
        k = max(3, m - int(i * (m - 3) / n))
        us = sorted((-1 + 2 * j / (k - 1) for j in range(k)), key=lambda u: -abs(u))
        for j, u in enumerate(us):
            u += P.rng.uniform(-.06, .06) if abs(u) < .95 else 0
            tip = (x + hw * u, low - (low - root) * (.44 * abs(u) ** 1.7) + P.rng.uniform(-.05, .05) * (low - root))
            b = (x + hw * u * .20, root + (low - root) * .06)
            if skip and skip(tip, b):
                continue
            bough(P, M, b, tip, (low - root) * (.27 - .05 * abs(u)) * min(1, .55 + hw / half), mat, snow if abs(u) > .5 or P.rng.random() < .34 else None, lw, .10 - .02 * abs(u), cover=cover * P.rng.uniform(.8, 1.08) * (1 if abs(u) > .5 else .62), ink=ink, dark=dark, light=light)
    # the leader
    h = (base - top) * .11
    bough(P, M, (x, top + h), (x, top - h * .35), half * .10, mat, None, lw, 0, teeth=9, ink=ink, dark=dark, light=light)


# ------------------------------------------------------------------ jewellery
def ball(P, M, x, y, r, col, near=False, string=None):
    lw = r * (.10 if near else .17)
    if string:
        P.stroke([(x, y - r - string), (x + r * .05, y - r - string / 2), (x, y - r)], lw * .8, "#5B4636", (.8, .8))
    cap = [(x - r * .24, y - r * .93), (x - r * .20, y - r * 1.24), (x + r * .20, y - r * 1.24), (x + r * .24, y - r * .93)]
    P.fill(np.array(cap), M["n_cap" if near else "t_star"], grid=max(1.0, r * .1))
    P.stroke(cap, lw * .8, INK, (.8, .8))
    P.fill(ellipse(x, y, r, r, 0, 44), M[("n_b" if near else "t_b") + col], (-.55, .83), max(1.4, r * .11))
    P.stroke(ellipse(x, y, r, r, 0, 28), lw, INK, closed=True, heavy=.3, rough=.06)
    P.fill(ellipse(x - r * .34, y - r * .38, r * .22, r * .13, -.7, 16), M["flake2"], grid=r * .1)
    if near:
        a = np.linspace(.35, 1.35, 9)
        P.stroke([(x + r * .74 * math.cos(q), y + r * .74 * math.sin(q)) for q in a], r * .06, "#FFFFFF", (.1, .1), alpha=.5)


def swag(a, b, hang, n=40):
    s = np.linspace(0, 1, n)
    a, b = np.array(a, float), np.array(b, float)
    return a + (b - a) * s[:, None] + np.stack([0 * s, hang * 4 * s * (1 - s)], -1)


def tinsel(P, M, c, w):
    c = smooth(c, step=w * .16)
    t = np.gradient(c, axis=0)
    t /= np.linalg.norm(t, axis=1)[:, None]
    nr = np.stack([-t[:, 1], t[:, 0]], -1)
    for col, ln, wd in (("#7A5218", .92, .20), ("#D69A28", .80, .17), ("#F7D878", .58, .10)):
        with P.together():
            for i in range(len(c)):
                a = P.rng.uniform(-.75, .75)
                for sg in (1, -1):
                    e = (nr[i] * sg * math.cos(a) + t[i] * math.sin(a)) * w * ln * P.rng.uniform(.65, 1.05)
                    P.stroke([c[i], c[i] + e * .5, c[i] + e], w * wd, col, (.9, .15), rough=.1)


def lights(P, M, c, gap, r, near=False, cable="#2C4634"):
    c = smooth(c, step=2)
    P.stroke(c, r * (.30 if near else .42), cable, raw=True, ends=(.9, .9), rough=.05)
    ln = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
    for i, s in enumerate(np.arange(gap * .5, ln[-1], gap)):
        q = c[np.searchsorted(ln, s) - 1]
        x, y = q[0], q[1] + r * 1.15
        patch(P, x, y, r * 4.6, r * 4.6, M[f"glow{P.rng.randrange(GROUPS)}"])
        if near:
            P.fill(np.array([(x - r * .42, y - r * 1.5), (x + r * .42, y - r * 1.5), (x + r * .46, y - r * .8), (x - r * .46, y - r * .8)]), M["n_pine"], grid=4)
            e = [(x, y - r * 1.05), (x + r * .62, y - r * .60), (x + r * .80, y + r * .15), (x + r * .42, y + r * .95), (x, y + r * 1.35), (x - r * .42, y + r * .95), (x - r * .80, y + r * .15), (x - r * .62, y - r * .60)]
            P.fill(smooth(e, True), M["n_bulb"], (-.5, .85), 4)
            P.stroke(e, r * .16, "#8A5A1E", closed=True, rough=.08)
            P.stroke([(x - r * .32, y - r * .2), (x - r * .36, y + r * .2), (x - r * .22, y + r * .55)], r * .17, "#FFFFFF", (.2, .2))
        else:
            P.fill(ellipse(x, y, r, r * 1.12, 0, 14), M["bulb"], grid=r * .5)
            P.stroke(ellipse(x, y, r, r * 1.12, 0, 12), r * .26, "#A06A20", closed=True, rough=.05)


def star(P, M, x, y, r):
    with P.together():
        for i in range(16):
            a = i * math.pi / 8 + .1
            q0, q1 = r * 1.45, r * (2.5 if i % 2 else 3.2)
            P.stroke([(x + s * math.cos(a), y + s * math.sin(a)) for s in (q0, (q0 + q1) / 2, q1)], r * .05, "#FFF4C4", (.6, .05), rough=.1, alpha=.8)
    out = [(x + (r if i % 2 == 0 else r * .46) * math.sin(i * math.pi / 5), y - (r if i % 2 == 0 else r * .46) * math.cos(i * math.pi / 5)) for i in range(10)]
    P.fill(_even(np.array(out + out[:1]), 4)[:-1], M["t_star"], (-.6, .8), 4)
    for i in range(0, 10, 2):
        P.fill(np.array([(x, y), out[i], out[(i + 1) % 10]], float), M["t_star2"], grid=5)
    with P.together():
        for q in out:
            P.stroke([(x, y), ((x + q[0]) / 2, (y + q[1]) / 2), q], r * .035, "#B67A22", (.3, .3), rough=.1)
        P.stroke(_even(np.array(out + out[:2]), 3), r * .075, "#6E4316", raw=True, ends=(1, 1), rough=.08)


# ------------------------------------------------------------------ the house at the foot
def round_window(P, M, x, y, r):
    patch(P, x, y, r * 3.0, r * 3.0, M["glow_win"])
    P.fill(ellipse(x, y, r * 1.34, r * 1.38), M["t_frame"], grid=5)
    P.stroke(ellipse(x, y, r * 1.34, r * 1.38), r * .11, INK, closed=True, heavy=.2)
    P.fill(ellipse(x, y, r, r * 1.03), M["t_lit"], (0, 1), 4)
    P.stroke(ellipse(x, y, r, r * 1.03), r * .08, INK, closed=True)
    for a, b in (((x, y - r), (x, y + r)), ((x - r, y), (x + r, y))):
        P.stroke([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), b], r * .20, "#6E4423", (1, 1), rough=.05)
    s = [(x - r * 1.35, y + r * 1.36), (x - r * .9, y + r * 1.06), (x - r * .2, y + r * 1.15), (x + r * .5, y + r * 1.05), (x + r * 1.35, y + r * 1.32), (x + r * 1.1, y + r * 1.62), (x + r * .3, y + r * 1.58), (x - r * .5, y + r * 1.72), (x - r * 1.15, y + r * 1.62)]
    P.fill(smooth(s, True), M["t_snow"], (0, 1), 3)
    P.stroke(s, r * .09, INK, closed=True)


def house(P, M):
    P.rng.seed("house")
    patch(P, 962, 950, 430, 60, M["t_blue"])
    trunk = [(800, 760), (796, 830), (780, 884), (744, 922), (690, 944), (640, 962), (700, 966), (760, 958), (800, 962), (770, 992), (836, 978), (890, 962), (960, 964), (1050, 960), (1100, 974), (1150, 992), (1130, 962), (1190, 956),
             (1262, 964), (1220, 944), (1172, 920), (1140, 882), (1126, 830), (1122, 760)]
    P.fill(smooth(trunk, True), M["t_bark"], (-.6, .8), 7)
    P.stroke(trunk, 3.6, INK, closed=True, heavy=.25)
    with P.together():
        for i in range(46):                         # bark runs down and out into the roots
            u = P.rng.uniform(-1, 1)
            y0, y1 = P.rng.uniform(790, 890), P.rng.uniform(35, 90)

            def px(y):
                return 961 + u * (155 + 95 * max(0, (y - 830) / 130) ** 2)
            y2 = min(950, y0 + y1)
            P.stroke([(px(y), y) for y in np.linspace(y0, y2, 5)], P.rng.uniform(1.2, 2.4), "#4A2E1B" if i % 3 else "#D0A06C", (.2, .1), rough=.2)
    for x, y, r in ((826, 868, 21), (896, 872, 25), (1084, 872, 25)):
        round_window(P, M, x, y, r)
    # door with a little roof of snow
    x, y0, y1, w = 990, 828, 958, 41
    arch = [(x + w * math.cos(a), y0 + 34 - w * math.sin(a)) for a in np.linspace(0, math.pi, 15)]
    outer = [(x + (w + 11) * math.cos(a), y0 + 34 - (w + 11) * math.sin(a)) for a in np.linspace(0, math.pi, 15)]
    f = np.array([(x + w + 11, y1)] + outer + [(x - w - 11, y1)])
    P.fill(_even(f, 5), M["t_frame"], (-.4, .9), 5)
    P.stroke(_even(f, 4), 2.8, INK, raw=True, ends=(1, 1))
    f = np.array([(x + w, y1)] + arch + [(x - w, y1)])
    P.fill(_even(f, 5), M["t_door"], (-.4, .9), 5)
    P.stroke(_even(f, 4), 2.4, INK, raw=True, ends=(1, 1))
    with P.together():
        for i in range(1, 6):
            q = x - w + 2 * w * i / 6
            P.stroke([(q, y0 + 40 - math.sqrt(max(0, w * w - (q - x) ** 2))), (q + 1, 900), (q, y1 - 2)], 1.4, "#5E2F1D", (.6, .6), rough=.12)
    P.fill(ellipse(x + 28, 905, 4.6, 4.6), M["t_star"], grid=2)
    P.stroke(ellipse(x + 28, 905, 4.6, 4.6, 0, 10), 1.3, INK, closed=True)
    # wreath
    ring = [np.array([x + 21 * math.cos(a), 876 + 21 * math.sin(a)]) for a in np.linspace(0, 2 * math.pi, 60, endpoint=False)]
    P.stroke(np.array(ring), 13, "#2F5D3A", closed=True, rough=.25, raw=True)
    with P.together():
        for i, q in enumerate(ring * 2):
            a = P.rng.uniform(0, 6.28)
            e = np.array([math.cos(a), math.sin(a)]) * P.rng.uniform(5, 9)
            P.stroke([q, q + e * .5, q + e], 1.3, "#1B3828" if i % 2 else "#7FAE68", (.8, .2), rough=.1)
    for a in (.4, 1.35, 2.2, 3.4, 4.3, 5.5):
        P.fill(ellipse(x + 21 * math.cos(a), 876 + 21 * math.sin(a), 2.8, 2.8, 0, 10), M["t_bred"], grid=2)
    bow = [(x, 896), (x - 14, 888), (x - 15, 903), (x, 898), (x + 15, 903), (x + 14, 888)]
    P.fill(smooth(bow, True, 1), M["t_bred"], grid=2)
    P.stroke(bow, 1.5, INK, closed=True)
    # step and snow on the little roof
    st = [(x - 62, 956), (x + 62, 956), (x + 70, 972), (x - 70, 972)]
    P.fill(_even(np.array(st + st[:1], float), 6)[:-1], M["t_frame"], (0, 1), 5)
    P.stroke(_even(np.array(st + st[:1], float), 5), 2.4, INK, raw=True, ends=(1, 1))
    roof = [(x - 66, 866), (x - 60, 834), (x - 40, 806), (x - 4, 794), (x + 36, 804), (x + 60, 832), (x + 67, 864), (x + 56, 868), (x + 46, 846), (x + 32, 836), (x + 22, 824), (x + 6, 824), (x - 8, 817), (x - 24, 828), (x - 38, 836), (x - 46, 850), (x - 54, 868)]
    P.fill(smooth(roof, True), M["t_snow"], (-.1, 1), 4)
    P.stroke(roof, 2.6, INK, closed=True, heavy=.2)
    # snow on the roots
    for s in ([(690, 942), (736, 918), (772, 892), (782, 902), (760, 926), (716, 946)], [(1150, 898), (1178, 918), (1226, 940), (1200, 948), (1160, 930), (1140, 908)], [(800, 960), (850, 950), (900, 955), (900, 966), (840, 976)], [(1056, 954), (1100, 952), (1146, 976), (1100, 972)]):
        P.fill(smooth(s, True), M["t_snow"], (0, 1), 4)
        P.stroke(s, 2.0, INK, closed=True)


CHIMNEY = (1150, 612)


def chimney(P, M):
    x, y = CHIMNEY
    P.rng.seed("chimney")
    c = [(x - 19, y + 88), (x - 17, y), (x + 17, y), (x + 19, y + 88)]
    P.fill(_even(np.array(c + c[:1], float), 5)[:-1], M["t_brick"], (-.8, .5), 5)
    with P.together():
        for i in range(8):
            yy = y + 8 + i * 11
            P.stroke([(x - 18, yy), (x, yy + 1), (x + 18, yy)], 1.3, "#6B3223", (.8, .8))
            for q in (-10, 2, 13) if i % 2 else (-5, 7):
                P.stroke([(x + q, yy), (x + q, yy + 5), (x + q, yy + 11)], 1.2, "#6B3223", (.8, .8))
        P.stroke(_even(np.array(c, float), 4), 2.4, INK, raw=True, ends=(1, 1))
    r = [(x - 24, y + 4), (x - 24, y - 9), (x + 24, y - 9), (x + 24, y + 4)]
    P.fill(np.array(r, float), M["t_brick"], grid=5)
    P.stroke(_even(np.array(r + r[:1], float), 4), 2.4, INK, raw=True, ends=(1, 1))
    s = [(x - 26, y - 7), (x - 18, y - 19), (x - 2, y - 16), (x + 14, y - 21), (x + 27, y - 7), (x + 12, y - 3), (x - 10, y - 5)]
    P.fill(smooth(s, True), M["t_snow"], (0, 1), 3)
    P.stroke(s, 2.0, INK, closed=True)


# ------------------------------------------------------------------ the bedroom window, drawn in units of the last picture
R_GLASS, R_FRAME = 330, 412


def ringband(r0, r1, n=90, rng=None, wob=0.0):
    a = np.linspace(0, 2 * math.pi, n, endpoint=False)
    w = np.array([1 + wob * (math.sin(3 * q + 1) + .6 * math.sin(7 * q)) for q in a])
    return np.stack([r1 * w * np.cos(a), r1 * w * np.sin(a)], -1)


def sleeper_behind_glass(P, M):
    """Pysio asleep in his bed, softly seen through the warm glass: a first hint of who lives here."""
    def inside(pts):                                # nothing reaches over the frame
        out = []
        for x, y in pts:
            r = math.hypot(x, y)
            k = min(1.0, (R_GLASS - 5) / r) if r else 1.0
            out.append((x * k, y * k))
        return out
    board = inside([(-318, 60), (-300, -6), (-236, -52), (-160, -66), (-84, -50), (-30, -4), (-18, 60), (-18, 240), (-330, 240)])
    P.fill(smooth(board, True), M["shelf"], (-.4, .9), 9)
    P.stroke(board[:7], 9, "#6B431F", ends=(.6, .6))
    pillow = inside([(-300, 150), (-280, 88), (-200, 66), (-110, 78), (-52, 110), (-46, 176), (-110, 230), (-260, 226)])
    P.fill(smooth(pillow, True), M["blanket"], (-.4, .9), 8)
    P.stroke(pillow, 6, "#7A5A34", closed=True)
    with P.move((370, 355), (-150, 104), scale=.50):
        ps.head(P, M, -.26, eyes="shut", brows="sleep", mouth="sleep")
        with P.move(ps.NECK, (ps.NECK[0] + 2, ps.NECK[1] - 4), -.26):
            dp.scarf(P, M)
    cover = inside([(-196, 250), (-150, 214), (-92, 196), (-44, 160), (6, 118), (70, 104), (140, 122), (210, 134), (300, 128), (330, 200), (240, 300), (0, 330), (-160, 310)])
    P.fill(smooth(cover, True), M["blanket"], (-.3, .95), 9)
    P.stroke(cover, 7, "#7A5A34", closed=True, heavy=.2)
    for f in ([(70, 130), (92, 168), (94, 214)], [(160, 142), (184, 178), (180, 222)]):
        P.stroke(f, 4, "#9A7A4C", (.5, .1))
    P.fill(ellipse(0, 0, R_GLASS, R_GLASS, 0, 90), M["n_veil"], grid=40)          # lamp light on the glass


def bedroom(P, M):
    """Origin: middle of the window. Everything here is about 1920 x 1080 units large."""
    P.rng.seed("bedroom")
    P.fill(ellipse(0, 0, 960, 640), M["t_deep"], grid=60)          # dark green behind it: no gaps
    # wall of the trunk
    wall = [(-640, -560), (-300, -640), (120, -650), (520, -600), (700, -380), (740, 0), (700, 380), (560, 600), (100, 660), (-420, 620), (-700, 420), (-740, 40), (-710, -330)]
    P.fill(smooth(wall, True), M["n_wall"], (-.6, .8), 26)
    P.stroke(wall, 10, INK, closed=True, heavy=.2)
    with P.together():
        for i in range(70):                          # grain flows round the window
            x = P.rng.uniform(-700, 700)
            y0 = P.rng.uniform(-600, 480)
            pts = []
            for y in np.linspace(y0, y0 + P.rng.uniform(120, 330), 8):
                r = math.hypot(x, y)
                push = max(0, 1 - max(0, r - R_FRAME) / 330) * 105 * math.exp(-(y / 420) ** 2)
                pts.append((x + math.copysign(push, x) * (1 if abs(x) < 430 else .5), y))
            if min(math.hypot(*q) for q in pts) < R_FRAME + 14:
                continue
            P.stroke(pts, P.rng.uniform(4, 8), "#5A3920" if i % 3 else "#D3A06A", (.15, .1), rough=.2)
    patch(P, 14, 26, R_FRAME * 1.22, R_FRAME * 1.22, M["n_shade"])
    # frame
    P.fill(ringband(0, R_FRAME, 110, wob=.006), M["n_frame"], (-.55, .83), 20)
    P.stroke(ringband(0, R_FRAME, 40, wob=.006), 11, INK, closed=True, heavy=.3, rough=.08)
    with P.together():
        for i in range(8):                           # joints of the frame
            a = i * math.pi / 4 + .32
            P.stroke([(q * math.cos(a), q * math.sin(a)) for q in (R_GLASS + 8, 370, R_FRAME - 6)], 6, INK, (.5, .5), rough=.12)
        for i in range(60):
            a, r, ln = P.rng.uniform(0, 6.283), P.rng.uniform(R_GLASS + 20, R_FRAME - 16), P.rng.uniform(.06, .24)
            P.stroke([(r * math.cos(q), r * math.sin(q)) for q in np.linspace(a, a + ln, 6)], P.rng.uniform(2.6, 4.6), "#6E4423" if i % 3 else "#E3B377", (.1, .1), rough=.2)
        for i in range(8):
            a = i * math.pi / 4 + .32 + math.pi / 8
            P.stroke(ellipse(371 * math.cos(a), 371 * math.sin(a), 7, 7, 0, 10), 4, "#5A3920", closed=True)
    # warm room behind the glass: lamp light, a garland, the lantern as soft shapes
    patch(P, 0, 0, R_GLASS, R_GLASS, M["n_pane"])
    for i in range(15):
        a = math.radians(202 + i * 9.8)
        patch(P, 300 * math.cos(a), 300 * math.sin(a) + 16, 44, 30, M["n_shape"], P.rng.uniform(-.5, .5))
    P.stroke([(96, -270), (98, -210), (96, -168)], 6, "#C07F33", (.8, .8), alpha=.8)
    lamp = [(66, -160), (96, -178), (126, -160), (134, -84), (112, -64), (80, -64), (58, -84)]
    patch(P, 96, -112, 150, 150, M["glow_win"])
    P.fill(smooth(lamp, True), M["n_bulb"], (0, 1), 7)
    P.stroke(lamp, 6, "#B4752D", closed=True)
    P.stroke([(52, -84), (96, -76), (140, -84)], 7, "#B4752D", (.5, .5))
    P.stroke([(62, -160), (96, -168), (130, -160)], 7, "#B4752D", (.5, .5))
    sleeper_behind_glass(P, M)
    # light that falls across the panes
    for x0, w in ((-190, 26), (-140, 12), (60, 22)):
        with P.together():
            P.stroke([(x0 + 120, -190), (x0 + 20, -20), (x0 - 80, 150)], w, "#FFFBE6", (.1, .1), rough=.1, alpha=.45)
    P.stroke(ellipse(0, 0, R_GLASS, R_GLASS, 0, 40), 10, INK, closed=True, rough=.08)
    # cross bars
    for q in ([(-14, -R_GLASS + 2), (14, -R_GLASS + 2), (15, R_GLASS - 2), (-15, R_GLASS - 2)], [(-R_GLASS + 2, -14), (R_GLASS - 2, -14), (R_GLASS - 2, 15), (-R_GLASS + 2, 15)]):
        c = _even(np.array(q + q[:1], float), 12)
        P.fill(c[:-1], M["n_bar"], (-.6, .8), 9)
        P.stroke(c, 6.5, INK, raw=True, ends=(1, 1), rough=.1)
    # snow on the bar, in the lower curve of the frame and on top of it
    for s in ([(-322, -10), (-318, -34), (-270, -46), (-214, -40), (-160, -56), (-100, -44), (-52, -50), (-18, -30), (-18, -10), (-80, -4), (-150, -12), (-230, -3)],
              [(18, -10), (18, -34), (70, -48), (128, -40), (186, -54), (244, -40), (300, -42), (322, -22), (320, -8), (240, -3), (170, -12), (90, -3)]):
        P.fill(smooth(s, True), M["n_snow"], (0, 1), 7)
        P.stroke(s, 6, INK, closed=True, rough=.1)
    a = np.radians(np.linspace(28, 152, 19))
    deep = [16 + 88 * math.sin(math.pi * i / 18) ** .8 + 9 * math.sin(i * 1.05 + .6) * math.sin(math.pi * i / 18) for i in range(19)]
    crest = [((R_GLASS + 16 - h) * math.cos(q), (R_GLASS + 16 - h) * math.sin(q)) for h, q in zip(deep, a)]
    rim = [((R_GLASS + 26) * math.cos(q), (R_GLASS + 26) * math.sin(q)) for q in a]
    s = crest + rim[::-1]
    P.fill(smooth(s, True), M["n_snow"], (0, 1), 9)
    P.stroke(s, 7, INK, closed=True, heavy=.2, rough=.1)
    a = np.radians(np.linspace(206, 326, 17))
    up = [((R_FRAME + 20 + 58 * math.sin(math.pi * i / 16) + 9 * math.sin(i * 1.9)) * math.cos(q), (R_FRAME + 16 + 58 * math.sin(math.pi * i / 16) + 9 * math.sin(i * 1.9)) * math.sin(q)) for i, q in enumerate(a)]
    dn = [((R_FRAME - 16 - (26 if i % 3 == 1 else 0)) * math.cos(q), (R_FRAME - 16 - (26 if i % 3 == 1 else 0)) * math.sin(q)) for i, q in enumerate(a)]
    s = up + dn[::-1]
    P.fill(smooth(s, True), M["n_snow"], (-.1, 1), 9)
    P.stroke(s, 8, INK, closed=True, heavy=.2, rough=.1)


def near_boughs(P, M):
    """Branches that frame the window, with jewellery seen close."""
    P.rng.seed("near")
    kw = dict(mat="n_pine", snow="n_snow", lw=6.5, dense=2)
    green = dict(kw, snow=None)
    for sg in (-1, 1):                              # filling behind: plain green, side by side
        for b, p, w in (((760, -620), (1330, -300), 210), ((700, -360), (1300, 60), 200), ((720, -60), (1330, 330), 210), ((700, 240), (1340, 640), 220), ((560, 440), (1100, 860), 220)):
            bough(P, M, (sg * b[0], b[1]), (sg * p[0], p[1]), w, teeth=20, **green)
    for sg in (-1, 1):                              # reaching in from the sides, snow on their backs
        bough(P, M, (sg * 1250, -330), (sg * 600, -110), 150, sag=.08, teeth=20, cover=.66, **kw)
        bough(P, M, (sg * 1290, 110), (sg * 560, 250), 160, sag=.06, teeth=21, cover=.70, **kw)
    for sg in (-1, 1):                              # below: long branches that spread to both sides
        bough(P, M, (sg * 330, 560), (sg * 560, 960), 170, teeth=18, **green)
        bough(P, M, (sg * 90, 560), (sg * 170, 960), 170, teeth=18, **green)
        bough(P, M, (sg * 160, 500), (sg * 1010, 640), 175, sag=.03, teeth=26, **green)
    pillow = [(-840, 566), (-700, 500), (-540, 484), (-400, 452), (-250, 462), (-90, 440), (90, 446), (260, 458), (420, 448), (560, 488), (710, 500), (850, 570), (760, 612), (640, 590), (520, 634), (400, 598), (250, 640), (110, 604),
              (-40, 642), (-190, 602), (-330, 640), (-470, 600), (-600, 628), (-720, 596)]
    P.fill(smooth(pillow, True), M["n_snow"], (-.1, 1), 14)
    P.stroke(pillow, 8, INK, closed=True, heavy=.2, rough=.1)
    for sg in (-1, 1):                              # above: a roof of branches
        bough(P, M, (sg * 60, -760), (sg * 260, -500), 150, teeth=16, **green)
        bough(P, M, (sg * 220, -760), (sg * 640, -470), 160, teeth=18, **green)
        bough(P, M, (sg * 120, -760), (sg * 1060, -500), 190, sag=-.05, teeth=28, cover=.74, **kw)


def near_jewels(P, M):
    P.rng.seed("jewels")
    lights(P, M, swag((-1030, -500), (-60, -500), 66), 168, 25, True)
    lights(P, M, swag((-60, -500), (1030, -520), 74), 172, 25, True)
    ball(P, M, -640, -300, 74, "red", True, 66)
    ball(P, M, 652, -318, 66, "blue", True, 60)
    ball(P, M, -800, 356, 78, "gold", True, 50)
    ball(P, M, 800, 330, 76, "red", True, 56)


# ------------------------------------------------------------------ the whole picture
LAYERS = {"sky": .05, "hills": .22, "far": .42, "mid": .66, "ground": 1.0, "tree": 1.0, "front": 1.45}         # how fast each layer comes nearer


def still(M):
    before = set(bpy.data.objects)

    def layer(name):
        """Hangs everything drawn since the last call on the handle of this layer."""
        e = bpy.data.objects.new("layer_" + name, None)
        bpy.context.scene.collection.objects.link(e)
        for o in list(bpy.data.objects):
            if o not in before and o != e and o.type == "MESH":
                o.parent = e
        before.update(bpy.data.objects)

    P = sheet("sky", 0)
    P.fill(np.array([(-300, -300), (2220, -300), (2220, 1300), (-300, 1300)], float), M["t_sky"], grid=80)
    layer("sky")
    P = sheet("hills", 1)
    for pts, w in (([(-300, 640), (-60, 596), (160, 574), (380, 610), (560, 640), (800, 622), (1040, 640), (1300, 604), (1500, 560), (1700, 580), (1960, 620), (2220, 600), (2220, 1000), (-300, 1000)], 2.0),
                   ([(-300, 700), (0, 664), (300, 690), (620, 716), (960, 700), (1290, 706), (1600, 668), (1900, 684), (2220, 664), (2220, 1100), (-300, 1100)], 2.0)):
        P.fill(smooth(pts, True, 8), M["t_hill"], (.1, 1), 22)
        P.stroke(pts[:-2], w, "#8195B2", (.6, .6))
    P.rng.seed("rim")
    with P.together():                              # rows of tiny trees on the hills
        for y0, x0, x1 in ((672, -40, 640), (676, 1290, 1960)):
            for x in np.arange(x0, x1, 11.0):
                y = y0 + 12 * math.sin(x / 130) + P.rng.uniform(-3, 5)
                h = P.rng.uniform(20, 44)
                P.stroke([(x, y - h), (x + .5, y - h * .4), (x, y)], h * .42, "#8FA5BC" if P.rng.random() < .5 else "#7F97B1", (.02, 1), rough=.35)
    layer("hills")
    P = sheet("far", 2)
    patch(P, 960, 480, 720, 620, M["glow_tree"])          # the tree lights up the dawn behind it
    ground0 = [(-300, 770), (0, 742), (300, 756), (600, 780), (960, 772), (1300, 782), (1640, 752), (1960, 744), (2220, 760), (2220, 1300), (-300, 1300)]
    P.fill(smooth(ground0, True, 8), M["t_ground"], (.1, 1), 24)
    P.stroke(ground0[:-2], 2.0, "#8DA3BF", (.5, .5))
    far = dict(mat="t_far", snow="t_snowfar", lw=1.0, ink=COOL, dark="#4E6E70", light="#B5C8BF")
    for i, (x, y, h) in enumerate(((60, 772, 236), (330, 778, 210), (420, 790, 176), (520, 792, 206), (610, 794, 138), (1330, 796, 150), (1412, 788, 214), (1505, 790, 170), (1610, 776, 232), (1700, 780, 180), (1870, 770, 250), (0, 780, 190), (1955, 780, 190))):
        fir(P, M, x, y - h, y, h * .27, 6, 5, name=f"far{i}", **far)
    layer("far")
    P = sheet("mid", 4)
    mid = [(-300, 862), (0, 828), (240, 836), (520, 868), (760, 880), (1000, 872), (1260, 884), (1520, 850), (1800, 824), (2220, 850), (2220, 1300), (-300, 1300)]
    P.fill(smooth(mid, True, 8), M["t_ground"], (.1, 1), 24)
    P.stroke(mid[:-2], 2.4, "#7C94B4", (.5, .5))
    for i, (x, y, h) in enumerate(((455, 862, 268), (1478, 862, 290), (262, 850, 330), (1690, 846, 340))):
        patch(P, x + 20, y + 14, h * .42, h * .06, M["t_blue"])
        fir(P, M, x, y - h, y, h * .29, 7, 6, name=f"mid{i}", lw=1.4)
    layer("mid")

    P = sheet("ground", 7)
    g = [(-400, 1000), (-100, 960), (180, 938), (420, 928), (640, 932), (960, 926), (1280, 934), (1560, 926), (1820, 944), (2100, 970), (2400, 1000), (2400, 1500), (-400, 1500)]
    P.fill(smooth(g, True, 8), M["t_ground2"], (.1, 1), 26)
    P.stroke(g[:-2], 2.6, "#6F88AA", (.4, .4))
    patch(P, 975, 985, 470, 74, M["t_warm"])
    patch(P, 430, 1016, 300, 36, M["t_blue"])
    patch(P, 1560, 1010, 340, 40, M["t_blue"])
    P.rng.seed("drifts")
    with P.together():
        for x, y, w in ((300, 990, 150), (560, 1022, 120), (1380, 1000, 170), (1200, 1046, 130), (760, 1052, 150), (1650, 1040, 150)):
            P.stroke([(x - w, y + 8), (x - w * .3, y - 5), (x + w * .35, y - 1), (x + w, y + 9)], 2.6, "#7F97BA", (.05, .05), rough=.2)
    layer("ground")

    P = sheet("tree", 9)
    patch(P, 960, 104, 250, 250, M["glow_star"])
    house(P, M)

    def hidden(tip, b):                             # here the near drawing of the window stands
        return abs(tip[0] - WIN[0]) < 74 and abs(tip[1] - WIN[1]) < 66
    chim = False
    P.rng.seed("big")
    x, top, base, half, n, m = 960, 128, 824, 376, 9, 11
    cone = [(x, top + 30), (x + half * .74, base - 80), (x + half * .4, base - 34), (x, base - 40), (x - half * .4, base - 34), (x - half * .74, base - 80)]
    P.fill(np.array(cone, float), M["t_deep"], grid=16)
    rows = tiers(x, top, base, half, n)
    jew = random.Random(5)
    later = []
    for i, (low, root, hw) in enumerate(rows):
        k = max(4, m - int(i * (m - 4) / n))
        for u in sorted((-1 + 2 * j / (k - 1) for j in range(k)), key=lambda u: -abs(u)):
            u += P.rng.uniform(-.05, .05) if abs(u) < .95 else 0
            tip = (x + hw * u, low - (low - root) * (.44 * abs(u) ** 1.7) + P.rng.uniform(-.05, .05) * (low - root))
            b = (x + hw * u * .22, root + (low - root) * .06)
            if hidden(tip, b):
                continue
            bough(P, M, b, tip, (low - root) * (.255 - .05 * abs(u)), "t_pine", "t_snow" if abs(u) > .55 or P.rng.random() < .30 else None, 1.8, .10, cover=P.rng.uniform(.52, .74) * (1 if abs(u) > .5 else .66))
            if abs(u) > .9 and i < n - 1:                      # a bauble at the end of the branch
                ball(P, M, tip[0] - math.copysign(9, u), tip[1] + 27 - i, 15 - i * .9, ("red", "gold", "blue")[jew.randrange(3)], string=11)
        if i == 2:
            chimney(P, M)
            P.rng.seed("after chimney")
            bough(P, M, (1108, 668), (1196, 716), 30, "t_pine", "t_snow", 1.8, .05)
            bough(P, M, (1080, 672), (1120, 722), 30, "t_pine", "t_snow", 1.8, .05)
            P.rng.seed("row3")
        # garland and lights lie over each second storey
        yy = low - (low - root) * .46
        if i in (1, 3):
            later.append((swag((x - hw * .86, yy + 14), (x + hw * .82, yy - 6), 60), 12) if i == 1 else (swag((x - hw * .92, yy - 26), (x + hw * .88, yy - 40), 30), 11))
        elif i % 2 == 1 and i < n - 1:
            tinsel(P, M, swag((x - hw * .80, yy - 8), (x + hw * .74, yy - 42), 58 - i * 4)[::4], 12 - i * .5)
        elif i < n - 1:
            lights(P, M, swag((x - hw * .84, yy - 30), (x + hw * .80, yy + 2), 56 - i * 4), 31 - i, 5.2 - i * .16)
        for j in range(max(1, 4 - i // 2)):              # baubles on the tree
            u = -.58 + 1.16 * (j + .5) / max(1, 4 - i // 2) + jew.uniform(-.07, .07)
            p = (x + hw * u, low - (low - root) * jew.uniform(.20, .34))
            if abs(p[0] - WIN[0]) < 150 and abs(p[1] - WIN[1]) < 105 or i == n - 1 or (abs(p[0] - CHIMNEY[0]) < 45 and abs(p[1] - CHIMNEY[1] - 30) < 70):
                continue
            ball(P, M, *p, 15.5 - i * .8, ("gold", "red", "blue", "red", "gold")[(i * 2 + j) % 5])
    star(P, M, 960, 104, 46)
    # the window and what frames it
    N = sheet("near", 15)
    with N.move((0, 0), WIN, scale=NEAR):
        bedroom(N, M)
        near_boughs(N, M)
        near_jewels(N, M)
    N.rng.seed("garlands")
    for c, w in later:
        tinsel(N, M, c[::4], w)
    N.z += .1
    patch(N, WIN[0], WIN[1], 92, 92, M["glow_win"])
    layer("tree")

    P = sheet("front", 24)
    for i, (x, y, h) in enumerate(((120, 1010, 620), (1815, 1016, 640))):
        patch(P, x + 30, y + 20, h * .40, h * .05, M["t_blue"])
        fir(P, M, x, y - h, y, h * .29, 8, 8, name=f"front{i}", mat="t_mid", snow="t_snow", lw=1.9)
    edge = [(-400, 1062), (0, 1034), (260, 1040), (520, 1070), (800, 1092), (1160, 1094), (1480, 1066), (1760, 1040), (2040, 1040), (2400, 1066), (2400, 1500), (-400, 1500)]
    P.fill(smooth(edge, True, 8), M["t_ground2"], (.1, 1), 26)
    P.stroke(edge[:-2], 2.8, "#6F88AA", (.4, .4))
    layer("front")


# ------------------------------------------------------------------ what moves
def ramp(u, a=.20):
    """0..1 with one even, calm speed and soft ends."""
    u = min(1.0, max(0.0, u))

    def I(x):                       # integral of a smooth start over [0, a]
        x = min(max(x / a, 0), 1)
        return a * (x ** 3 - x ** 4 / 2)
    total = 1 - a
    return (I(u) + max(0, min(u, 1 - a) - a) + ((I(a) - I(1 - u)) if u > 1 - a else 0)) / total


def view(t):
    """Middle of the picture and zoom at time t."""
    e = ramp((t - HOLD) / (LENGTH - HOLD))
    z = START * math.exp(math.log(ZOOM / START) * e)
    off = 100.0 * (1 - e)                         # the window glides into the middle of the picture
    return WIN[0], WIN[1] - off / z, z


def smoke(M, t):
    x, y = CHIMNEY
    y -= 20
    P = sheet("smoke", 14)
    s = np.linspace(0, 1, 46)
    cx = x + 120 * s ** 1.3 + (6 + 40 * s) * np.sin(s * 8.5 - t * .75) * s ** .5
    cy = y - 250 * s
    w = 5 + 22 * s ** .8 * (1 + .18 * np.sin(s * 13 - t * 1.1))
    c = np.stack([cx, cy], -1)
    tn = np.gradient(c, axis=0)
    tn /= np.linalg.norm(tn, axis=1)[:, None]
    nr = np.stack([-tn[:, 1], tn[:, 0]], -1)
    v, f, e = [], [], []
    for i in range(len(s)):
        fade = min(1, s[i] / .06) * (1 - s[i]) ** .8
        for j, k in enumerate((-1, -.5, 0, .5, 1)):
            v.append(tuple(c[i] + nr[i] * w[i] * k))
            e.append(fade * (1 - abs(k)) * 1.15)
    for i in range(len(s) - 1):
        for j in range(4):
            a = i * 5 + j
            f.append((a, a + 1, a + 6, a + 5))
    P._mesh(v, f, M["smoke"], {"edge": e})
    P.rng.seed("smoke")
    for k, i0, i1 in ((-.72, 3, 27), (.66, 9, 36)):
        P.stroke((c + nr * w[:, None] * k)[i0:i1], 1.5, "#8795A5", raw=True, ends=(.1, .05), rough=.15, alpha=.7)


def snow(M, t, C, z):
    """Soft flakes between us and the wood; three depths, the near ones larger, faster and drifting past us."""
    P = sheet("snow", 30)
    rng = random.Random(12)
    v, f = [], []
    W, H = 2120, 1240
    for i in range(210):
        dep = rng.random() ** 1.7
        x0, y0, ph = rng.uniform(0, W), rng.uniform(0, H), rng.uniform(0, 6.28)
        r = 1.9 + 4.6 * dep
        sx = (x0 + 26 * math.sin(t * .5 + ph) * (.4 + dep) + 7 * t) % W - 100
        sy = (y0 + (30 + 62 * dep) * t) % H - 80
        q = ellipse(C[0] + (sx - 960) / z, C[1] + (sy - 540) / z, r / z, r * .94 / z, ph, 11)
        n = len(v)
        v += [tuple(p) for p in q]
        f.append(tuple(range(n, n + 11)))
    P._mesh(v, f, M["flake2"])


def power(M, name, v):
    M[name].node_tree.nodes["power"].outputs[0].default_value = v


def draw(t, M):
    sc = bpy.context.scene
    x, y, z = view(t)
    cam = sc.camera
    cam.data.ortho_scale = 19.2 / z
    cam.location = (x / 100, -y / 100, 60)
    cam.data.clip_end = 200
    for name, f in LAYERS.items():
        r = (1 + (z - 1) * f) / z if f <= 1 else z ** (f - 1)
        o = bpy.data.objects["layer_" + name]
        o.scale = (r, r, 1)
        o.location = (x / 100 * (1 - r), -y / 100 * (1 - r), 0)
    # lights breathe slowly, each group in its own time; they never go out
    for i in range(GROUPS):
        power(M, f"glow{i}", .72 + .20 * math.sin(t * (1.15 + .17 * i) + i * 1.9))
    power(M, "glow_star", .86 + .08 * math.sin(t * 1.3))
    close = max(0.0, math.log(z) / math.log(ZOOM))
    power(M, "glow_win", (.62 - .46 * close) + .04 * math.sin(t * .9 + 1))
    power(M, "glow_tree", .50 + .03 * math.sin(t * .7))
    smoke(M, t)
    snow(M, t, (x, y), z)


speech.narrator("01-1", "baum", HOLD + 2.5)
PARTS = {"baum": Part(LENGTH, draw, still=still)}
