"""Pysio as a posable drawing, and the key pictures of the bedroom scene (beats 02 to 05).

blender -b --factory-startup -P poses.py -- PLATEDIR OUTDIR [name,name,...]
The look follows drawn_pysio.py, which the user approved on 2026-12-22.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Vector, noise

import drawn_pysio as dp
import inkdraw as d
import paintkit as pk
import props
from inkdraw import BLUEINK, INK, Page, ellipse, inside, patch, smooth, wash
from timing import ease

SKIN = dict(color=BLUEINK, heavy=.30)
NECK = (365, 478)
SHOULDER = ((213, 590), (545, 582))         # on the left and right of the picture


def mats():
    M = {**dp.mats(), **props.mats()}
    M["mouth"] = wash("mouth", "#5B1F1C", [(16, "#3A1210", .8)], .03)
    M["tongue"] = wash("tongue", "#E0766B", [(7, "#C2574F", .7)], .03)
    M["blanket"] = wash("blanket", "#F6ECD2", [(120, "#EADDBB", .8), (62, "#D6CDB6", .75), (24, "#B9BDBB", .7)], .05, "#FDF7E6")
    M["hem"] = wash("hem", "#FBF3DE", [(26, "#E3D8BC", .8), (10, "#C4C3BA", .7)], .04)
    M["bubble"] = wash("bubble", "#FFFDF5", [(34, "#E6EDF0", .8), (12, "#C9DAE6", .7)], .02)
    M["carrot"] = wash("carrot", "#F08A24", [(34, "#DD6E1B", .8), (14, "#B9521A", .8)], .06, "#F9A849")
    M["leaf"] = wash("leaf", "#5E9F47", [(16, "#3E7A38", .8)], .1, "#86BE58")
    return M


# ------------------------------------------------------------------ face
def between(table, key):
    if isinstance(key, str):
        return table[key]
    a, b, k = table[key[0]], table[key[1]], key[2]

    def mix(u, v):
        if u is None or v is None:
            return v if k > .5 else u
        if isinstance(u, (int, float)):
            return u + (v - u) * k
        return type(u)(mix(x, y) for x, y in zip(u, v))
    return mix(a, b)


def face(P, M, eyes="open", gaze=(0, 0), wide=1.0, brows="calm", mouth="smile", low=0.0):
    """low 0 .. 1: he looks to the left, there the hat comes down over his right brow: it moves down a little, so that no piece of it sticks out."""
    P.rng.seed("face")
    for x, y, rx, ry, hx, hy in ((295, 380, 47, 36, 291, 367), (515, 363, 27, 28, 519, 357)):
        patch(P, x, y, rx, ry, M["cheek"], .1)
        P.fill(ellipse(hx, hy, 7, 3.6, -.27, 20), M["white"], grid=3)
    for cx, cy, rx, ry, px, py, prx, pry in ((333, 314, 27.5, 35.5, 332, 327, 14.3, 20), (455, 295, 24, 32.8, 449, 306, 13, 18.4)):
        if eyes == "open":
            k = wide
            P.fill(ellipse(cx, cy - 1, (rx + 4.5) * k, (ry + 4.5) * k, -.04), M["eyeblue"], grid=5)
            P.fill(ellipse(cx, cy, rx * k, ry * k, -.04), M["white"], grid=5)
            a = np.linspace(math.radians(128), math.radians(412), 14)
            P.stroke([(cx + rx * k * math.cos(t), cy + ry * k * math.sin(t)) for t in a], 4.4, ends=(.15, .1), rough=.12)
            x, y, s = px + gaze[0], py + gaze[1], 1 - max(0, k - 1) * 1.2
            u, v = (x - cx) / (rx * k - prx * s * .9), (y - cy) / (ry * k - pry * s * .9)        # the pupil never leaves the eye
            far = math.hypot(u, v)
            if far > 1:
                x, y = cx + (x - cx) / far, cy + (y - cy) / far
            P.fill(ellipse(x, y, prx * s, pry * s, -.06), M["black"], grid=3)
            P.fill(ellipse(x - .6, y - pry * s * .48, 4 * s, 5.6 * s, 0), M["white"], grid=2)
        else:
            up = -1 if eyes == "happy" else 1
            P.stroke([(cx - rx * .95, cy + 8 - 2 * up), (cx - rx * .5, cy + 8 + 11 * up), (cx + 1, cy + 7 + 15 * up), (cx + rx * .55, cy + 5 + 10 * up), (cx + rx * .98, cy + 3 - 3 * up)], 6.2, ends=(.25, .2), rough=.14)
    if eyes == "open" and wide <= 1:
        P.stroke([(302, 349), (327, 346), (352, 353)], 2.8, ends=(.2, .15))
    b = between({"calm": ([(289, 274), (297, 257), (313, 242), (336, 239)], [(429, 226), (444, 218), (461, 225), (475, 241)]),
         "worried": ([(284, 268), (304, 262), (324, 247), (337, 226)], [(427, 208), (440, 223), (460, 232), (481, 233)]),
         "up": ([(287, 266), (297, 248), (314, 235), (337, 233)], [(428, 218), (443, 209), (461, 215), (476, 231)]),
         "sleep": ([(294, 280), (304, 268), (320, 260), (338, 259)], [(430, 243), (444, 238), (459, 243), (471, 254)])}, brows)
    P.stroke(b[0], 8.6, ends=(.25, .55), rough=.16)
    P.stroke([(x - 3 * low, y + (17 + 5 * i) * low) for i, (x, y) in enumerate(b[1])] if low else b[1], 8.0, ends=(.5, .25), rough=.16)
    smile_ = [(339, 415), (364, 431), (393, 438), (423, 436), (451, 426), (474, 409)]
    talk = mouth[1:] if mouth[0] == "talk" else None           # ("talk", half width, half height)
    if talk:
        mouth = "talk"
    dots = between({"talk": [(343, 419), (365, 432) if talk and talk[0] < 18.5 else None, None, None, (452, 421) if talk and talk[0] < 18.5 else None, (472, 405)], "smile": smile_, "hmm": [(352, 424), (372, 431), (393, 433), (415, 429), (437, 420), (457, 410)], "sleep": [(x, y - 1) for x, y in smile_], "worried": [(344, 436), (367, 423), (394, 416), (422, 413), (449, 416), (472, 424)],
            "oh": [(345, 421), (366, 432), None, None, (452, 420), (471, 406)], "yawn": [(336, 414), None, None, None, None, (478, 398)],
            "laugh": [(338, 412), None, None, None, None, (476, 402)]}, mouth)
    if not isinstance(mouth, str):
        mouth = "" if mouth[2] > .15 else mouth[0]
    if mouth in ("oh", "yawn"):
        cx, cy, rx, ry = (408, 424, 17, 21) if mouth == "oh" else (408, 420, 35, 44)
        m = ellipse(cx, cy, rx, ry, -.12)
        P.fill(m, M["mouth"], (0, -1), 4)
        P.fill(ellipse(cx + 1, cy + ry * .58, rx * .62, ry * .33, -.12), M["tongue"], grid=3)
        P.stroke(m[::2], 5.0, closed=True)
    if talk:
        w, h = talk
        m = ellipse(409, 423, w, h, -.12)
        P.fill(m, M["mouth"], (0, -1), 4)
        if h > 11:
            P.fill(ellipse(410, 423 + h * .56, w * .62, h * .34, -.12), M["tongue"], grid=3)
        P.stroke(m[::2], 5.0, closed=True)
    if mouth == "laugh":
        m = [(358, 414), (384, 423), (410, 424), (436, 416), (458, 402), (454, 430), (436, 450), (411, 457), (386, 450), (366, 434)]
        P.fill(smooth(m, True), M["mouth"], (0, -1), 4)
        P.fill(smooth([(380, 443), (398, 434), (420, 432), (440, 440), (430, 450), (411, 455), (394, 452)], True), M["tongue"], grid=3)
        P.stroke(m, 5.0, closed=True)
    for q in dots:
        if q:
            e = ellipse(q[0], q[1], 8.8, 7, .1, 14)
            e += np.array([[P.rng.uniform(-.5, .5), P.rng.uniform(-.5, .5)] for _ in e])
            P.fill(smooth(e, True, 1.5), M["black"], grid=3)
            P.stroke([(q[0] - 3, q[1] - 2), (q[0] + 1, q[1] - 3.4), (q[0] + 4, q[1] - 1.5)], 1.4, "#7A7068", (.2, .1))
    if mouth in ("smile", "sleep"):
        P.stroke([(308, 407), (318, 397), (334, 391)], 4.8, ends=(.35, .15))
        P.stroke([(320, 397), (326, 402), (331, 407)], 4.4, ends=(.6, .3))
        P.stroke([(486, 381), (493, 384), (501, 388)], 4.4, ends=(.3, .3))
        P.stroke([(494, 384), (491, 391), (488, 396)], 4.0, ends=(.6, .2))
    if mouth != "yawn":
        P.stroke([(397, 463), (413, 468), (433, 461)], 4.0, "#AFC7DD", (.1, .1), alpha=.9)


def carrot_nose(P, M, wiggle=0.0):
    """The carrot where it belongs: thick end in the face, tip up to the right."""
    P.rng.seed("nose")
    P.stroke([(388, 384), (404, 402), (430, 404)], 9, "#C6D8E8", (.1, .1), rough=.1)
    with P.move((408, 374), rot=-.24 + wiggle):
        b = [(384, 372), (388, 352), (406, 344), (440, 347), (482, 356), (520, 367), (538, 374), (524, 381), (484, 391), (440, 401), (406, 404), (388, 394)]
        P.fill(smooth(b, True), M["carrot"], (-.25, .97))
        P.stroke([(410, 354), (438, 355), (468, 361)], 7, "#FDB968", (.1, .1), rough=.15)
        P.stroke(b, 6.2, closed=True, heavy=.25)
        for c in ([(424, 346), (430, 356), (428, 366)], [(462, 352), (467, 361), (465, 369)], [(444, 400), (439, 390), (441, 382)], [(484, 391), (480, 383), (482, 377)]):
            P.stroke(c, 3.0, "#A8481A", (.7, .1), rough=.2)


def _table(rows):
    y, x = zip(*rows)
    return lambda q: np.interp(q, y, x)


# the balls he is made of: middle and half width at every height
HEAD_R = _table([(230, 530), (255, 530), (298, 548), (335, 554), (368, 550), (406, 537), (438, 514), (466, 478)])
HEAD_L = _table([(230, 214), (276, 214), (316, 190), (354, 186), (394, 191), (430, 209), (462, 240), (482, 280)])
HEAD_BALL = (lambda y: (HEAD_R(y) + HEAD_L(y)) / 2), (lambda y: (HEAD_R(y) - HEAD_L(y)) / 2 - 3)
BELLY_BALL = (lambda y: y * 0 + 378), _table([(560, 190), (700, 188), (745, 214), (800, 234), (860, 234), (940, 200)])


def hat(P, M, turn=0.0):
    """The hat is drawn for a face that looks to the right. Looking to the left he wears its mirror image; on the way there both
    sit level with the bobble in the middle, so one goes over into the other."""
    k = min(1.0, max(0.0, -turn / .62))
    if k == 0:
        return dp.hat(P, M)
    left = k >= .5
    level = ease(2 * k) if not left else 1 - ease(2 * k - 1)
    with P.move((369, 330), rot=(-1 if left else 1) * .33 * level, flip=left):
        dp.hat(P, M, 34 * level)


HEAD_OUT = [(530, 255), (548, 298), (554, 335), (550, 368), (537, 406), (514, 438), (478, 466), (430, 486), (380, 493), (328, 492), (280, 482), (240, 462), (209, 430),
            (191, 394), (186, 354), (190, 316), (214, 276), (262, 238), (320, 212), (400, 198), (475, 212)]


def head_out(turn):
    """Outline of his head. It fits under the hat only on the side for which it was drawn: with the hat it goes over into its mirror image."""
    k = min(1.0, max(0.0, -turn / .62))
    if k == 0:
        return HEAD_OUT
    c = smooth(HEAD_OUT, True) - (370, 345)
    a, r = np.arctan2(c[:, 1], c[:, 0]), np.hypot(c[:, 0], c[:, 1])
    o = np.argsort(a)
    far = lambda x: np.interp(x, a[o], r[o], period=2 * math.pi)
    x = np.linspace(-.55, -.55 + 2 * math.pi, 26, endpoint=False)
    q = far(x) * (1 - k) + far(math.pi - x) * k
    return [(370 + d_ * math.cos(b), 345 + d_ * math.sin(b)) for b, d_ in zip(x, q)]


def head(P, M, rot=0.0, shift=(0, 0), turn=0.0, **ex):
    """turn: how far he looks to the right (minus: to the left) in radians; up to about 1.8, then take back_head()."""
    carrot = ex.pop("nose", None)               # None: no nose, else how much it wiggles
    P.rng.seed("head")
    with P.move(NECK, (NECK[0] + shift[0], NECK[1] + shift[1]), rot):
        h = head_out(turn)
        P.fill(smooth(h, True), M["snow"], (-.88, .47))
        P.stroke(h[:16] if turn >= 0 else h, 7.4, ends=(.35, .4), closed=turn < 0, **SKIN)          # level or mirrored, the hat leaves more of the head free
        for i in range(5 if turn >= -.12 else 0):          # looking to the left they would lie in his face
            x = 192 + i * 7
            P.stroke([(x + 3, 360 - i * 13), (x + 14, 336 - i * 11), (x + 28, 310 - i * 6)], 1.9, BLUEINK, (.3, .05), rough=.25)
        hat(P, M, turn)
        with P.round(*HEAD_BALL, turn):         # the face goes round the ball
            face(P, M, low=min(1.0, max(0.0, -turn / .62)), **ex)
        if carrot is not None:
            carrot_nose(P, M, carrot)


# ------------------------------------------------------------------ limbs
def fold(a, b, c):
    """Angle at b in degrees."""
    u, v = np.subtract(a, b), np.subtract(c, b)
    return math.degrees(math.acos(max(-1, min(1, float(u @ v / (np.linalg.norm(u) * np.linalg.norm(v) + 1e-6))))))


def puffs(P, n, size=4.2, key="arm"):
    """Soft bumps along an edge, as if patted together from snow. The same edge gets the same bumps in every drawing."""
    off = sum(map(ord, key)) % 97
    return np.array([size * noise.noise(Vector((off + i / max(n - 1, 1) * 4.6, 1.7, .3))) for i in range(n)])


def fluff(P, c, r, key, fore=None, which=False):
    """A few tiny snow strokes just inside the outline. fore: which circles are beyond the elbow; then only those (which) or only the others."""
    n = len(c)
    t = np.gradient(c, axis=0)
    t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9
    nr = np.stack([-t[:, 1], t[:, 0]], -1)
    P.rng.seed(key)
    for f in (.30, .46, .64, .80):
        i = min(n - 2, int((f + P.rng.uniform(-.03, .03)) * n))
        s = 1 if P.rng.random() < .5 else -1
        if fore is not None and fore[i] != which:
            P.rng.random()                  # the others stay where they are
            continue
        q, d_, m = c[i] + nr[i] * r[i] * .60 * s, t[i], nr[i] * s
        P.stroke([q - d_ * 7, q + m * 4, q + d_ * 7], 2.2, "#8FAECB", (.15, .1), rough=.2)


def limb(P, M, a, b, ra, rb, round_a, round_b):
    """Straight piece of arm with round ends where it meets the elbow."""
    a, b = np.array(a, float), np.array(b, float)
    d_ = (b - a) / np.linalg.norm(b - a)
    n = np.array([-d_[1], d_[0]])
    turn = [i * math.pi / 8 for i in range(1, 8)]
    w = (ra + rb) / 2 + 5                                    # fuller in the middle
    pts = [a + n * ra, a + (b - a) * .3 + n * (w + 1), a + (b - a) * .68 + n * (w - 1), b + n * rb]
    if round_b:
        pts += [b + n * rb * math.cos(t) + d_ * rb * math.sin(t) for t in turn]
    k = len(pts)
    pts += [b - n * rb, a + (b - a) * .62 - n * (w + 1), a + (b - a) * .28 - n * (w - 1), a - n * ra]
    if round_a:
        pts += [a - n * ra * math.cos(t) - d_ * ra * math.sin(t) for t in turn]
    P.fill(smooth(pts, True), M["limb"], (-.35, .94), 5)
    line = pts[:k + 4] if round_b else pts[k:] + pts[:4]
    P.stroke(line, 6.6, ends=(.2, .5) if round_b else (.5, .5), **SKIN)


CHEST = [(205, 515), (192, 575), (185, 640), (196, 692), (240, 722), (310, 736), (390, 739), (460, 731), (522, 712), (557, 684), (573, 640), (576, 590),
         (566, 550), (540, 518), (450, 490), (300, 490)]


def _tube(s, e, w, w0, w1):
    """The arm as a row of circles: middles, half widths, how far along (0 shoulder .. 1 wrist), and which one is the elbow."""
    s, e, w = (np.array(q, float) for q in (s, e, w))
    a, b = e + (s - e) * .42, e + (w - e) * .42              # the elbow is a soft bend, never a corner
    u = np.linspace(0, 1, 15)[:, None]
    if fold(s, e, w) < 50:                                   # folded sharply it turns within a tiny piece: the circles go where it turns, or the elbow gets corners
        f = np.linspace(0, 1, 801)[:, None]
        way = 2 * (1 - f) * (e - a) + 2 * f * (b - e)
        turned = np.concatenate([[0], np.cumsum(np.abs(np.diff(np.unwrap(np.arctan2(way[:, 1], way[:, 0])))))])
        run = np.concatenate([[0], np.cumsum(np.linalg.norm(way[1:], axis=1))])
        u = np.interp(np.linspace(0, 1, 15), .75 * turned / max(turned[-1], 1e-9) + .25 * run / max(run[-1], 1e-9), f[:, 0])[:, None]
    c = np.vstack([np.linspace(s, a, max(3, int(np.linalg.norm(a - s) / 7)), endpoint=False), (1 - u) ** 2 * a + 2 * u * (1 - u) * e + u * u * b, np.linspace(b, w, max(3, int(np.linalg.norm(w - b) / 7)))[1:]])
    k = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
    k /= k[-1]
    r = w0 + (w1 - w0) * k + 4 * np.sin(math.pi * k)
    return c, r, k, int(np.argmin(np.linalg.norm(c - np.array(e, float), axis=1)))


def _within(p, c, r):
    """How deep points lie inside a row of circles (negative: outside)."""
    return (r[None] - np.sqrt(((p[:, None] - c[None]) ** 2).sum(-1))).max(1)


def _snow_arm(c, r, k, elbow, fore_only=False, grid=6.0):
    """Shape of the arm for painting, and how far every point of it is from the shadow side. At the shoulder it goes on into the chest: no edge, no shadow.

    fore_only: the same shape and shadow, but only what lies beyond the elbow; it fits without a seam on the whole arm."""
    n, chest = len(c), smooth(CHEST, True)
    d_ = np.array((-.35, .94))
    V, F, far = [], [], []
    for i in range(0, n - 1, 5):                    # short pieces that overlap, so that nothing folds over at the elbow
        j = min(n - 1, i + 6)
        t = np.gradient(c[i:j + 1], axis=0)
        t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9
        nr = np.stack([-t[:, 1], t[:, 0]], -1)
        cap = lambda m, u, v, q: [c[m] + r[m] * (math.cos(a) * u + math.sin(a) * v) for a in [q * math.pi / 7 for q in range(1, 7)]]
        poly = np.vstack([c[i:j + 1] + nr * r[i:j + 1, None], cap(j, nr[-1], t[-1], 1), (c[i:j + 1] - nr * r[i:j + 1, None])[::-1], cap(i, -nr[0], -t[0], 1)])
        v, f, _ = Page._fill(poly, (-.35, .94), grid)
        F += [tuple(q + sum(map(len, V)) for q in face_) for face_ in f]
        V.append(v)
    v = np.vstack(V)
    at = k[np.argmin(((v[:, None] - c[None]) ** 2).sum(-1), 1)]
    if fore_only:
        F = [f for f in F if min(at[q] for q in f) > k[elbow]]
    steps = np.arange(0, 84, 4.0)
    p = (v[:, None] + steps[None, :, None] * d_).reshape(-1, 2)
    fore = _within(p, c[elbow:], r[elbow:]).reshape(len(v), -1)
    whole = np.maximum(_within(p, c, r), np.where(inside(chest, p), 9.0, -9.0)).reshape(len(v), -1)

    def out(depth):                                 # the first place where one steps out of it
        o = depth < 0
        i = np.where(o.any(1), o.argmax(1), len(steps) - 1)
        a = np.take_along_axis(depth, np.maximum(i - 1, 0)[:, None], 1)[:, 0]
        b = np.take_along_axis(depth, i[:, None], 1)[:, 0]
        return np.where(i > 0, steps[np.maximum(i - 1, 0)] + 4.0 * np.clip(a / np.maximum(a - b, 1e-6), 0, 1), 0.0)
    m = np.clip((at - k[elbow] + .06) / .16, 0, 1)
    return v, F, out(whole) * (1 - m) + out(fore) * m


def arm(P, M, s, e, w, point, thumb=None, size=.96, kind=None, w0=44, w1=36, roll=None, name=None, grip=0.0, part="all", tuck=0.0):
    """Soft tube of snow from shoulder s over elbow e to wrist w; the mitten looks along `point`. roll: see mitten(); None = as it is natural.

    It grows out of the chest: at the shoulder there is no line and no shadow. So it can always be painted before the body and never has to change its place.
    thumb and kind belong to older drawings and change nothing any more: switching them made the mitten flip over. name: which arm it is, for test_moves.py. grip, tuck: see mitten()

    part: the scarf hangs over his shoulder but behind his hand. So paint "upper" (the whole arm without mitten), then the scarf, then "fore"
    (from the elbow to the mitten). "all" is for arms that have nothing to do with the scarf.
    """
    size *= 1.08
    side = "L" if s[0] < 381 else "R"
    c, r, k, elbow = _tube(s, e, w, w0, w1)
    if d.FINGER.h:
        d.FINGER.add(P, "arm", c, M["limb"], tuple(np.round(r, 2)), elbow, *(() if part == "all" else (part,)))
    else:
        v, f, far = d.kept(("arm", c.tobytes(), r.tobytes(), elbow, part == "fore"), lambda: _snow_arm(c, r, k, elbow, part == "fore"))
        P._mesh(v, f, M["limb"], {"reach": far})
    # one line round all of it, from the wrist over the shoulder back to the wrist
    n = len(c)
    t = np.gradient(c, axis=0)
    t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9
    nr = np.stack([-t[:, 1], t[:, 0]], -1)
    ra, rb = r + puffs(P, n, 2.6, "outer"), r + puffs(P, n, 2.6, "inner edge")
    top = [c[0] + r[0] * (math.cos(a) * nr[0] - math.sin(a) * t[0]) for a in [q * math.pi / 9 for q in range(1, 9)]]
    line = np.vstack([(c + nr * ra[:, None])[::-1], top, c - nr * rb[:, None]])
    way = np.concatenate([k[::-1], np.zeros(len(top)), k])
    fore = way > k[elbow]
    # inside the arm there is no line; only where the forearm lies before the upper arm its edge is seen
    near = np.abs(way[:, None] - k[None]) * np.linalg.norm(np.diff(c, axis=0), axis=1).sum() < 1.5 * r[None]
    dist = r[None] * .95 - np.sqrt(((line[:, None] - c[None]) ** 2).sum(-1))
    hidden = np.where(fore, np.where(near, dist, -9).max(1) > 0, dist.max(1) > 0)
    chest = smooth(CHEST, True)
    deep = inside(chest, line) & (np.sqrt(((line[:, None] - chest[None, ::4]) ** 2).sum(-1)).min(1) > 7)
    keep = ~hidden & ~(deep & (way < max(.42, k[elbow] - .06)))
    i = 0
    while i < len(line):
        if not keep[i]:
            i += 1
            continue
        j = i
        while j + 1 < len(line) and keep[j + 1] and (part == "all" or fore[j + 1] == fore[i]):
            j += 1
        if part != "all" and fore[i] != (part == "fore"):
            i = j + 1
            continue
        if part != "all":                   # both pieces of the line meet at the elbow in full width
            a, b = (max(0, i - 2) if i and keep[i - 1] else i), (min(len(line) - 1, j + 2) if j + 1 < len(line) and keep[j + 1] else j)
            if b - a > 4:
                P.rng.seed(f"arm line {way[i] > way[j]}")
                P.stroke(line[a:b + 1:3] if b - a > 9 else line[a:b + 1], 6.6, ends=(1.0 if a < i else .7 if i == 0 else .12, 1.0 if b > j else .7 if j == len(line) - 1 else .12), **SKIN)
        elif j - i > 4:
            P.rng.seed(f"arm line {way[i] > way[j]}")
            P.stroke(line[i:j + 1:3] if j - i > 9 else line[i:j + 1], 6.6, ends=(.7 if i == 0 else .12, .7 if j == len(line) - 1 else .12), **SKIN)
        i = j + 1
    if fold(s, e, w) > 70:
        fluff(P, c, r, "fluff", None if part == "all" else k > k[elbow], part == "fore")
    if part == "upper":
        return
    roll, front = roll if isinstance(roll, tuple) else (natural(side, point) if roll is None else roll, True)
    mitten(P, M, w, point, size, roll, front, side, grip=grip, tuck=tuck)


def natural(side, point):
    """How a hand is rolled when nobody thinks about it, -1 .. 1, from the direction of its fingers alone.

    The thumb keeps to one side of the hand, always: raised it looks to his head, before his body it is BELOW the hand, never on top
    of it. Hanging down it looks at us, as in acting.hanging(), so nothing turns when he starts or stops walking. A thumb that
    changes the side of the hand is a twist, however softly it is drawn.
    """
    out = -point[0] if side == "L" else point[0]
    a = math.degrees(math.atan2(out, point[1])) % 360          # 0 down, 90 away from the body, 180 up, 270 before the body
    return math.sin(math.radians(np.interp(a, [0, 110, 250, 360], [10, 90, 90, 10])))


THUMB = os.environ.get("PYSIO_THUMB") == "1"          # he has none (user, 2026-12-29): a thumb slides round the hand whenever the hand turns, and that looks like a twist


def mitten(P, M, w, point, size=1.0, roll=1.0, front=True, side="L", parts="all", grip=0.0, tuck=0.0):
    """The knitted mitten at the wrist w, fingers along `point`. roll: where the thumb is, 1 .. -1 over the front (or the back).

    front: the thumb passes on our side of the hand. parts: "palm" or "thumb" alone, for something that he holds between them.
    roll 1 or -1 is the flat hand, as it lies on a thing. grip 0 .. 1: he closes it, the fingers bend round what he holds and the thumb goes across them.
    tuck 0 .. 1: the back of his hand looks at us, the thumb folds in and lies behind the palm. For hands at his face: a thumb that
    stands off there is as big as the fingers and looks like a second thumb.
    """
    front = front and tuck <= 0
    t = max(-1.0, min(1.0, roll)) * (1 if side == "L" else -1)
    if not THUMB:                           # the same hand from every side: nothing on it can turn over
        front, t, parts = True, 0, "palm" if parts == "all" else parts
    f = math.sqrt(1 - t * t)                # how much the thumb points to us (or away)

    def thumb():
        P.rng.seed("thumb")
        a, b = np.array((36, 17 * t)), np.array((86 - 4 * f, 63 * t))
        side_ = -1 if t < 0 else 1
        a, b = a + (np.array((34, 30 * side_)) - a) * grip, b + (np.array((80, -10 * side_)) - b) * grip
        a, b = a + (np.array((40, 4 * side_)) - a) * tuck, b + (np.array((88, 12 * side_)) - b) * tuck
        u = (b - a) / np.linalg.norm(b - a)
        n = np.array([-u[1], u[0]])
        lobe = [a + n * 19, a + (b - a) * .55 + n * 17, b + n * 14 + u * 2, b + n * 8 + u * 13, b + u * 17, b - n * 8 + u * 13, b - n * 14 + u * 2, a + (b - a) * .55 - n * 17, a - n * 19]
        P.fill(smooth(lobe, True), M["red"], grid=5)
        P.stroke(lobe, 6.6, ends=(.10, .10), heavy=.2)

    with P.move((0, 0), w, math.atan2(point[1], point[0]), size):
        if parts != "thumb":
            if not front:
                thumb()
            P.rng.seed("palm")
            m = -7 * t
            body = [(20, -45 + m), (60, -48 + m), (100, -47 + m), (132, -33 + m), (147, m), (135, 31 + m), (104, 46 + m), (62, 47 + m), (20, 45 + m), (12, m)]
            if grip:
                fist = [(20, -46), (54, -52), (86, -52), (108, -38), (116, 0), (108, 36), (86, 51), (54, 51), (20, 46), (12, 0)]
                body = [(p + (u - p) * grip, q + (v - q) * grip) for (p, q), (u, v) in zip(body, fist)]
            P.fill(smooth(body, True), M["red"])
            P.stroke(body, 7.0, closed=True, heavy=.25)
            if grip > .6 and THUMB:         # the bent fingers
                s_ = -1 if t < 0 else 1
                P.stroke([(60, -44 * s_), (72, -34 * s_), (76, -20 * s_)], 3.2, ends=(.3, .6), rough=.2)
                P.stroke([(112, -14), (104, -4), (104, 10)], 2.4, ends=(.5, .05), rough=.2)
            else:
                q = -t if THUMB else 1 if side == "L" else -1
                P.stroke([(104, 30 * q + m), (118, 22 * q + m), (126, 6 * q + m)], 2.4, ends=(.5, .05), rough=.2)
        if parts != "palm" and front:
            thumb()
        if parts != "thumb":
            cuff = [(-6, -49), (-19, -26), (-21, 0), (-19, 26), (-6, 50), (10, 53), (23, 49), (19, 26), (17, 0), (19, -26), (24, -48), (10, -52)]
            P.rng.seed("cuff")
            P.fill(smooth(cuff, True), M["cuff"])
            P.stroke(cuff, 6.0, closed=True, heavy=.2)
            for j in range(6):
                y = -37 + 15 * j
                P.stroke([(-12, y), (0, y + 1.5), (12, y)], 2.4, ends=(.6, .15), rough=.2)


FOOT_L = [(176, 1000), (164, 985), (165, 960), (180, 938), (218, 929), (272, 936), (311, 956), (327, 981), (318, 1000), (270, 1010), (215, 1011)]
FOOT_R = [(486, 968), (530, 938), (578, 909), (613, 908), (636, 930), (639, 958), (616, 980), (562, 986), (512, 980)]
FOOT_S = [(434, 986), (452, 948), (512, 930), (566, 931), (597, 952), (601, 980), (586, 1002), (536, 1012), (466, 1010)]          # the right one stretched out before him while he sits; the same nine points


def foot(P, M, shape, shift=(0, 0), rot=0.0):
    c = np.mean(shape, 0)
    with P.move(c, c + np.array(shift), rot):
        P.fill(smooth(shape, True), M["limb"])
        P.stroke(shape, 7.0, closed=True, **SKIN)


def lower(P, M):
    P.rng.seed("lower")
    low = [(190, 688), (160, 728), (142, 778), (138, 832), (149, 884), (178, 931), (232, 962), (300, 981), (370, 988), (440, 984), (508, 966), (560, 934),
           (596, 890), (616, 832), (613, 780), (594, 733), (556, 690), (460, 660), (300, 655)]
    P.fill(smooth(low, True), M["snow"], (-.75, .66))
    P.stroke(low[:17], 7.6, ends=(.3, .35), **SKIN)
    for s in ([(196, 872), (206, 905), (226, 930)], [(207, 866), (216, 892), (231, 913)], [(585, 800), (590, 832), (582, 862)]):
        P.stroke(s, 2.4, BLUEINK, (.2, .1), rough=.25)


def chest(P, M, back=False):
    P.rng.seed("chest")
    mid = [(205, 515), (192, 575), (185, 640), (196, 692), (240, 722), (310, 736), (390, 739), (460, 731), (522, 712), (557, 684), (573, 640), (576, 590),
           (566, 550), (540, 518), (450, 490), (300, 490)]
    P.fill(smooth(mid, True), M["snow"], (-.70, .71))
    P.stroke([(205, 530), (190, 580), (185, 640), (197, 692), (242, 724), (282, 732)], 6.4, ends=(.3, .05), **SKIN)
    P.stroke([(538, 535), (566, 552), (576, 592), (573, 640), (556, 685), (523, 711), (500, 718)], 6.8, ends=(.1, .05), **SKIN)
    P.stroke([(330, 737), (390, 741), (452, 733)], 3.0, "#8FAECB", (.1, .1), rough=.2)


def buttons(P, M, which=(0, 1, 2, 3)):
    P.rng.seed("buttons")
    for i, (x, y) in enumerate(((446, 600), (456, 675), (463, 777), (466, 860))):
        if i not in which:
            continue
        patch(P, x - 5, y + 7, 27, 25, M["halo"])
        e = ellipse(x, y, 20, 19.5, .2, 18)
        e += np.array([[P.rng.uniform(-1.1, 1.1), P.rng.uniform(-1.1, 1.1)] for _ in e])
        P.fill(smooth(e, True), M["coal"], (-.4, .9), 4)
        P.stroke(e, 3.4, closed=True)
        P.stroke([(x + 3, y - 10), (x + 9, y - 8), (x + 12, y - 2)], 4.0, "#8F857A", (.2, .1), rough=.25)


# ------------------------------------------------------------------ things around him
def carrot(P, M):
    """A whole, perfect carrot; about 260 x 150."""
    for a, ln in ((-.9, 62), (-.35, 78), (.15, 66), (-.62, 74)):
        x, y = 214, 42
        tip = np.array([x + ln * math.cos(a), y + ln * math.sin(a)])
        n = np.array([-math.sin(a), math.cos(a)]) * 13
        m = (np.array([x, y]) + tip) / 2
        leaf = [(x, y), tuple(m - n), tuple(m + (tip - m) * .5 - n * 1.1), tuple(tip), tuple(m + (tip - m) * .4 + n * 1.1), tuple(m + n)]
        P.fill(smooth(leaf, True), M["leaf"], grid=4)
        P.stroke(leaf, 4.2, closed=True)
        P.stroke([(x, y), tuple(m), tuple(tip * .85 + m * .15)], 2.2, ends=(.6, .1))
    b = [(8, 142), (40, 104), (96, 66), (156, 34), (200, 24), (224, 42), (222, 74), (188, 96), (128, 116), (66, 136), (22, 148)]
    P.fill(smooth(b, True), M["carrot"], (.2, 1))
    P.stroke(b, 7.0, closed=True, heavy=.2)
    for s in ([(188, 32), (196, 46), (192, 58)], [(150, 42), (160, 58), (156, 72)], [(112, 62), (120, 76), (117, 88)], [(170, 98), (164, 88), (166, 80)], [(92, 122), (88, 112), (90, 104)]):
        P.stroke(s, 2.8, ends=(.6, .1), rough=.2)


def bubble(P, M, cx, cy, rx, ry, tail):
    pts, n = [], 9
    for i in range(n):
        a = 2 * math.pi * i / n
        for t, r in ((0, .87), (.28, 1.05), (.72, 1.05)):
            b = a + t * 2 * math.pi / n
            pts.append((cx + rx * r * math.cos(b), cy + ry * r * math.sin(b)))
    p = np.vstack([smooth(pts[3 * i:3 * i + 3] + [pts[(3 * i + 3) % len(pts)]], step=3)[:-1] for i in range(n)])
    P.fill(p, M["bubble"], (.5, .86))
    P.stroke(np.vstack([p, p[:1]]), 5.6, raw=True, ends=(1, 1), rough=.08, heavy=.2)
    for i, r in enumerate((22, 14, 8)):
        x, y = np.array((cx, cy)) + (np.array(tail) - (cx, cy)) * (.66 + .15 * i)
        e = ellipse(x, y, r * 1.15, r, 0, 16)
        P.fill(e, M["bubble"], grid=4)
        P.stroke(e, 4.2, closed=True)


def cloth(P, M, outline, hem=None, folds=()):
    P.fill(smooth(outline, True), M["blanket"], (-.35, .94), 9)
    P.stroke(outline, 6.0, closed=True, heavy=.25)
    for f, w in folds:
        P.stroke([(x + 7, y + 5) for x, y in f], w * 3.4, "#D3CBB6", (.1, .05), rough=.12, alpha=.7)
        P.stroke(f, w, "#4B3D30", (.5, .05), rough=.2)
    if hem:
        P.fill(smooth(hem, True), M["hem"], (-.2, 1), 6)
        P.stroke(hem, 5.2, closed=True, heavy=.2)


# the blanket ends below behind the foot of the bed, which lies on top as its own layer
FOOT_END = [(1335, 726), (1420, 760), (1330, 900), (1215, 1060), (1150, 1052)]


def lap(P, M):
    cloth(P, M, [(676, 800), (680, 742), (716, 700), (776, 676), (836, 690), (884, 712), (940, 684), (1010, 664), (1086, 678), (1180, 692), (1262, 706)] + FOOT_END
          + [(1050, 1020), (950, 985), (860, 944), (780, 912), (712, 868)],
          None, [([(700, 772), (730, 742), (776, 730)], 3.4), ([(884, 714), (880, 760), (850, 806)], 3.6), ([(906, 716), (930, 770), (925, 830)], 3.0), ([(1010, 700), (1040, 752), (1042, 812)], 3.2),
                 ([(760, 850), (800, 836), (846, 842)], 2.8), ([(980, 900), (1030, 884), (1070, 890)], 2.8), ([(1130, 730), (1140, 780), (1128, 824)], 2.8), ([(812, 926), (820, 890), (806, 862)], 3.0)])


def shadow(P, M, x, y, rx):
    patch(P, x, y, rx, rx * .13, M["ground"])
    patch(P, x, y, rx * .75, rx * .07, M["ground"])


# ------------------------------------------------------------------ the pictures
def seated(P, M, arms_behind=(), arms=(), rot=0.0, shift=(0, 0), **ex):
    lower(P, M)
    for a in arms_behind:
        arm(P, M, **a)
    chest(P, M)
    buttons(P, M, (0, 1, 2))
    front = [a for a in arms if a.pop("late", False)]
    for a in arms:
        arm(P, M, **a)
    head(P, M, rot, shift, **ex)
    dp.scarf(P, M)
    for a in front:
        arm(P, M, **a)


L, R = SHOULDER
BED = dict(scale=.64, at=(640, 142))
REST_L = dict(s=L, e=(132, 650), w=(170, 742), point=(.55, .84), thumb=-1, kind="rest")
REST_R = dict(s=R, e=(640, 650), w=(610, 758), point=(-.45, .89), thumb=1, kind="rest")


def over(name, seed):
    p = Page(name, 1, seed=seed)
    p.z = 2.0
    return p


def toys(M, view):
    T = Page("toys", 1, seed=30)
    T.z = -.95
    props.toys(T, M, view)


def sleeper(P, M):
    P.fill(smooth([(300, 470), (420, 420), (560, 420), (640, 520), (600, 660), (420, 700), (280, 620)], True), M["snow"], (-.7, .7))
    P.stroke([(545, 416), (610, 452), (640, 520)], 6.4, ends=(.2, .3), **SKIN)
    head(P, M, -.30, (0, 10), eyes="shut", brows="sleep", mouth="sleep")
    with P.move(NECK, (NECK[0] + 2, NECK[1] + 8), -.30):
        dp.scarf(P, M)


def sleep(M):
    toys(M, "bed")
    sleeper(Page("a", .64, (548, 306), 2), M)
    P = over("b", 3)
    cloth(P, M, [(672, 806), (700, 742), (752, 716), (806, 700), (846, 660), (880, 606), (930, 578), (1000, 584), (1080, 628), (1170, 668), (1262, 700)] + FOOT_END
          + [(1050, 1020), (950, 985), (860, 950), (770, 925), (706, 880)],
          None,
          [([(960, 640), (1000, 700), (1006, 770)], 3.4), ([(1070, 672), (1096, 730), (1090, 790)], 3.2), ([(850, 830), (900, 806), (960, 810)], 3.0), ([(1000, 880), (1050, 860), (1100, 868)], 2.8),
           ([(790, 860), (800, 900), (790, 925)], 2.8), ([(1180, 720), (1196, 770), (1188, 820)], 2.8), ([(940, 900), (946, 940), (934, 968)], 2.8)])
    P.fill(smooth([(664, 796), (690, 738), (744, 706), (800, 690), (836, 652), (870, 600), (900, 592), (916, 616), (884, 676), (842, 730), (786, 756), (738, 772), (708, 816), (690, 836), (668, 828)], True), M["hem"], (.1, 1), 6)
    P.stroke([(664, 796), (690, 738), (744, 706), (800, 690), (836, 652), (870, 600), (900, 592), (916, 616), (884, 676), (842, 730), (786, 756), (738, 772), (708, 816), (690, 836), (668, 828)], 5.6, closed=True, heavy=.2)
    for s in ([(712, 740), (724, 752), (728, 766)], [(800, 706), (812, 718), (814, 734)], [(852, 652), (866, 660), (872, 674)]):
        P.stroke(s, 2.6, "#4B3D30", (.5, .1), rough=.2)


def wide(M):
    """Opening picture: the whole room, Pysio asleep, the carrot under the pillow, toys everywhere."""
    toys(M, "room")
    sleeper(Page("a", .50, (512, 306), 2), M)
    P = over("b", 22)
    cloth(P, M, [(598, 690), (622, 640), (664, 620), (704, 606), (738, 574), (766, 532), (806, 508), (862, 512), (922, 536), (1010, 556), (1011, 640), (1011, 806), (950, 796), (872, 778), (786, 756), (700, 736), (630, 722)], None,
          [([(826, 548), (856, 596), (860, 650)], 3.0), ([(918, 566), (938, 614), (932, 660)], 2.8), ([(742, 678), (782, 660), (826, 664)], 2.6), ([(850, 716), (890, 700), (930, 706)], 2.6), ([(690, 700), (698, 722), (690, 736)], 2.4)])
    hem = [(592, 684), (612, 636), (656, 612), (700, 598), (728, 566), (754, 526), (778, 520), (790, 540), (766, 588), (732, 630), (686, 650), (648, 664), (626, 700), (610, 714), (594, 708)]
    P.fill(smooth(hem, True), M["hem"], (.1, 1), 6)
    P.stroke(hem, 4.8, closed=True, heavy=.2)


def stretch(M):
    toys(M, "bed")
    P = Page("a", **BED, seed=4)
    seated(P, M, rot=-.10, shift=(-4, 4), eyes="shut", brows="up", mouth="yawn",
           arms_behind=[dict(s=L, e=(98, 470), w=(66, 330), point=(-.25, -.97), thumb=-1), dict(s=R, e=(660, 440), w=(700, 300), point=(.30, -.95), thumb=1)])
    lap(over("b", 5), M)


def cheeks(M):
    toys(M, "bed")
    P = Page("a", **BED, seed=6)
    seated(P, M, rot=.03, eyes="open", gaze=(4, -3), brows="calm", mouth="smile",
           arms=[dict(s=L, e=(92, 640), w=(170, 484), point=(.45, -.89), thumb=-1, late=True, size=.92), dict(s=R, e=(700, 620), w=(596, 462), point=(-.38, -.92), thumb=1, late=True, size=.92)])
    lap(over("b", 7), M)


def nose(M):
    toys(M, "bed")
    P = Page("a", **BED, seed=8)
    seated(P, M, rot=.07, eyes="open", gaze=(8, 5), brows="worried", mouth="worried",
           arms=[dict(REST_L), dict(s=R, e=(700, 610), w=(556, 446), point=(-.86, -.50), thumb=-1, late=True, size=.90)])
    lap(over("b", 9), M)


def shock(M):
    toys(M, "bed")
    P = Page("a", **BED, seed=10)
    seated(P, M, rot=-.05, shift=(0, -12), eyes="open", wide=1.16, gaze=(2, -4), brows="up", mouth="oh",
           arms=[dict(s=L, e=(92, 640), w=(48, 520), point=(-.45, -.89), thumb=-1), dict(s=R, e=(680, 640), w=(724, 520), point=(.48, -.88), thumb=1)])
    lap(over("b", 11), M)
    B = Page("c", 1, seed=12)
    B.z = 3
    bubble(B, M, 1236, 236, 212, 158, (1002, 330))
    with B.move((140, 80), (1236, 236), .06, .96):
        carrot(B, M)


def idea(M):
    toys(M, "bed")
    P = Page("a", **BED, seed=13)
    seated(P, M, rot=-.12, shift=(6, -4), eyes="open", gaze=(6, -14), brows="up", mouth="laugh",
           arms=[dict(REST_L), dict(s=R, e=(668, 470), w=(676, 332), point=(.10, -1), thumb=1)])
    lap(over("b", 14), M)


def hmm(M):
    """Thinking: mitten at the chin, eyes up at the picture of his playroom."""
    toys(M, "bed")
    P = Page("a", **BED, seed=24)
    seated(P, M, rot=.05, shift=(2, 0), eyes="open", gaze=(9, -13), brows=("calm", "up", .7), mouth="hmm",
           arms=[dict(REST_L), dict(s=R, e=(688, 662), w=(536, 520), point=(-.84, -.54), thumb=-1, late=True, size=.88)])
    lap(over("b", 25), M)
    B = Page("c", 1, seed=26)
    B.z = 3
    bubble(B, M, 1270, 262, 262, 196, (1000, 336))
    with B.move((0, 0), (1270, 262), scale=1.16):
        props.playroom(B, M)


def walk(M):
    toys(M, "room")
    H = Page("h", 1, at=(-14, -212), seed=21)
    cloth(H, M, [(842, 800), (872, 772), (924, 780), (968, 762), (1010, 790), (1016, 842), (1012, 940), (984, 926), (950, 936), (918, 908), (884, 906), (850, 872)], None,
          [([(880, 780), (890, 820), (880, 860)], 3.0), ([(936, 784), (946, 836), (934, 890)], 3.0), ([(980, 780), (988, 830), (980, 880)], 2.6)])
    P = Page("a", .66, (905, 300), 15)
    P.z = 1.0
    shadow(P, M, 420, 1004, 330)
    with P.move((400, 900), rot=.05):
        foot(P, M, FOOT_R, (34, -26), -.32)
        arm(P, M, s=R, e=(650, 610), w=(700, 690), point=(.75, .66), thumb=-1, kind="rest")
        lower(P, M)
        foot(P, M, FOOT_L, (40, -2))
        chest(P, M)
        buttons(P, M)
        arm(P, M, s=L, e=(120, 640), w=(60, 720), point=(-.75, .66), thumb=-1, kind="rest")
        head(P, M, .05, (6, 0), eyes="open", gaze=(9, -2), brows="up", mouth="smile")
        dp.scarf(P, M)


def back_head(P, M, rot=0.0, shift=(0, 0), bob=0.0):
    """Head and hat from behind; bob: how far the bobble lags."""
    with P.move(NECK, (NECK[0] + shift[0], NECK[1] + shift[1]), rot):
        h = [(540, 270), (556, 330), (548, 390), (512, 440), (450, 478), (368, 492), (288, 478), (226, 440), (190, 390), (182, 330), (198, 270), (280, 220), (368, 208), (460, 220)]
        P.fill(smooth(h, True), M["snow"], (-.80, .60))
        P.stroke(h, 7.4, closed=True, **SKIN)
        with P.move((250, 86), (372 + bob, 74 + abs(bob) * .2), .30):
            hat_bobble(P, M)
        dome = [(196, 306), (196, 230), (226, 160), (290, 108), (368, 92), (446, 108), (510, 160), (542, 230), (544, 306), (368, 330)]
        P.fill(smooth(dome, True), M["hat"], (-.8, .6))
        P.stroke(dome[:9], 7.4, ends=(.4, .4), heavy=.25)
        for x0, x1, n in ((262, 236, 7), (314, 302, 8), (369, 369, 8), (424, 436, 8), (476, 504, 7)):
            dp.knit(P, (x0, 130 + abs(x0 - 369) * .30), (x1, 256), n, 8.6, 2.1)
        brim = [(180, 300), (184, 262), (270, 246), (368, 240), (466, 246), (554, 262), (560, 300), (554, 344), (466, 366), (368, 374), (270, 366), (184, 344)]
        P.fill(smooth(brim, True), M["brim"], (-.35, .94))
        P.stroke(brim, 7.6, closed=True, heavy=.22)
        for i in range(10):
            x = 206 + i * 36
            y0, y1 = 254 - 9 * math.sin(math.pi * i / 9), 346 + 20 * math.sin(math.pi * i / 9)
            P.stroke([(x, y0 + 7), (x + (i - 4.5) * .8, (y0 + y1) / 2), (x, y1 - 8)], 2.5, ends=(.4, .15), rough=.2)
            P.stroke([(x + 11, y0 + 6), (x + 11 + (i - 4.5) * .8, (y0 + y1) / 2), (x + 11, y1 - 8)], 2.0, ends=(.15, .4), rough=.2)


def back_scarf(P, M):
    ring = [(206, 452), (194, 480), (204, 520), (270, 548), (372, 560), (474, 548), (540, 518), (548, 478), (534, 450), (470, 480), (372, 494), (276, 480)]
    P.fill(smooth(ring, True), M["scarf"], (-.2, 1))
    for x, y0, y1, k in ((236, 474, 528, 4), (300, 494, 546, 2), (368, 500, 552, 0), (436, 494, 546, -2), (502, 474, 530, -4)):
        for dx in (0, 10):
            P.stroke([(x + dx, y0), (x + dx + k * .6, (y0 + y1) / 2), (x + dx + k, y1)], 6.0 if dx == 0 else 2.6, "#EE9A6A", (.6, .5), rough=.2, alpha=.8)
    P.stroke(ring, 7.0, closed=True, heavy=.2)
    P.stroke([(204, 486), (280, 514), (372, 524), (470, 512), (538, 486)], 4.4, ends=(.3, .2))


def climb(M):
    """Seen from behind on the stairs: no face, no buttons, one hand on the rail."""
    P = Page("a", .60, (690, 246), 16)
    shadow(P, M, 330, 1000, 260)
    foot(P, M, FOOT_L, (40, -4))
    foot(P, M, FOOT_R, (-10, -92), -.1)
    lower(P, M)
    arm(P, M, s=R, e=(650, 650), w=(668, 756), point=(.1, 1), thumb=1, kind="rest")
    chest(P, M)
    arm(P, M, s=L, e=(112, 590), w=(62, 604), point=(-.93, -.36), thumb=1, size=.92)
    back_head(P, M, .05, (14, -2))
    back_scarf(P, M)


def hat_bobble(P, M):
    rng = P.rng
    cx, cy, pts, n = 250, 86, [], 25
    for i in range(n):
        a = 2 * math.pi * i / n + .1
        r0, r1 = rng.uniform(.84, .89), rng.uniform(1.0, 1.10)
        for da, r in ((0, r0), (.10, r1 * .97), (.17, r1)):
            pts.append((cx + 65 * r * math.cos(a + da), cy + 57 * r * math.sin(a + da)))
    p = np.vstack([np.linspace(pts[i], pts[(i + 1) % len(pts)], 4, endpoint=False) for i in range(len(pts))])
    P.fill(p, M["pom"], (-.8, .6))
    P.stroke(np.vstack([p, p[:1]]), 5.4, raw=True, heavy=.25, rough=.14, ends=(1, 1))
    for _ in range(26):
        a, r = rng.uniform(0, 6.283), rng.uniform(.15, .72)
        x, y, k = cx + 65 * r * math.cos(a), cy + 57 * r * math.sin(a), rng.uniform(7, 14)
        P.stroke([(x, y), (x + k * math.cos(a), y + k * math.sin(a))], 2.0, INK if x < cx else "#3D7742", (.6, .05), rough=.2)


PICTURES = {"01_zimmer": ("room", wide), "02_schlafen": ("bed", sleep), "03_strecken": ("bed", stretch), "04_backen": ("bed", cheeks), "05_nase_weg": ("bed", nose),
            "06_wo_ist_sie": ("bed", shock), "07_hmm_spielzimmer": ("bed", hmm), "08_idee": ("bed", idea), "09_loslaufen": ("room", walk), "10_treppe": ("stairs", climb)}


def picture_plane(name, image, z, alpha=None):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(9.6, -5.4, z))
    pl = bpy.context.object
    pl.name, pl.scale = name, (19.2, 10.8, 1)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.surface_render_method = "BLENDED"
    k = d.Nodes(m.node_tree)
    col = k.n("ShaderNodeTexImage", image=image).outputs[0]
    a = 1.0
    if alpha:
        a = k.n("ShaderNodeSeparateColor")
        k.t.links.new(k.n("ShaderNodeTexImage", image=alpha).outputs[0], a.inputs[0])
        a = a.outputs[0]
    pl.data.materials.append(d._finish(m, k, col, a))


def load(path):
    return bpy.data.images.load(os.path.abspath(path))


def grown(path, px=3):
    """The mask of the bed's foot, a little larger so that its ink line belongs to it."""
    im = load(path)
    w, h = im.size
    a = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(a)
    a = a.reshape(h, w, 4)[..., 0]
    for _ in range(px):
        q = np.pad(a, 1, mode="edge")
        a = np.maximum.reduce([a, q[:-2, 1:-1], q[2:, 1:-1], q[1:-1, :-2], q[1:-1, 2:]])
    return pk.np_image("front", np.stack([a, a, a, a * 0 + 1], -1)[::-1])


