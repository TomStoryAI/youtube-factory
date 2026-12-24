"""Pysio in motion: one posable figure from the front, one from behind, and what surrounds him.

Everything is built from the approved drawing (drawn_pysio.py, poses.py). Used by scene_drawn.py.
"""
import math

import numpy as np

import drawn_pysio as dp
import poses as ps
import props
from inkdraw import INK, Page, ellipse, smooth, wash
from timing import ease, mix

BASE = (378, 985)                       # the point he stands or sits on, in units of the drawing


def page(name, z, seed=1):
    p = Page(name, 1, seed=seed)
    p.z = p.first = z
    return p


def reach(s, w, bend, a=158, b=150):
    """Elbow for a shoulder and a wrist. bend: side the elbow points to (+1 / -1)."""
    s, w = np.array(s, float), np.array(w, float)
    d = np.linalg.norm(w - s) + 1e-6
    if d > (a + b) * .985:
        a, b = a * d / (a + b) / .985, b * d / (a + b) / .985
    x = (d * d + a * a - b * b) / (2 * d)
    h = math.sqrt(max(0.0, a * a - x * x))
    u = (w - s) / d
    return tuple(s + u * x + np.array([-u[1], u[0]]) * h * bend)


class Body:
    """Where he is in the picture; turns picture points into points of the drawing."""

    def __init__(self, base, s, lean=0.0, sq=0.0):
        self.base, self.s, self.lean, self.sq = base, s, lean, sq

    def on(self, P):
        return P.move(BASE, self.base, self.lean, (self.s * (1 + .6 * self.sq), self.s * (1 - self.sq)))

    def local(self, xy):
        P = Page("x", 1)
        with self.on(P):
            v = np.linalg.inv(P.T) @ (xy[0], xy[1], 1.0)
        return float(v[0]), float(v[1])

    def held(self, side, xy, point, bend, soft=False):
        """Arm whose wrist is at a point of the picture (on the blanket, the mattress, the rail).

        soft: the arm gets a little shorter instead of folding sharply.
        """
        w, s = self.local(xy), ps.L if side == "L" else ps.R
        k = min(1.0, max(.55, math.dist(w, s) * 1.28 / 308)) if soft else 1.0
        e = reach(s, w, bend, 158 * k, 150 * k)
        c, s = math.cos(-self.lean), math.sin(-self.lean)
        return (*e, *w, point[0] * c - point[1] * s, point[0] * s + point[1] * c)


def _arm(P, M, side, a, roll=None, grip=0.0, thin=1.0, part="all"):
    s = ps.L if side == "L" else ps.R
    s = 378 + (s[0] - 378) * thin, 700 + (s[1] - 700) * thin          # the shoulder stays on the chest while that is thin
    ps.arm(P, M, s, a[:2], a[2:4], a[4:], roll=roll, grip=grip, name=side, part=part)


def _ball(P, M, draw, centre, k):
    with P.move(centre, scale=k):
        draw(P, M)


def _put(P, M, arms, where, thin=1.0, part="all"):
    for a in arms:
        if a["where"] == where:
            _arm(P, M, a["side"], a["a"], a.get("roll"), a.get("grip", 0.0), thin, part)


BEFORE = ("mid0", "mid", "front")         # arms that are before his chest; the same today


def around_scarf(P, M, arms, scarf, thin=1.0):
    """Shoulders, then the scarf over them, then forearms and mittens over the scarf. scarf: a function that paints it."""
    for where in BEFORE:
        _put(P, M, arms, where, thin, "upper")
    scarf()
    for where in BEFORE:
        _put(P, M, arms, where, thin, "fore")


