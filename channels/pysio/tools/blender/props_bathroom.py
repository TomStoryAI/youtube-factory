"""Things of the bathroom, drawn with Pysio's brush: tub, tap, wash basin, mirror, towel, bottles, striped mat, rubber duck.

Everything stands on its foot point (0, 0), y down. Places are metres in the room (cams.json from set_bathroom.py).
"""
import json
import math
import pathlib

import numpy as np

import acting as ac
import props_playroom as pp
from inkdraw import INK, ellipse, patch, smooth, wash
from props_playroom import plate, shape
from timing import mix

SET = pathlib.Path(__file__).resolve().parents[2] / "sets/badezimmer"
if (SET / "cams.json").exists():
    c = json.loads((SET / "cams.json").read_text())["bath"]
    pp.CAMS["bath"] = (np.array(c["p"]), np.array(c["R"]), c["lens"])
R = 3.3


def mats(M):
    if "engine" not in M:
        pp.mats(M)
    M["enamel"] = wash("enamel", "#FBF6E8", [(70, "#E9E4D3", .75), (34, "#CBD3D3", .75), (12, "#A9BAC2", .7)], .03, "#FFFEF8")
    M["inner"] = wash("inner", "#E3E6E0", [(26, "#C3D0D4", .8), (10, "#9FB4BE", .7)], .03, "#F2F3EC")
    M["brass"] = wash("brass", "#D9A441", [(8, "#AC7728", .8), (3, "#7E5419", .7)], .06, "#F3CF7C")
    M["glass_"] = wash("glass_", "#CFE4EA", [(40, "#B3D2DD", .6)], .05, "#E9F4F6")
    M["wood_"] = wash("wood_", "#9A6236", [(9, "#74451F", .8)], .12, "#B57F4C")
    M["towel"] = wash("towel", "#F6EDD6", [(18, "#DCCDA8", .8), (7, "#BFAA80", .7)], .05, "#FDF8EA")
    M["duck"] = wash("duck", "#F8CB3E", [(20, "#E6A72C", .8), (8, "#C4821E", .7)], .05, "#FDE283")
    M["beak"] = wash("beak", "#F08A32", [(6, "#CB6420", .8)], .05, "#F9AE62")
    M["pink"] = wash("pink", "#E58C86", [(9, "#C96A67", .8)], .05, "#F3B4AC")
    M["drop"] = wash("drop", "#BFE0EC", [(5, "#86BAD0", .8)], .03, "#E6F5F9")
    for n, c, s in (("blue", "#5E93C4", "#41719F"), ("red", "#D65A47", "#A63E33"), ("yellow", "#F1C65A", "#C99A38"), ("cream", "#F3E6C4", "#CDBB91")):
        M["mat_" + n] = wash("mat_" + n, c, [], .12)
        M["matlow_" + n] = wash("matlow_" + n, s, [], .12)
    return M


def on_wall(view, deg, z, off=.06):
    a = math.radians(deg)
    return pp.place(view, (R - off) * math.sin(a), (R - off) * math.cos(a), z)


# ------------------------------------------------------------------ furniture
TUB, TUB_U = (-1.22, 1.78), .00262


def tub(P, M):
    """Free-standing bath tub, about 700 x 290, on four golden feet."""
    P.rng.seed("tub")
    patch(P, 0, 0, 350, 34, M["ground"])
    for x in (-196, 214):                       # the far feet
        shape(P, M, [(x - 16, -52), (x + 18, -52), (x + 14, -24), (x + 20, -10), (x - 18, -10), (x - 12, -26)], "brass", 4.4, grid=5)
    body = [(-330, -262), (-318, -200), (-286, -116), (-232, -58), (-150, -40), (0, -36), (150, -40), (226, -58), (276, -118), (312, -206), (332, -290), (200, -262), (0, -246), (-200, -248)]
    P.fill(smooth(body, True), M["enamel"], (-.35, .94), 9)
    P.stroke(body[:11], 7.4, ends=(.6, .6), heavy=.25)
    P.stroke([(-286, -196), (-262, -138), (-226, -94)], 9, "#FFFFFF", (.1, .1), rough=.15)
    rim = [(-344, -266), (-300, -246), (-200, -240), (0, -238), (200, -252), (310, -282), (352, -304), (300, -312), (180, -294), (0, -282), (-200, -280), (-300, -282)]
    P.fill(smooth(rim, True), M["inner"], (0, 1), 7)
    out = smooth(rim, True)
    P.stroke(np.vstack([out, out[:2]]), 24, INK, raw=True, ends=(1, 1), rough=.04)
    P.stroke(np.vstack([out, out[:2]]), 13, "#FFFCF2", raw=True, ends=(1, 1), rough=.05)
    for x, f in ((-222, 1), (232, -1)):         # lion feet
        shape(P, M, [(x - 30, -72), (x + 30, -72), (x + 24 * f, -40), (x + 12, -22), (x + 26, -6), (x + 20, 4), (x - 20, 4), (x - 26, -6), (x - 12, -24)], "brass", 5.4, grid=5)
        for q in (-9, 8):
            P.stroke([(x + q, -14), (x + q - 1, 2)], 3.2, "#7E5419", (.4, .6))


