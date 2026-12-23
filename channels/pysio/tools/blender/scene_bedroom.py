"""Bedroom scene: Pysio wakes up, stands up, walks to the door and climbs the winding stairs.

The timing tables at the top are the place to change the acting. `pose(t)` works out the whole
figure for any moment from the tables alone; `build()` bakes it into a normal, editable .blend.

    blender -b --factory-startup -P scene_bedroom.py -- --blend scene.blend
    blender -b scene.blend -P render_frames.py -- ...          (see render.py)
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Euler, Matrix, Quaternion, Vector

import paintkit as pk
import pysio_rig as pr
import set_bedroom as sb
from set_bedroom import BED, DOOR, FIRST, OUT, PHI0, SHAFT, STEP_A, STEP_H

FPS = 24
LENGTH = 30.5
Z = Vector((0, 0, 1))
BX = (BED.to_3x3() @ Vector((1, 0, 0))).normalized()      # towards the foot of the bed
BY = (BED.to_3x3() @ Vector((0, 1, 0))).normalized()      # away from us
NEAR = -BY


# ------------------------------------------------------------------ timing curves
def ease(x):
    x = min(1.0, max(0.0, x))
    return x * x * x * (x * (6 * x - 15) + 10)


def out(x):
    return 1 - (1 - min(1.0, max(0.0, x))) ** 3


def back(x):
    """Soft start, slight overshoot, settles."""
    x = min(1.0, max(0.0, x))
    return ease(x / .74) + (.055 * math.sin(math.pi * (x - .62) / .38) ** 2 if x > .62 else 0.0)


EASE = {"io": ease, "out": out, "back": back, "lin": lambda x: min(1.0, max(0.0, x)), "in": lambda x: min(1.0, max(0.0, x)) ** 2.2}


def tr(t, keys):
    """Table of (time, value[, ease into this key])."""
    if t <= keys[0][0]:
        return keys[0][1]
    for a, b in zip(keys, keys[1:]):
        if t < b[0]:
            k = EASE[b[2] if len(b) > 2 else "io"]((t - a[0]) / (b[0] - a[0]))
            if hasattr(a[1], "lerp"):
                return a[1].lerp(b[1], k) if isinstance(a[1], Vector) else a[1].slerp(b[1], k)
            if isinstance(a[1], tuple):
                return tuple(x + (y - x) * k for x, y in zip(a[1], b[1]))
            return a[1] + (b[1] - a[1]) * k
    return keys[-1][1]


def basis(up, fwd):
    """Rotation with his up axis along `up`, looking along `fwd`."""
    z = up.normalized()
    y = -(fwd - z * fwd.dot(z)).normalized()
    return Matrix((y.cross(z), y, z)).transposed().to_quaternion()


def yaw_of(d):
    return math.atan2(d.x, -d.y)


# ------------------------------------------------------------------ the way to the stairs
R_STAIR = .92
WALK = [BED @ Vector((.35, -1.20, 0)), Vector((-1.35, -.78, 0)), Vector((-.62, -1.05, 0)), Vector((.12, -.52, 0)),
        Vector((.88, .72, 0)), Vector((1.62, 2.02, 0)), DOOR - OUT * .35, DOOR + OUT * .18]


def catmull(p, n=24):
    q = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]
    res = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]
        for k in range(n):
            t = k / n
            res.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return res + [p[-1]]


def _line():
    arc0 = PHI0 - .16
    pts = catmull(WALK + [sb.stair_point(arc0, R_STAIR)])
    first = FIRST - .5 * STEP_A
    s0 = None
    a = arc0
    while a > first - 20 * STEP_A:
        a -= .04
        if s0 is None and a <= first:
            a = first
            s0 = len(pts)
        pts.append(sb.stair_point(a, R_STAIR))
    ln = [0.0]
    for p, q in zip(pts, pts[1:]):
        ln.append(ln[-1] + (q - p).length)
    return pts, np.array(ln), ln[s0]


LINE, LINE_S, S_STAIR = _line()
N_FLOOR = 21                              # steps from the bed to the first tread
L_FLOOR, L_STAIR = S_STAIR / N_FLOOR, STEP_A * R_STAIR


def at(q):
    """Ground point after q steps (q = N_FLOOR is the middle of the first tread)."""
    s = q * L_FLOOR if q < N_FLOOR else S_STAIR + (q - N_FLOOR) * L_STAIR
    s = max(0.0, min(s, LINE_S[-1] - 1e-4))
    i = int(np.searchsorted(LINE_S, s, side="right")) - 1
    return LINE[i].lerp(LINE[i + 1], (s - LINE_S[i]) / (LINE_S[i + 1] - LINE_S[i]))


def heading(q):
    return (at(q + .5) - at(max(0, q - .5))).normalized()


def tread(k):
    """Height of the ground under the k-th step."""
    return max(0, k - N_FLOOR + 1) * STEP_H


# steps walked so far; he stops on the third tread to wave
T_WALK, T_WAVE, T_GO = 13.2, 22.7, 25.4
Q_WAVE = N_FLOOR + 2
STEPS = [(T_WALK, 0.0), (T_WALK + .7, 1.0, "in"), (T_WALK + 7.7, 19.0, "lin"), (T_WAVE - .7, Q_WAVE - 1.0, "lin"),
         (T_WAVE, float(Q_WAVE), "out"), (T_GO, float(Q_WAVE)), (T_GO + .7, Q_WAVE + 1.0, "in"), (T_GO + 6.4, Q_WAVE + 12.0, "lin")]


def foot(q, side):
    """Planted while the body passes over it, one arc through the air in between."""
    k = math.floor((q + .5 - side) / 2) * 2 + side          # the step this foot stands on (or leaves)
    f = q - (k + .5)

    def plant(k):
        w = .165 if k < N_FLOOR else .135
        h = heading(max(k, 0))
        side_v = Vector((-h.y, h.x, 0)) * (w if side else -w)  # odd steps are his left foot
        p = at(max(k, 0)) + side_v
        p.z = tread(k)
        return p, h
    a, ha = plant(k)
    if f <= 0:
        return a, ha, 0.0
    b, hb = plant(k + 2)
    e = ease(f)
    p = a.lerp(b, e)
    rise = b.z - a.z
    p.z = a.z + rise * ease(min(1, f * 1.7)) + math.sin(math.pi * f) * (.085 + .10 * abs(rise))
    return p, ha.lerp(hb, e).normalized(), math.sin(math.pi * f)


# ------------------------------------------------------------------ acting tables
LIE_UP = (-BX * math.cos(math.radians(15)) + Z * math.sin(math.radians(15))).normalized()
LIE_F = Z * .42 + NEAR * .91
LIE = basis(LIE_UP, LIE_F)
SIT = basis((Z - BX * .10).normalized(), NEAR * .80 + BX * .62)
SIT_REACH = basis((Z + BX * .10).normalized(), NEAR * .45 + BX * .9)
EDGE = basis(Z, NEAR + BX * .18)

ROT = [(0, LIE), (3.7, LIE), (4.0, basis(LIE_UP - Z * .06, LIE_F)), (5.0, SIT, "back"), (8.4, SIT), (8.9, SIT_REACH),
       (9.5, SIT), (9.9, SIT), (10.8, EDGE), (12.0, EDGE), (12.7, basis(Z, Vector((.10, -1, 0)))), (13.0, basis(Z, Vector((.10, -1, 0))))]
# centre of the lowest snowball in bed coordinates
LOW = [(0, Vector((-.02, -.02, .80))), (3.9, Vector((-.02, -.02, .80))), (4.9, Vector((-.06, .0, .915))), (9.8, Vector((-.06, .0, .915))),
       (10.35, Vector((.16, -.20, 1.0))), (10.85, Vector((.35, -.42, .915)))]
HOP = (11.30, 11.86)

SQUASH = [(0, 0.0), (10.9, 0.0), (11.25, .13), (11.52, -.10), (11.82, -.05), (12.0, .19), (12.38, -.05), (12.6, .02), (12.8, 0.0)]
CHEST = [(0, (.05, 0, 0)), (3.7, (.05, 0, 0)), (4.3, (.30, 0, 0)), (5.0, (.0, 0, 0)), (5.35, (.08, 0, 0)), (6.0, (-.20, 0, 0)), (6.7, (-.16, 0, 0)),
         (7.2, (.04, 0, 0)), (8.4, (0, 0, 0)), (8.8, (.20, 0, .15)), (9.3, (.16, 0, .20)), (9.8, (0, 0, 0)), (10.9, (.05, 0, 0)), (11.25, (.22, 0, 0)),
         (11.55, (-.06, 0, 0)), (12.02, (.20, 0, 0)), (12.4, (-.07, 0, 0)), (12.8, (0, 0, 0))]
HEAD = [(0, (-.10, .06, .10)), (2.7, (-.10, .06, .10)), (3.2, (-.08, .02, .0)), (3.8, (-.05, 0, 0)), (4.3, (.25, 0, 0)), (5.0, (.0, 0, -.2)), (5.35, (.08, 0, -.1)),
        (6.0, (-.24, .06, -.1)), (6.7, (-.20, -.05, -.1)), (7.2, (.10, 0, -.1)), (7.6, (0, 0, -.1)), (7.95, (.0, .05, .55)), (8.45, (.0, .05, .55)),
        (8.8, (.22, 0, .10)), (9.4, (.15, 0, .15)), (9.8, (0, 0, 0)), (10.8, (0, 0, 0)), (11.1, (.38, 0, 0)), (11.35, (.05, 0, 0)), (11.6, (-.10, 0, 0)),
        (12.02, (.20, 0, 0)), (12.4, (-.10, 0, 0)), (12.8, (0, .08, 0))]
EYES = [(0, 0.0), (2.55, 0.0), (2.95, .55), (3.2, .50), (3.30, 0.0), (3.42, 0.0), (3.65, 1.0, "out"), (5.35, 1.0), (5.65, 0.0), (6.8, 0.0), (7.05, 1.0),
        (10.85, 1.0), (11.5, 1.1), (11.88, .55), (12.15, 1.0)]
BLINKS = [4.55, 7.55, 8.65, 9.75, 10.7, 14.6, 16.9, 19.2, 21.6, 25.1, 26.6]
GAZE = [(0, (0, 0)), (2.9, (0, .2)), (3.75, (.3, .3)), (4.2, (0, 0)), (7.55, (0, 0)), (7.75, (.95, .15)), (8.45, (.95, .15)), (8.6, (.35, -.8)), (9.4, (.6, -.6)),
        (9.7, (0, 0)), (10.8, (0, 0)), (10.95, (.1, -.95)), (11.35, (.1, -.6)), (11.95, (0, 0))]
MOUTH = [(0, 0.0), (5.25, 0.0), (5.75, .55), (6.1, 1.12), (6.6, 1.05), (6.95, .12), (7.05, 0.0), (11.3, 0.0), (11.5, .5), (11.85, .35), (12.05, .0),
         (12.35, .85), (12.75, .80), (13.0, 0.0), (T_WAVE + .2, 0.0), (T_WAVE + .5, .62), (T_GO - .5, .55), (T_GO - .25, 0.0)]
SMILE = [(0, .8), (3.6, .8), (5.2, .55), (7.1, .7), (7.7, 1.05), (10.9, .9), (11.2, .55), (11.6, .9), (12.3, 1.1)]
BROW = [(0, .1), (2.6, .1), (3.0, .5), (3.6, .25), (5.3, .2), (6.1, .9), (6.8, .6), (7.2, .2), (7.75, .8), (8.4, .4), (10.9, .2), (11.45, 1.0), (12.0, .3), (12.4, .8), (13, .3),
        (T_WAVE + .3, .3), (T_WAVE + .6, .9), (T_GO, .3)]

# blanket: where its top edge lies (bed x) and how far it has been pushed together
B_EDGE = [(0, -.60), (3.9, -.60), (4.9, .05), (8.75, .05), (9.15, .38, "in"), (9.55, .80, "out"), (9.8, .84)]
B_LIFT = [(0, 0.0), (8.7, 0.0), (9.1, 1.0), (9.5, .5), (9.8, 0.0)]


def local(p, v):
    return p["pos"] + p["rot"] @ v


def blend(a, b, k):
    return a.lerp(b, k)


def blanket_edge(t, c):
    """Point on the blanket's top edge (world), c = -1 (our side) .. 1."""
    return BED @ blanket_point(t, 0.0, c * .42)