def front(M, body, arms, head=0.0, shift=(0, 0), face=None, feet=None, buttons=(0, 1, 2), swing=0.0, z=0.0, seed=1, turn=0.0, thin=1.0, zover=3.0, scarf=.5, chest=(0, 0), tuck=0.0):
    """arms: list of dicts (side, a, where, ...). where: back, mid0, mid (from behind the chest to in front of it),
    front (over the scarf), over (over the blanket, own layer at zover). mid0, mid and front are the same today:
    shoulder before the chest and under the scarf, forearm and mitten over the scarf.
    under: before the chest, but the scarf hangs over it (only while he lies and leans on it).

    chest: upper ball with arms, scarf and head moves by this much, so that a nod goes through the whole body.
    head is the tilt in the picture, whatever the body does. turn: how far he turns to the right (minus: left), radians, up to
    about .7 while he sits or stands; walking figures are drawn by turned(). feet: ((x, y, turn) left, right[, k]) or None; k 0 .. 1: he
    sits, both feet stretched out before him. An arm with where="back" is behind all of him, also while he is thin.
    tuck 0 .. 1: he lies and draws his shoulders in, nothing of them looks out beside the scarf.
    """
    P, O = page("fig", z, seed), page("hand", zover, seed)
    with body.on(P), body.on(O):
        P.rng.seed("feet")
        before = feet[2] if feet and feet[2:] else 0
        if feet and not before:
            ps.foot(P, M, ps.FOOT_R, feet[1][:2], feet[1][2])
        with P.move((0, 0), chest):
            _ball(P, M, lambda P, M: _put(P, M, arms, "back"), (378, 700), mix(.72, 1.0, thin))
        _ball(P, M, ps.lower, (378, 940), mix(.80, 1.0, thin))
        if feet:
            P.rng.seed("foot")
            if before:
                ps.foot(P, M, [mix(a, b, before) for a, b in zip(ps.FOOT_R, ps.FOOT_S)], feet[1][:2], feet[1][2])
            ps.foot(P, M, ps.FOOT_L, feet[0][:2], feet[0][2])
        with P.move((0, 0), chest), O.move((0, 0), chest):
            _ball(P, M, ps.chest, (378, 700), mix(.72, 1.0, thin))
            _put(P, M, arms, "under", mix(.72, 1.0, thin))
            with P.round(*ps.BELLY_BALL, turn * .8):
                ps.buttons(P, M, buttons)
            r = head - body.lean
            c, s = math.cos(-body.lean), math.sin(-body.lean)
            sh = (shift[0] * c - shift[1] * s, shift[0] * s + shift[1] * c)
            ps.head(P, M, r, sh, turn=turn, **(face or {}))

            def neck():
                with P.move(ps.NECK, (ps.NECK[0] + sh[0] * .4, ps.NECK[1] + sh[1] * .8), r * scarf):
                    dp.scarf(P, M, swing, turn * .8)
            around_scarf(P, M, arms, neck, mix(.72, 1.0, thin) * (1 - .32 * tuck))
            _put(O, M, arms, "over", mix(.72, 1.0, thin))


def behind(M, body, arms, head=0.0, shift=(0, 0), feet=((0, 0, 0), (0, 0, 0)), z=0.0, seed=1, bob=0.0):
    P = page("back", z, seed)
    with body.on(P):
        P.rng.seed("feet")
        ps.foot(P, M, ps.FOOT_L, feet[0][:2], feet[0][2])
        ps.foot(P, M, ps.FOOT_R, feet[1][:2], feet[1][2])
        ps.lower(P, M)
        _put(P, M, arms, "back")
        ps.chest(P, M)
        _put(P, M, arms, "mid")
        P.rng.seed("backhead")
        ps.back_head(P, M, head - body.lean, shift, bob)
        P.rng.seed("backscarf")
        with P.move(ps.NECK, rot=(head - body.lean) * .4):
            ps.back_scarf(P, M)


CX = 380                                # middle of his body
OUT = dict(shoulder=164, elbow=250, wrist=302)          # how far to the side


def around(x, z, phi):
    """Place beside (x) and before (z) his middle -> how far to the right in the picture, and how near to us."""
    return x * math.cos(phi) + z * math.sin(phi), z * math.cos(phi) - x * math.sin(phi)


def hanging(side, phi, swing=0.0, out=1.0):
    """An arm at his side, seen after he has turned by phi: (shoulder, arm, roll of the mitten, how near).

    swing: how far the mitten is before (+) or behind (-) him, out: how far he spreads his arms (1: as he likes to walk).
    """
    sg = -1 if side == "L" else 1
    joints = [(sg * OUT["shoulder"], 584, 0.0), (sg * mix(180, OUT["elbow"], out), 644, .45 * swing), (sg * mix(196, OUT["wrist"], out), 734, swing)]
    s, e, w = [(CX + around(x, z, phi)[0], y, around(x, z, phi)[1]) for x, y, z in joints]
    d = np.subtract(joints[2], joints[1]) + (sg * 12, 0, 0)
    d = d / np.linalg.norm(d)
    thumb = np.array([-.35 * sg * (1 - out), -.62, .72])                  # forward and up
    thumb = thumb - d * (thumb @ d)
    thumb /= np.linalg.norm(thumb)
    (dx, _), (tx, tz) = around(d[0], d[2], phi), around(thumb[0], thumb[2], phi)
    n = math.hypot(dx, d[1])
    u = dx / n, d[1] / n
    t = tx * -u[1] + thumb[1] * u[0]
    if s[0] >= 381:                         # poses.arm() calls it by the side on which it is now
        t = -t
    return s, (e[0], e[1], w[0], w[1], *u), (t, tz > 0), s[2]