def tap(P, M):
    """Standing pipe with the tap over the left end of the tub."""
    P.rng.seed("tap")
    pipe = [(-392, 0), (-392, -180), (-392, -330), (-386, -372), (-356, -384), (-318, -384)]
    P.stroke(pipe, 27, INK, (.9, .9), rough=.04)
    P.stroke(pipe, 17, "#D9A441", (.9, .9), rough=.05)
    P.stroke([(-397, -20), (-397, -180), (-397, -330)], 4.5, "#F6DA93", (.2, .2), rough=.1)
    shape(P, M, [(-420, 2), (-412, -12), (-372, -12), (-364, 2), (-392, 8)], "brass", 4.6, grid=5)
    shape(P, M, [(-346, -404), (-300, -406), (-276, -398), (-258, -376), (-254, -350), (-280, -350), (-286, -366), (-300, -372), (-346, -366)], "brass", 5.4, grid=5)
    P.stroke([(-318, -404), (-318, -428)], 13, INK, (.9, .9), rough=.05)
    P.stroke([(-318, -404), (-318, -428)], 6, "#D9A441", (.9, .9), rough=.05)
    P.stroke([(-350, -432), (-318, -434), (-286, -432)], 19, INK, (.8, .8), rough=.05)
    P.stroke([(-348, -432), (-318, -434), (-288, -432)], 10, "#E8BC5C", (.8, .8), rough=.05)


def water_drop(P, M, k):
    """k 0..1 it grows at the tap, 1..2 it falls into the tub."""
    r = 9 * min(1.0, k)
    y = -342 + (0 if k < 1 else 84 * (k - 1) ** 2)
    if r > 1.5:
        shape(P, M, [(-268, y - 1.7 * r), (-268 - .8 * r, y + .1 * r), (-268 - .5 * r, y + r), (-268 + .5 * r, y + r), (-268 + .8 * r, y + .1 * r)], "drop", 3.4, grid=3)


def basin(P, M):
    """Wash basin, its middle at (0, 0) on the wall, about 330 wide."""
    P.rng.seed("basin")
    for a in ([(0, 88), (0, 150)], [(0, 150), (0, 176)], [(0, 128), (64, 128)]):
        P.stroke(a, 26, INK, (.9, .9), rough=.05)
        P.stroke(a, 16, "#D9A441", (.9, .9), rough=.05)
    shape(P, M, [(-150, 4), (-138, 52), (-96, 92), (0, 104), (96, 92), (138, 52), (150, 4), (0, 16)], "enamel", 6.4)
    plate(P, M, [(-172, 10), (-160, -34), (160, -34), (172, 10)], "enamel", 6.4, 16)
    P.fill(ellipse(0, -14, 118, 13), M["inner"], grid=6)
    P.stroke(ellipse(0, -14, 118, 13, 0, 28), 4.2, closed=True)
    pts = [(0, -34), (0, -92), (10, -114), (34, -116), (46, -98), (46, -80)]
    P.stroke(pts, 25, INK, (.9, .9), rough=.05)
    P.stroke(pts, 15, "#D9A441", (.9, .9), rough=.05)
    for x in (-70, 78):
        P.stroke([(x, -34), (x, -58)], 15, INK, (.9, .9), rough=.05)
        P.stroke([(x, -34), (x, -58)], 7, "#D9A441", (.9, .9), rough=.05)
        P.stroke([(x - 25, -64), (x + 25, -64)], 17, INK, (.8, .8), rough=.05)
        P.stroke([(x - 23, -64), (x + 23, -64)], 9, "#E8BC5C", (.8, .8), rough=.05)