def pose(t):
    p = dict(pr.REST)
    q = tr(t, STEPS)
    walking = t >= T_WALK
    # --- body
    if not walking:
        p["rot"] = tr(t, ROT)
        up = p["rot"] @ Z
        c = BED @ tr(t, LOW)
        if t < 3.6:         # slow sleeping breath
            c = c + Z * .008 * math.sin(t * 2 * math.pi / 2.6)
        p["pos"] = c - up * pr.LOW_C.z
        if t > HOP[0]:
            k = min(1, (t - HOP[0]) / (HOP[1] - HOP[0]))
            a, b = BED @ LOW[-1][1] - Z * pr.LOW_C.z, WALK[0]
            p["pos"] = a.lerp(b, k)
            p["pos"].z = a.z * (1 - k * k) + .25 * math.sin(math.pi * k) * (1 - .35 * k)
        lean = roll = 0.0
    else:
        g = at(q)
        k = math.floor(q + .5)
        h0, h1 = tread(k), tread(k + 1)
        f = q - k                                           # -.5 .. .5 around the standing foot
        g.z = h0 + (h1 - h0) * ease((f - .08) / .84) if f > 0 else tread(k - 1) + (h0 - tread(k - 1)) * ease((f + .92) / .84)
        go = min(1, (t - T_WALK) / .5) * (1 - ease((t - T_WAVE + .35) / .4) * (1 - ease((t - T_GO) / .5)))
        sway = math.cos(math.pi * q)                        # +1 on even steps: weight on his right foot
        g.z += go * .040 * abs(math.cos(math.pi * q)) - go * .012
        h = heading(q)
        yw = yaw_of(h)
        y0 = yaw_of(Vector((.10, -1, 0)))
        d = (yw - y0 + math.pi) % (2 * math.pi) - math.pi
        yw = y0 + d * ease((t - T_WALK + .1) / .75)
        turn = ease((t - T_WAVE + .25) / .6) * (1 - ease((t - T_GO + .30) / .65))
        yw -= 1.75 * turn                                   # turns round to us over his right shoulder
        lean = .05 * go + (.05 * go if q > N_FLOOR - 1 else 0)
        roll = -.085 * sway * go
        p["rot"] = Quaternion((0, 0, 1), yw + .07 * go * math.sin(math.pi * q)) @ Euler((lean, roll, 0)).to_quaternion()
        side = p["rot"] @ Vector((1, 0, 0))
        p["pos"] = g - side * .030 * sway * go
        p["go"], p["turn"] = go, turn
    p["squash"] = tr(t, SQUASH)
    if walking:
        p["squash"] += p["go"] * .022 * math.cos(2 * math.pi * q + math.pi)
    br = .012 * math.sin(t * 2 * math.pi / 2.4)              # breathing never stops
    ch, hd = tr(t, CHEST), tr(t, HEAD)
    p["chest"] = (ch[0] + br, ch[1], ch[2])
    p["head"] = (hd[0] - br * .6, hd[1], hd[2])
    if walking:
        s = math.sin(math.pi * q)
        tn = p["turn"]
        look = tr(t, [(T_WALK, 0.0), (14.5, .0), (14.9, -.85), (15.9, -.85), (16.4, 0.0)])     # a short glance at us
        p["chest"] = (br + .02, .05 * math.cos(math.pi * q) * p["go"], -.10 * s * p["go"] - .30 * tn)
        p["head"] = (-br * .6 - .04 - .10 * (q > N_FLOOR - 3) * (1 - tn) * ease((q - N_FLOOR + 3) / 2), .06 * math.cos(math.pi * q) * p["go"] + .10 * tn,
                     look - .38 * tn + .05 * s * p["go"])
    # --- feet
    ft, fr = [], []
    for i, sg in enumerate((-1, 1)):
        if walking:
            a, h, lift = foot(q, i)
            rest = p["pos"] + p["rot"] @ Vector((sg * .19, -.12, 0))
            rest.z = a.z
            k = ease((t - T_WALK) / .45)
            a = rest.lerp(a, k) if k < 1 else a
            if p["turn"] > 0:
                rest.z = tread(Q_WAVE)
                u = min(1, max(0, p["turn"] * 1.5 - .5 * i))
                a = a.lerp(rest, u) + Z * .07 * math.sin(math.pi * u)
            ft.append(a + Z * pr.FOOT_Z)
            hw = yaw_of(h)
            d = (hw - yaw_of(p["rot"] @ Vector((0, -1, 0))) + math.pi) % (2 * math.pi) - math.pi
            fr.append(Quaternion((0, 0, 1), hw - d * max(1 - k, p["turn"]) + sg * .14) @ Euler((.35 * lift, 0, 0)).to_quaternion())
        else:
            rest = local(p, Vector((sg * .19, -.12, pr.FOOT_Z)))
            dang = tr(t, [(0, 1.0), (11.42, 1.0), (11.76, 0.0)])
            kick = .16 * math.sin(t * 7 + i * math.pi) * tr(t, [(10.6, 0.0), (10.8, 1.0), (11.15, 1.0), (11.3, 0.0)])
            v = Vector((sg * .185, -.44, .13)) + Vector((0, -.05 * kick, .10 * kick))
            ft.append(rest.lerp(local(p, v), dang))
            fr.append(p["rot"] @ Euler((dang * -1.05 + kick, 0, sg * .14)).to_quaternion())
    if not walking and t > HOP[1]:
        for i, sg in enumerate((-1, 1)):
            w = WALK[0] + EDGE.slerp(p["rot"], ease((t - 12.0) / .7)) @ Vector((sg * .19, -.12, 0))
            ft[i] = Vector((w.x, w.y, pr.FOOT_Z + .05 * math.sin(math.pi * min(1, max(0, (t - 12.05 - .22 * i) / .3)))))
    p["feet"], p["footrot"] = ft, fr
    # --- hands (world points; tables hold his own coordinates)
    hands, palm = [], []
    for i, sg in enumerate((-1, 1)):
        V = lambda x, y, z: Vector((sg * x, y, z))
        lap = V(.36, -.34, .47)
        H = [(0, V(.14, -.05, .36)), (3.75, V(.14, -.05, .36)), (4.5, V(.50, -.10, .42)), (5.0, lap), (5.4, lap), (5.75, V(.36, -.42, .80)), (6.15, V(.50, -.06, 1.24)),
             (6.65, V(.53, -.02, 1.27)), (7.15, V(.46, -.28, .66)), (7.5, lap), (8.3, lap), (9.5, V(.36, -.42, .70)), (10.0, V(.42, -.16, .46)), (10.8, V(.45, -.06, .40)),
             (11.2, V(.46, .04, .42)), (11.55, V(.56, -.08, 1.02), "out"), (11.8, V(.56, -.10, .88)), (12.05, V(.47, -.12, .42)), (12.4, V(.50, -.14, .98), "back"),
             (12.75, V(.50, -.14, .94)), (13.1, V(.43, -.08, .44))]
        w = local(p, tr(t, H))
        pm = None
        grip = tr(t, [(8.3, 0.0), (8.65, 1.0), (9.2, 1.0), (9.62, 0.0)])
        if grip > 0:
            e = blanket_edge(t, (-1.12, 1.05)[i]) + Z * .07
            sh = local(p, Vector((sg * .22, 0, .82)))
            if (e - sh).length > .74:
                e = sh + (e - sh).normalized() * .74
            w = w.lerp(e, grip)
        if walking:
            sw = math.sin(math.pi * q) * p["go"]
            # arms swing against the feet
            w = local(p, V(.43, -.07 + sg * -.17 * sw, .45 + .03 * abs(sw)))
            if sg > 0:          # his left hand slides along the rail
                g = ease((q - N_FLOOR + 1.3) / 1.0) * (1 - ease(p["turn"] * 1.6))
                ph = FIRST - (q - N_FLOOR + .5) * STEP_A - .24
                r = sb.stair_point(ph, sb.RAIL_R - .02) + Z * (sb.rail_z(ph) + .06)
                w = w.lerp(r, g)
            else:
                g = ease((t - T_WAVE + .05) / .45) * (1 - ease((t - T_GO + .35) / .5))
                wv = math.sin((t - T_WAVE) * 2 * math.pi * 1.7)
                r = local(p, Vector((-.70 + .07 * wv, -.06, 1.07 + .03 * wv)))
                w = w.lerp(r, g)
                if g > 0:
                    base = p["rot"] @ Vector((.5, -1, .25))
                    pm = base.lerp(p["rot"] @ Vector((1, -.15, .1)), g)
        hands.append(w)
        palm.append(pm)
    p["hands"], p["palm"] = hands, palm
    # --- face
    e = tr(t, EYES)
    for b in BLINKS:
        if abs(t - b) < .13:
            e *= min(1, max(0, (abs(t - b) - .035) / .085))
    p["eyes"], p["gaze"] = e, tr(t, GAZE)
    if walking:
        p["gaze"] = tr(t, [(14.3, (0, .1)), (14.6, (-.8, .1)), (15.9, (-.8, .1)), (16.2, (0, .2)), (T_WAVE - .1, (0, .3)), (T_WAVE + .2, (-.35, 0)), (T_GO - .3, (-.35, 0)), (T_GO, (0, .5))])
    p["mouth"], p["smile"], p["brow"] = tr(t, MOUTH), tr(t, SMILE), tr(t, BROW)
    p["wide"] = tr(t, [(0, .8), (5.3, .75), (6.1, .9), (11.2, .7), (12.0, 1.0)])
    p["happy"] = 0.0
    for a, b in ((12.35, 12.95), (T_WAVE + .9, T_GO - .5)):      # beaming, eyes squeezed to little arches
        if a < t < b:
            p["happy"], p["eyes"] = 1.0, 0.0 if a + .1 < t < b - .1 else .3
    return p