FAR = -30                               # a shoulder so far behind his middle belongs to the arm that his body hides


def turned(M, body, phi, swing=(0, 0), out=(1, 1), head=0.0, shift=(0, 0), face=None, feet=((0, 0, 0), (0, 0, 0)), scarf=0.0, z=0.0, seed=1, bob=0.0, look=None, hold=None, ahead=()):
    """He stands or walks, turned by phi (radians): 0 to us, + to the right, pi seen from behind. All in between is drawn too.

    swing, out: (arm L, arm R), see hanging(). look: the same as phi for his head, which may be ahead of the body.
    feet: ((x, y, turn), ...) of foot L and R from the place under him. hold: {side: (arm, roll, how much)} for a mitten that holds something.
    ahead: sides whose arm reaches out before him; seen from behind his body hides a part of it.
    L is the arm on the left of the picture while he looks at us; from behind it is on the right.
    """
    look = phi if look is None else look
    P = page("fig", z, seed)
    arms = []
    for side, sw, o in (("L", swing[0], out[0]), ("R", swing[1], out[1])):
        s, a, roll, near = hanging(side, phi, sw, o)
        if hold and side in hold:
            b, r, k = hold[side]
            a = mix(a, b, k)
            roll = (mix(roll[0], r, k), roll[1])
        arms.append((near, s, a, roll, side))
    arms.sort(key=lambda q: q[0])
    steps = []
    for shape, lat, f in ((ps.FOOT_L, -115, feet[0]), (ps.FOOT_R, 165, feet[1])):
        x, near = around(lat, 34, phi)
        mx, my = np.mean(shape, 0)
        flat = 0 if shape is ps.FOOT_L else 14 * (1 - math.cos(phi))         # this foot is drawn a little higher
        steps.append((near - (0 if shape is ps.FOOT_L else 40 * abs(math.cos(phi))), shape, (378 + x - mx + f[0], f[1] + .13 * around(lat, 0, phi)[1] + flat, f[2])))
    steps.sort(key=lambda q: q[0])
    behind_us = abs(look) >= math.radians(108)
    sg = 1 if look > 0 else -1
    tip = sg * .13 * ease((abs(look) - 1.0) / .9) if not behind_us else -sg * .10 * (1 - ease((abs(look) - 1.88) / .7))          # both drawings of the hat meet half-way
    with body.on(P):
        P.rng.seed("feet")
        for near, shape, f in steps:
            if near <= 0:
                ps.foot(P, M, shape, f[:2], f[2])
        for near, s, a, roll, side in arms:
            if side in ahead or near < FAR and not (hold and side in hold):          # the arm on his other side: all of him is before it
                ps.arm(P, M, s[:2], a[:2], a[2:4], a[4:], roll=roll, name=side)
        ps.lower(P, M)
        P.rng.seed("foot")
        for near, shape, f in steps:
            if near > 0:
                ps.foot(P, M, shape, f[:2], f[2])
        ps.chest(P, M)
        with P.round(*ps.BELLY_BALL, phi):
            ps.buttons(P, M)
        for near, s, a, roll, side in arms:
            if side not in ahead and (near >= FAR or hold and side in hold):
                ps.arm(P, M, s[:2], a[:2], a[2:4], a[4:], roll=roll, name=side)
        r = head - body.lean
        cl, sl = math.cos(-body.lean), math.sin(-body.lean)
        sh = (shift[0] * cl - shift[1] * sl, shift[0] * sl + shift[1] * cl)
        if behind_us:
            P.rng.seed("backhead")
            ps.back_head(P, M, r + tip, sh, bob - 40 * sg * (1 - ease((abs(look) - 1.88) / .7)))
        else:
            ps.head(P, M, r + tip, sh, turn=look, **(face or {}))
        with P.move(ps.NECK, (ps.NECK[0] + sh[0] * .4, ps.NECK[1] + sh[1] * .8), r * .5):
            if behind_us:
                P.rng.seed("backscarf")
                ps.back_scarf(P, M)
            else:
                dp.scarf(P, M, scarf, phi)