def mirror(P, M):
    P.rng.seed("mirror")
    P.fill(ellipse(0, 0, 104, 140), M["glass_"], grid=8)
    for a, b, w in (((-44, 56), (40, -84), 15), ((-10, 76), (60, -42), 8), ((-62, 10), (-14, -74), 6)):
        P.stroke([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), b], w, "#FFFFFF", (.1, .1), rough=.1, alpha=.65)
    e = ellipse(0, 0, 112, 148, 0, 60)
    P.stroke(e, 36, INK, closed=True, rough=.03)
    P.stroke(e, 24, "#9A6236", closed=True, rough=.05)
    P.stroke(ellipse(-2, -2, 118, 154, 0, 60), 4, "#C08A56", closed=True, rough=.2)


def towel(P, M, sway=0.0):
    """Hangs from the hook at (0, 0)."""
    P.rng.seed("towel")
    with P.move((0, 0), rot=sway):
        o = [(-6, 0), (-30, 60), (-52, 170), (-58, 262), (-20, 272), (22, 268), (60, 258), (50, 160), (28, 60), (8, 0)]
        shape(P, M, o, "towel", 5.8)
        for y, c in ((204, "#D65A47"), (222, "#5E93C4"), (238, "#D65A47")):
            P.stroke([(-55, y), (0, y + 7), (55, y - 2)], 7, c, (.8, .8), rough=.15)
        for a in ([(-10, 30), (-22, 110), (-26, 190)], [(6, 34), (14, 120), (20, 196)]):
            P.stroke(a, 3.0, "#8C7A56", (.4, .1), rough=.2)


def shelf_things(P, M):
    """Soap bottle, cup with two tooth brushes; the row is about 230 wide."""
    P.rng.seed("bottle")
    plate(P, M, [(-104, 0), (-104, -74), (-92, -90), (-64, -90), (-52, -74), (-52, 0)], "pink", 4.8, 8)
    plate(P, M, [(-100, -22), (-100, -56), (-56, -56), (-56, -22)], "creamt", 3.0, 4)
    P.stroke([(-78, -92), (-78, -112), (-104, -114)], 10, INK, (.9, .9), rough=.05)
    P.stroke([(-78, -92), (-78, -112), (-102, -114)], 4.6, "#F3B4AC", (.9, .9), rough=.05)
    for a, c in (([(18, -40), (4, -124)], "#5E93C4"), ([(26, -40), (50, -118)], "#D65A47")):
        P.stroke(a, 11, INK, (.9, .9), rough=.05)
        P.stroke(a, 5.4, c, (.9, .9), rough=.05)
        (x, y) = a[1]
        P.stroke([(x - 3, y + 2), (x + 3, y - 22)], 17, INK, (.9, .9), rough=.05)
        P.stroke([(x - 3, y + 1), (x + 3, y - 20)], 9, "#FFFDF4", (.9, .9), rough=.05)
    plate(P, M, [(-6, 0), (-12, -66), (54, -66), (48, 0)], "cup", 4.8, 7)
    with P.move((0, 0), (98, 0), scale=.46):
        duck(P, M)


def duck(P, M, blink=False, beak=0.0, gaze=(0, 0), head=0.0):
    """Yellow rubber duck looking to the left, about 150 x 150."""
    P.rng.seed("duck")
    body = [(-58, -44), (-64, -20), (-46, -2), (0, 4), (46, -2), (72, -26), (92, -66), (62, -62), (36, -66), (0, -64), (-34, -62)]
    shape(P, M, body, "duck", 5.8)
    shape(P, M, [(-8, -42), (22, -52), (56, -46), (42, -24), (10, -18), (-10, -26)], "duck", 4.2)
    P.stroke([(14, -32), (32, -34), (44, -40)], 3.0, "#A86C17", (.2, .2))
    with P.move((-24, -66), rot=head):
        P.fill(ellipse(-26, -100, 44, 43), M["duck"], (-.4, .9), 6)
        P.stroke(ellipse(-26, -100, 44, 43, 0, 24), 5.8, closed=True, heavy=.2)
        P.fill(smooth([(-52, -68), (-20, -52), (10, -66), (0, -78), (-44, -80)], True), M["duck"], (0, 1), 5)
        shape(P, M, [(-18, -142), (-8, -160), (4, -154), (-2, -140)], "duck", 4.2, grid=4)
        o = 17 * beak
        shape(P, M, [(-60, -92), (-84, -92 + .5 * o), (-104, -86 + o), (-84, -78 + o), (-58, -80)], "beak", 4.6, grid=4)
        shape(P, M, [(-58, -104), (-82, -108 - .4 * o), (-108, -98 - .9 * o), (-88, -90 - .5 * o), (-58, -88)], "beak", 4.6, grid=4)
        x, y = -38, -112
        if blink:
            P.stroke([(x - 10, y), (x, y + 6), (x + 10, y)], 4.8, ends=(.3, .3))
        else:
            P.fill(ellipse(x, y, 11, 12.5), M["white"], grid=3)
            P.stroke(ellipse(x, y, 11, 12.5, 0, 14), 3.6, closed=True)
            P.fill(ellipse(x - 2 + gaze[0], y + 1 + gaze[1], 5.6, 7), M["black"], grid=2)
            P.fill(ellipse(x - 3.6 + gaze[0], y - 2 + gaze[1], 1.9, 2.3), M["white"], grid=1)
        patch(P, -14, -88, 14, 9, M["cheek"] if "cheek" in M else M["ground"])