# ------------------------------------------------------------------ blanket
_balls = {}


def drape_balls(t):
    """What lies under the blanket, in bed coordinates: (centre, radius)."""
    key = round(t, 4)
    if key not in _balls:
        inv = BED.inverted()
        rot, c = tr(t, ROT), tr(t, LOW)
        root = Matrix.LocRotScale(BED @ c - (rot @ Z) * pr.LOW_C.z, rot, None)
        ch = root @ Matrix.Translation(pr.CHEST_P) @ Euler(tr(t, CHEST)).to_matrix().to_4x4()
        k = ease((t - 9.55) / .3)
        fade = 1 - ease((t - 3.95) / .6)
        res = [(c - Z * .22 * (1 - fade), .385 * (1 - k)), (inv @ (ch @ pr.MID_C), .335 * fade), (inv @ (ch @ Vector((-.11, -.30, .16))), .15 * fade), (inv @ (ch @ Vector((-.12, -.36, -.02))), .13 * fade)]
        for sg in (-1, 1):
            res.append((inv @ (root @ Vector((sg * .185, -.46, .16))), .19 * (1 - k)))
        if t < 3.6:
            res[0] = (res[0][0] + Z * .010 * math.sin(t * 2 * math.pi / 2.6), res[0][1])
        _balls[key] = [(p, r) for p, r in res if r > .02]
    return _balls[key]