def ground(M, x, y, s, k=1.0):
    """His shadow on the floor; k smaller while he is in the air."""
    ps.shadow(page("shadow", -.03), M, x, y, 330 * s * k)


def dent(M, x, y, s, k=1.0, z=2.12):
    """He sits on something soft: a shadow and a hollow under him. x, y: as the base of his body."""
    if k > .02:
        P = page("dent", z)
        ps.patch(P, x, y - 34 * s, 262 * s * (.8 + .2 * k), 34 * s * k, M["underneath"])


def sleeper(M, head, dy, face, scale=.64, at=(548, 306)):
    """The approved sleeping picture, a little alive: head and scarf move with his breath."""
    P = Page("a", scale, at, 2)
    P.rng.seed("sleeper")
    P.fill(smooth([(300, 470), (420, 420), (560, 420), (640, 520), (600, 660), (420, 700), (280, 620)], True), M["snow"], (-.7, .7))
    P.stroke([(545, 416), (610, 452), (640, 520)], 6.4, ends=(.2, .3), **ps.SKIN)
    ps.head(P, M, head, (0, 10 + dy), **face)
    with P.move(ps.NECK, (ps.NECK[0] + 2, ps.NECK[1] + 8 + dy * .7), head):
        dp.scarf(P, M)


# ------------------------------------------------------------------ blanket
def blanket(M, outline, folds, hem=None, z=2.0, w=1.0):
    P = page("blanket", z, 7)
    P.rng.seed("blanket")
    ps.cloth(P, M, outline, None, folds)
    if hem is not None:
        P.rng.seed("hem")
        P.fill(smooth(hem, True), M["hem"], (.1, 1), 6)
        P.stroke(hem, 5.6 * w, closed=True, heavy=.2)


# ------------------------------------------------------------------ the carrot
def carrot(P, M, part="all"):
    """The lovely carrot. Its crown is at (0, 0), the tip points to the right; 205 long, 92 thick, with a bushy green tuft. part: "root" or "tuft" alone."""
    P.rng.seed("lovely")
    for a, ln, mat in ((-54, 62, "leafdark"), (50, 60, "leafdark"), (-28, 82, "leaf"), (26, 80, "leaf"), (-1, 94, "leaflight")):
        if part == "root":
            break
        a = math.radians(180 + a)
        d, n = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)])
        bend = P.rng.uniform(-9, 9)

        def on(t, d=d, n=n, ln=ln, bend=bend):
            return d * ln * t + n * bend * math.sin(math.pi * t)
        P.stroke([on(0), on(.35), on(.7), on(.95)], 5.4, "#2F642C", (.9, .3), rough=.12)
        for t, w in ((.34, 15), (.55, 17), (.76, 14)):
            for sg in (-1, 1):
                o = on(t)
                tip = o + n * sg * w * 1.45 + d * w * .95
                m = (o + tip) / 2
                side = np.array([-(tip - o)[1], (tip - o)[0]]) * .30
                leaf = [o, m - side, tip, m + side]
                P.fill(smooth(leaf, True, 2), M[mat], (-.4, .9), 3)
                P.stroke(leaf, 3.4, closed=True, rough=.12)
        o, tip = on(.80), on(1.12)
        side = n * 11
        leaf = [o, (o + tip) / 2 - side, tip, (o + tip) / 2 + side]
        P.fill(smooth(leaf, True, 2), M[mat], (-.4, .9), 3)
        P.stroke(leaf, 3.4, closed=True, rough=.12)
    if part == "tuft":
        return
    b = [(-7, 0), (0, -27), (18, -43), (52, -46), (98, -37), (144, -22), (184, -6), (205, 7), (188, 15), (146, 25), (100, 37), (54, 46), (18, 42), (-1, 26)]
    P.fill(smooth(b, True), M["carrot"], (-.25, .97))
    P.stroke([(20, -31), (54, -34), (92, -27)], 9, "#FDB968", (.1, .1), rough=.15)
    P.stroke([(108, -22), (124, -17)], 7, "#FDB968", (.2, .1), rough=.15)
    P.stroke(b, 6.6, closed=True, heavy=.25)
    for c in ([(40, -44), (47, -32), (46, -20)], [(82, -39), (88, -28), (86, -19)], [(128, -27), (132, -18), (130, -11)], [(62, 44), (56, 32), (58, 23)], [(108, 34), (103, 24), (105, 16)], [(152, 22), (148, 14), (150, 8)]):
        P.stroke(c, 3.2, "#A8481A", (.7, .1), rough=.2)
    P.stroke([(-6, -10), (2, -4), (0, 8)], 4.0, "#A8481A", (.3, .3), rough=.2)