# ------------------------------------------------------------------ the striped mat
MAT, MAT_L, MAT_W, TURN = (.44, .20), 1.30, .80, math.radians(24)
ANCHOR = .74                                    # up to here (from the left edge) it can be lifted
DUCK_AT = .18                                   # the duck sits under it here: far enough from the fold that the lifted end is higher than its head
STRIPES = ("blue", "yellow", "red", "cream", "blue", "red", "yellow", "blue", "cream", "red", "yellow", "blue", "red")


def mat_point(u, v, h, bump=1.0):
    """Point of the mat in metres: u from the edge near him (0) to the far one (1), v from the front (0) to the back (1).
    h: how far it is lifted, 0..1."""
    a, b = np.array([math.cos(TURN), math.sin(TURN)]), np.array([-math.sin(TURN), math.cos(TURN)])
    along, z = (u - .5) * MAT_L, 0.0
    if h > 0 and u < ANCHOR:
        ang = math.radians(88) * h
        r = ANCHOR * MAT_L / ang
        th = (ANCHOR - u) / ANCHOR * ang
        along, z = (ANCHOR - .5) * MAT_L - r * math.sin(th), r * (1 - math.cos(th))
    z += .215 * bump * min(1.0, max(0.0, (.62 - h) / .32)) * math.exp(-((u - DUCK_AT) / .13) ** 2 - ((v - .36) / .30) ** 2)
    p = np.array(MAT) + a * along + b * (v - .5) * MAT_W
    return p[0], p[1], z + .012


def bath_mat(P, M, view, h=0.0, bump=1.0, over=None):
    """over: a second page that lies on top of the duck. Where one looks on the upper side of the lifted end, the mat covers the duck;
    where one sees its lower side, the duck is before it."""
    P.rng.seed("mat")
    P.step = .0004                              # many strokes: with the usual step its edge would lie over the duck
    if over:
        over.step = .0004
        over.rng.seed("mat")

    def at(u, v):
        return pp.place(view, *mat_point(u, v, h, bump))[:2]
    n = len(STRIPES)
    k = pp.place(view, *MAT)[2] / 430
    if h > .02:
        x, y, q = pp.place(view, MAT[0] - .22, MAT[1] - .10)
        patch(P, x, y, 330 * k * min(1, .5 + h), 44 * k, M["ground"])

    def seen(i):
        """Outline of a stripe, and whether we look at its lower side."""
        u0, u1 = i / n, (i + 1) / n
        us = np.linspace(u0, u1, 4)
        c = np.array([at(u0, v) for v in vs] + [at(u, 1) for u in us[1:]] + [at(u1, v) for v in vs[::-1][1:]] + [at(u, 0) for u in us[::-1][1:-1]])
        return c, float(np.sum(c[:, 0] * np.roll(c[:, 1], -1) - np.roll(c[:, 0], -1) * c[:, 1])) < 0
    vs = np.linspace(0, 1, 13)

    def fringe(P, sg, u):
        for i in range(27):
            v = (i + .5) / 27
            a, b = at(u, v), at(u - .04 * sg, v)
            d = np.array(a) - b
            d = d / max(1e-6, np.linalg.norm(d)) * 26 * k
            P.stroke([a, (a[0] + d[0] * .6, a[1] + d[1] * .6 + 2), (a[0] + d[0], a[1] + d[1] + 5 * k)], 6.4 * k, "#4B2A1C", (.9, .5), rough=.15)
            P.stroke([a, (a[0] + d[0] * .6, a[1] + d[1] * .6 + 2), (a[0] + d[0], a[1] + d[1] + 5 * k)], 3.4 * k, "#F3E6C4", (.9, .5), rough=.15)
    _, foot, dk = pp.place(view, *mat_point(DUCK_AT, .26, 0, 0)[:2])
    face_y = foot - 150 * .0017 * dk             # the middle of the duck's head: stripes that hang higher are behind it
    fringe(P, 1, 1.0)
    for i in list(range(n))[::-1]:              # the lifted end is nearer to us: it comes last
        c, under = seen(i)
        u0, u1 = i / n, (i + 1) / n
        Q = over if over and not under and u0 < ANCHOR and h > 0 and at((u0 + u1) / 2, 0)[1] > face_y else P
        if i == 0:
            fringe(Q, -1, 0.0)
        Q.fill(c, M[("matlow_" if under else "mat_") + STRIPES[i]], (0, 1), 13)
        Q.stroke([at(u1, v) for v in vs], 2.6 * k, "#4B2A1C", raw=False, ends=(.8, .8), rough=.2)
        # its own piece of both edges, so that a stripe nearer to us covers the edge behind it
        for v in (1, 0):
            Q.stroke([at(u, v) for u in np.linspace(max(0, u0 - .004), min(1, u1 + .004), 5)], 6.4 * k, ends=(.95, .95), rough=.10)
        if i in (0, n - 1):
            Q.stroke([at(0 if i == 0 else 1, v) for v in vs], 6.4 * k, ends=(.8, .8), rough=.10)