def blanket_point(t, s, w):
    """s: 0 top edge .. 1 foot end, w: signed width along the cloth. Bed coordinates."""
    xb, xf = tr(t, B_EDGE), 1.20
    pack = 1 - (xf - xb) / (xf + .60)
    xb2 = xb + .05 * math.sin(w * 4.2 + 1) + .10 * pack * math.sin(w * 2.6 + .5)
    x = xb2 + (xf - xb2) * s
    top = sb.BED_W / 2 + .03
    y = max(-top, min(top, w))
    z = sb.MATTRESS + .035
    level = z
    for c, r in drape_balls(t):
        d = math.hypot(x - c.x, y - c.y) / r
        an = math.atan2(y - c.y, x - c.x)
        h = c.z + (r * math.sqrt(1 - d * d) if d < .80 else r * (.60 - (2.3 + .55 * math.sin(6 * an + 1)) * (d - .80)))
        k = .07
        m = max(z, h)
        z = m + max(0, k - abs(z - h)) ** 2 / (4 * k)
    fold = math.sin(s * 17 * (.5 + pack) + 1.6 * math.sin(w * 3.1) + 2 * w)
    z += (.012 + .115 * pack ** 1.2) * (.5 + .5 * fold) * (1 - .5 * abs(w)) + .012 * math.sin(5 * x + 7 * w)
    z += .035 * math.exp(-(s / .05) ** 2)                      # turned-over hem
    z += tr(t, B_LIFT) * .22 * math.exp(-(s / .35) ** 2)
    over = abs(w) - top
    if over > 0:
        sg = 1 if w > 0 else -1
        r = .10
        a = min(over / r, math.pi / 2)
        y = sg * (top + r * math.sin(a) + .018 * math.sin(x * 11 + s * 5) * min(1, over * 5))
        drop = r * (1 - math.cos(a)) + max(0, over - r * math.pi / 2)
        z = z - drop * (1 + .10 * math.sin(x * 6))
        z = max(z, .10)
    elif z < level:
        z = level
    return Vector((x, y, z))