def hidden_carrot(M, at, s):
    """Peeks out from under the pillow; the pillow lies on top as its own layer."""
    P = page("hidden", -.97, 44)
    ps.patch(P, at[0] + 12 * s, at[1] + 44 * s, 84 * s, 15 * s, M["underneath"])
    with P.move((0, 0), at, -.09, s):
        carrot(P, M)


# ------------------------------------------------------------------ thought bubbles
def bubble(M, kind, k, t):
    """kind: carrot or playroom. k: 0 gone .. 1 there; it floats a little."""
    if k < .03:
        return
    P = page("bubble", 3.0, 12 if kind == "carrot" else 26)
    P.rng.seed(kind)
    c, rx, ry, tail = ((1236, 236), 212, 158, (1002, 330)) if kind == "carrot" else ((1270, 262), 262, 196, (1000, 336))
    with P.move(tail, scale=k):
        with P.move(c, (c[0], c[1] + 3 * math.sin(t * 2.6)), .012 * math.sin(t * 2.1)):
            ps.bubble(P, M, *c, rx, ry, tail)
            if kind == "carrot":
                with P.move((72, 0), (c[0] + 4, c[1] - 6), -.45, 1.02, True):
                    carrot(P, M)
            else:
                with P.move((0, 0), c, scale=1.16):
                    props.playroom(P, M)


def burst(M, c, r, k):
    """The bubble pops: a few short strokes fly outwards. k runs from 0 to 1."""
    P = page("burst", 3.0, 27)
    for i in range(9):
        a = i * 2 * math.pi / 9 + .2
        p, q = r * (.62 + .45 * k), r * (.62 + .45 * k) + 46 * (1 - k)
        P.stroke([(c[0] + x * 1.3 * math.cos(a), c[1] + x * math.sin(a)) for x in (p, (p + q) / 2, q)], 9 * (1 - .5 * k), "#FFFDF5", (.4, .2))
        P.stroke([(c[0] + x * 1.3 * math.cos(a + .35), c[1] + x * math.sin(a + .35)) for x in (p, (p + q) / 2, q)], 5 * (1 - .4 * k), INK, (.4, .2))


# ------------------------------------------------------------------ outside the window
def outside_mats(M):
    M["sky"] = wash("sky", "#F7DC92", [(60, "#F3CC74", .5)], .05, "#FCEBBB", 1.6)
    M["farsnow"] = wash("farsnow", "#F3F1EA", [(30, "#D5E1EA", .8), (12, "#BCD0E0", .6)], .02, "#FFFDF7")
    M["fir"] = wash("fir", "#7FAE93", [(34, "#669A80", .8), (13, "#4F8169", .75)], .08, "#9BC3A6")
    M["firfar"] = wash("firfar", "#A9C7B0", [(20, "#93B79F", .7)], .05, "#BCD5BE")
    M["load"] = wash("load", "#FBF8EF", [(15, "#D3E0EA", .8), (6, "#B4CADC", .6)], .02, "#FFFEFA")
    M["leafdark"] = wash("leafdark", "#5C9E48", [(10, "#41803A", .8)], .08, "#74B055")
    M["leaflight"] = wash("leaflight", "#8AC75E", [(9, "#64A64A", .8)], .08, "#AAD87A")
    M["underneath"] = ps.d.blob("underneath", "#7E93B5", .55, .6)
    M["flake"] = wash("flake", "#FFFFFF", [], .0)
    return M