def page_frame():
    """Paper rim that lies over everything, so that no drawing runs across the ragged border."""
    mask, wob = pk.page_images(1920, 1080)
    a = np.empty(1920 * 1080 * 4, np.float32)
    mask.pixels.foreach_get(a)
    m = a.reshape(1080, 1920, 4)[..., 0].copy()
    wob.pixels.foreach_get(a)
    wet = a.reshape(1080, 1920, 4)[..., 2:3]
    c = np.array(pk.lin("#F3E7C9")[:3]) * (1 - wet) + np.array(pk.lin("#C08A52")[:3]) * wet
    one = np.ones((1080, 1920))
    al = np.clip((1 - m) * 1.25, 0, 1)
    return (pk.np_image("rim", np.dstack([c, one])[::-1]), pk.np_image("rim_a", np.stack([al, al, al, one], -1)[::-1]))


def camera(sc):
    c = bpy.data.cameras.new("C")
    c.type, c.ortho_scale = "ORTHO", 19.2
    o = bpy.data.objects.new("C", c)
    o.location = (9.6, -5.4, 10)
    sc.collection.objects.link(o)
    sc.camera = o
    r = sc.render
    r.engine = "BLENDER_EEVEE_NEXT"
    r.resolution_x, r.resolution_y, r.filter_size = 1920, 1080, 1.0
    sc.eevee.taa_render_samples = 32
    sc.view_settings.view_transform = "Standard"
    r.image_settings.color_mode = "RGB"


def main():
    a = sys.argv[sys.argv.index("--") + 1:]
    plates, out = a[0], os.path.abspath(a[1])
    names = a[2].split(",") if len(a) > 2 else list(PICTURES)
    for n in names:
        plate, draw = PICTURES[n]
        bpy.ops.wm.read_factory_settings(use_empty=True)
        random.seed(3)
        sc = bpy.context.scene
        im = load(f"{plates}/{plate}.png")
        picture_plane("room", im, -1)
        draw(mats())
        if plate == "bed":
            picture_plane("front", im, 5, grown(f"{plates}/bed_front.png"))
        rim, rim_a = page_frame()
        picture_plane("rim", rim, 6, rim_a)
        camera(sc)
        sc.render.filepath = os.path.join(out, n + ".png")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()