def blanket(M, bed, frames):
    NU, NV, W = 52, 74, 1.12
    b = pk.MeshB()
    b.sheet(lambda u, v: blanket_point(0, v, (u * 2 - 1) * W), NU, NV, lambda u, v: (u, v))
    ob = b.build("Blanket", M["blanket"], parent=bed)
    grid = [(j / NV, (i / NU * 2 - 1) * W) for j in range(NV + 1) for i in range(NU + 1)]
    # a stack of absolute shapes: one every few frames while it moves
    marks = [f for f in range(1, frames + 1) if f / FPS < 3.7 and f % 8 == 1 or 3.7 <= f / FPS < 5.3 and f % 2 == 1
             or 5.3 <= f / FPS < 8.6 and f % 16 == 1 or 8.6 <= f / FPS < 10.2]
    marks = sorted(set(marks) | {1})
    ob.shape_key_add(name="base", from_mix=False)
    ks = ob.data.shape_keys
    for f in marks:
        k = ob.shape_key_add(name=f"f{f}", from_mix=False)
        co = np.array([blanket_point((f - 1) / FPS, s, w)[:] for s, w in grid], dtype=np.float32)
        k.data.foreach_set("co", co.ravel())
        k.interpolation = "KEY_LINEAR"
    ks.use_relative = False
    fr = [k.frame for k in ks.key_blocks][1:]
    for f, e in zip(marks, fr):
        ks.eval_time = e
        ks.keyframe_insert("eval_time", frame=f)
    for fc in ks.animation_data.action.fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = "LINEAR"
    so = ob.modifiers.new("thick", "SOLIDIFY")
    so.thickness, so.offset = .028, 0
    return ob