def fir(P, M, x, y, h, name, far=False):
    """A fir tree with soft, snow-laden boughs. x, y: foot of the trunk."""
    P.rng.seed(name)
    n, w = 5, h * .36
    ink, lw = ("#4F6F62", 1.5) if far else (INK, 2.5)
    P.stroke([(x, y - h * .16), (x + 1, y - h * .06), (x, y)], h * .055, "#7A5434", (.9, .9), rough=.05)
    for i in range(n):
        f = i / n
        top, low = y - h * min(1.0, .36 + f * .80), y - h * (.10 + f * .72)
        hw = w * (1 - f * .80)
        tips = 5 - i // 2
        edge = []
        for j in range(tips + 1):               # hanging tips along the lower edge
            u = -1 + 2 * j / tips
            edge.append((x + hw * u, low + h * .035 * (1 - abs(u)) + P.rng.uniform(-1, 1)))
            if j < tips:
                um = u + 1 / tips
                edge.append((x + hw * um, low - h * .018 + h * .035 * (1 - abs(um))))
        body = [(x, top), (x - hw * .16, top + h * .05), (x - hw * .52, low * .55 + top * .45)] + edge + [(x + hw * .52, low * .55 + top * .45), (x + hw * .16, top + h * .05)]
        P.fill(smooth(body, True, 2), M["firfar" if far else "fir"], (-.5, .85), 3)
        P.stroke(body, lw, ink, closed=True, rough=.12)
        # the snow lies on the bough and hangs over in soft lobes
        lobes = [(x + hw * u, top + (low - top) * (.42 + .30 * abs(u) + (.13 if q % 2 else -.06))) for q, u in enumerate((-.62, -.40, -.18, .04, .26, .46, .64))]
        cap = [(x, top - 1), (x - hw * .16, top + h * .045), (x - hw * .46, top * .52 + low * .48)] + lobes + [(x + hw * .48, top * .52 + low * .48), (x + hw * .16, top + h * .045)]
        P.fill(smooth(cap, True, 2), M["load"], (-.4, .9), 3)
        P.stroke(cap, lw * .72, ink, closed=True, rough=.12)


WINDOW = {"bed": (1437, 214, 1.92, -8), "room": (1230, 262, 1.55, 0)}         # middle of the glass, size, shift of the horizon


def outside(M, view):
    """Drawn view out of the window; lies behind the hole in the room picture."""
    cx, cy, k, hor = WINDOW[view]
    P = page("outside", -2.6, 40)
    with P.move((0, 0), (cx, cy), scale=k):
        P.fill(np.array([(-120, -120), (120, -120), (120, 120), (-120, 120)], float), M["sky"], grid=12)
        far = [(-130, 26 + hor), (-80, 14 + hor), (-30, 20 + hor), (20, 10 + hor), (70, 18 + hor), (130, 8 + hor), (130, 125), (-130, 125)]
        P.fill(smooth(far, True), M["farsnow"], (.2, 1), 8)
        P.stroke(far[:6], 1.6, "#8FA9BC", (.4, .4))
        fir(P, M, -24, 26 + hor, 62, "f1", True)
        fir(P, M, 34, 22 + hor, 54, "f2", True)
        fir(P, M, 6, 24 + hor, 40, "f3", True)
        near = [(-130, 52 + hor), (-84, 44 + hor), (-30, 52 + hor), (24, 60 + hor), (74, 48 + hor), (130, 40 + hor), (130, 130), (-130, 130)]
        P.fill(smooth(near, True), M["farsnow"], (.1, 1), 8)
        P.stroke(near[:6], 2.0, "#6F8CA3", (.4, .4))
        fir(P, M, -62, 62 + hor, 142, "f4")
        fir(P, M, 74, 66 + hor, 128, "f5")


def snowfall(M, view, t):
    """Slow flakes behind the glass; every flake has its own path and falls on an endless loop."""
    cx, cy, k, _ = WINDOW[view]
    P = page("flakes", -1.6, 41)
    P.rng.seed("flakes")
    with P.move((0, 0), (cx, cy), scale=k):
        for _ in range(34):
            x, y0, r, v, ph = P.rng.uniform(-104, 104), P.rng.uniform(0, 230), P.rng.uniform(1.3, 2.9), P.rng.uniform(13, 21), P.rng.uniform(0, 6.28)
            y = (y0 + v * (.6 + r / 4) * t) % 230 - 115
            P.fill(ellipse(x + 5 * math.sin(t * .8 + ph), y, r, r * .95, 0, 9), M["flake"], grid=3)