# ------------------------------------------------------------------ everything at its place
def furnish(M, view, drip=None):
    """All that never moves. Returns nothing; goes behind Pysio."""
    x, y, k = on_wall(view, 17.5, 1.62, .14)
    P = ac.page("shelfthings", -.97)
    with P.move((0, 0), (x, y), scale=.0024 * k):
        shelf_things(P, M)
    x, y, k = on_wall(view, 38, 1.60)
    P = ac.page("mirror", -.96)
    with P.move((0, 0), (x, y), scale=(.0024 * k, .0024 * k)):
        mirror(P, M)
    x, y, k = on_wall(view, 38, .84, .20)
    P = ac.page("basin", -.95)
    with P.move((0, 0), (x, y), scale=.0025 * k):
        basin(P, M)
    x, y, k = on_wall(view, 53, 1.33, .10)
    P = ac.page("towel", -.94)
    with P.move((0, 0), (x, y), scale=.0025 * k):
        towel(P, M)
    x, y, k = pp.place(view, *TUB)
    P = ac.page("tub", -.93)
    with P.move((0, 0), (x, y), scale=TUB_U * k):
        tap(P, M)
        tub(P, M)


def dripping(M, view, k):
    x, y, q = pp.place(view, *TUB)
    P = ac.page("drop", -.5)
    with P.move((0, 0), (x, y), scale=TUB_U * q):
        water_drop(P, M, k)


# ------------------------------------------------------------------ what he thinks of: his bed
def bed_dream(P, M, at, s):
    """His bed with the big pillow (no carrot to be seen!), about 360 x 230."""
    P.rng.seed("beddream")
    with P.move((0, 0), at, scale=s):
        plate(P, M, [(-176, 60), (-176, -72), (-150, -96), (-118, -72), (-118, 60)], "wood_", 6, 14)
        shape(P, M, [(-120, 40), (-120, 2), (0, -10), (140, 2), (150, 40), (0, 52)], "enamel", 5)
        shape(P, M, [(-128, 0), (-122, -52), (-70, -66), (-22, -52), (-16, -10), (-60, 8)], "white", 5.6)
        P.stroke([(-104, -30), (-82, -38), (-60, -34)], 3, "#9FB4BE", (.2, .2))
        shape(P, M, [(-30, 48), (-34, 4), (10, -26), (80, -22), (142, -8), (152, 40), (60, 60)], "blanket", 5.6)
        for f in ([(20, -10), (30, 14), (26, 40)], [(84, -10), (92, 14), (88, 38)]):
            P.stroke(f, 3.2, "#8C7A56", (.4, .1))
        plate(P, M, [(-176, 74), (-176, 40), (160, 40), (160, 74)], "wood_", 6, 8)
        plate(P, M, [(140, 84), (140, -30), (156, -46), (184, -30), (184, 84)], "wood_", 6, 12)
        for x, y in ((-150, -108), (160, -56)):
            P.fill(ellipse(x, y, 15, 15), M["wood_"], grid=4)
            P.stroke(ellipse(x, y, 15, 15, 0, 14), 5, closed=True)
        plate(P, M, [(-172, 92), (-172, 70), (-144, 70), (-144, 92)], "wood_", 5, 5)