# ------------------------------------------------------------------ camera: one calm, continuous take
CAM = [  # time, position, look at, lens
    (0.0, (0, -6.75, 1.95), (0, 1, 1.24), 32),
    (1.6, (0, -6.75, 1.95), (0, 1, 1.24), 32),
    (4.6, (-.85, -3.75, 2.50), (-1.58, .85, 1.14), 32),
    (8.8, (-.78, -3.60, 2.46), (-1.50, .85, 1.15), 32),
    (11.0, (-.90, -4.75, 2.05), (-1.38, .2, .98), 32),
    (13.2, (-.70, -5.15, 1.80), (-1.10, .0, .90), 32),
    (15.2, (-.10, -5.10, 1.75), (-.25, .1, .92), 32),
    (17.4, (.55, -3.75, 1.62), (.75, .9, 1.00), 32),
    (20.6, (1.62, -.75, 1.50), (2.35, 2.9, 1.08), 29),
    (22.6, (2.02, 1.25, 1.42), (2.75, 4.4, 1.40), 25),
    (25.4, (2.05, 1.45, 1.42), (2.78, 4.4, 1.42), 25),
    (28.0, (2.36, 1.70, 1.40), (3.00, 4.5, 1.66), 24),
    (30.0, (2.40, 1.80, 1.40), (3.05, 4.5, 1.76), 24),
    (30.5, (2.40, 1.81, 1.40), (3.05, 4.5, 1.76), 24),
]


def smooth_track(t, times, vals):
    """Monotone cubic through the keys: no stop-and-go, no overshoot."""
    n = len(times)
    d = [(vals[i + 1] - vals[i]) / (times[i + 1] - times[i]) for i in range(n - 1)]
    m = [0.0] + [0 if d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]) for i in range(1, n - 1)] + [0.0]
    if t <= times[0]:
        return vals[0]
    for i in range(n - 1):
        if t < times[i + 1]:
            h = times[i + 1] - times[i]
            x = (t - times[i]) / h
            return ((1 + 2 * x) * (1 - x) ** 2 * vals[i] + x * (1 - x) ** 2 * h * m[i]
                    + x * x * (3 - 2 * x) * vals[i + 1] + x * x * (x - 1) * h * m[i + 1])
    return vals[-1]


def cam_at(t):
    ts = [k[0] for k in CAM]
    ch = [smooth_track(t, ts, [float((*k[1], *k[2], k[3])[c]) for k in CAM]) for c in range(7)]
    return Vector(ch[:3]), Vector(ch[3:6]), ch[6]


def camera(scene, frames):
    c = bpy.data.cameras.new("Cam")
    c.clip_start = .05
    o = bpy.data.objects.new("Cam", c)
    scene.collection.objects.link(o)
    scene.camera = o
    arr = np.zeros((frames, 10))
    for f in range(frames):
        p, look, lens = cam_at(f / FPS)
        q = (look - p).to_track_quat("-Z", "Y")
        if f and arr[f - 1, 3:7].dot(q) < 0:
            q.negate()
        arr[f] = (*p, *q, 1, 1, 1)
        c.lens = lens
        c.keyframe_insert("lens", frame=f + 1)
    pr.keys(o, arr)
    return o


def all_poses(frames):
    """Every pose plus the follow-through of scarf and bobble (a damped pendulum)."""
    ps = [pose(f / FPS) for f in range(frames)]
    pos = [pr.Rig.frames(p)[2].translation.copy() for p in ps]
    x = v = y = u = 0.0
    dt = 1 / FPS
    for f, p in enumerate(ps):
        a = (pos[min(f + 1, frames - 1)] - pos[f] * 2 + pos[max(f - 1, 0)]) / dt ** 2
        a = p["rot"].inverted() @ a
        for _ in range(4):
            v += (-95 * x - 9 * v + 2.4 * max(-9, min(9, a.y))) * dt / 4
            x += v * dt / 4
            u += (-95 * y - 9 * u + 2.4 * max(-9, min(9, a.x))) * dt / 4
            y += u * dt / 4
        p["lag"] = (max(-.5, min(.5, x)), max(-.5, min(.5, y)))
    return ps


def build(w=1920, h=1080):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    frames = round(LENGTH * FPS)
    sc.frame_start, sc.frame_end = 1, frames
    M = sb.build(frames)
    M["blanket"] = sb.cloth("blanket", "#F3EAD2", "#C2C4BE", "#FBF6E8")
    blanket(M, bpy.data.objects["Bed"], frames)
    rig = pr.Rig()
    rig.bake(all_poses(frames))
    camera(sc, frames)
    pk.setup_render(sc, w, h)
    pk.setup_compositor(sc, w, h)
    return sc


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:]
    build()
    path = os.path.abspath(args[args.index("--blend") + 1])
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True)
    print("SAVED", path)
