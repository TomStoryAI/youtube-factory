"""Toys of the attic playroom, drawn with Pysio's brush. No brand names, no logos, no lettering.

Everything stands on its foot point (0, 0), y down. Places are metres in the room (cams.json from set_playroom.py),
so a toy is at the same spot in every picture.
"""
import json
import math
import pathlib

import numpy as np

import props
from inkdraw import INK, blob, ellipse, patch, smooth, wash
from props import lines

SET = pathlib.Path(__file__).resolve().parents[2] / "sets/spielzimmer"
CAMS = {v: (np.array(c["p"]), np.array(c["R"]), c["lens"]) for v, c in json.loads((SET / "cams.json").read_text()).items()} if (SET / "cams.json").exists() else {}


def place(view, x, y, z=0.0):
    """Point in the room -> picture point and pixels per metre there."""
    p, R, lens = CAMS[view]
    c = R @ (np.array([x, y, z]) - p)
    k = lens / 36 * 1920 / -c[2]
    return 960 + c[0] * k, 540 - c[1] * k, k


def mats(M):
    """Adds the playroom colours to the materials of poses.mats()."""
    M["steel"] = wash("steel", "#E9E1CC", [(9, "#BDB6A6", .8)], .05, "#FBF6E8")
    M["pane"] = wash("pane", "#BFDCE6", [(12, "#93BDD0", .7)], .05, "#E2F1F4")
    M["engine"] = wash("engine", "#D8412E", [(34, "#B52F25", .8), (13, "#8B231F", .75)], .06, "#E9634A")
    M["engine2"] = wash("engine2", "#C93829", [(20, "#A32A22", .8), (8, "#7F1F1C", .7)], .06, "#DB5140")
    M["bell"] = wash("bell", "#F4C244", [(12, "#D3952A", .8), (5, "#A46C1C", .7)], .05, "#FCE08C")
    M["lamp"] = wash("lamp", "#5B9FDB", [(9, "#3874B4", .8)], .04, "#A6D2F2")
    M["hose"] = wash("hose", "#DCC08A", [(6, "#B08F56", .8)], .06, "#EFD9AC")
    M["dark"] = wash("dark", "#4A2F28", [(8, "#33201C", .8)], .06)
    M["bear"] = wash("bear", "#B9793F", [(18, "#96592B", .75), (7, "#74421F", .7)], .10, "#CE945A")
    M["snout"] = wash("snout", "#EBCFA0", [(8, "#CDA873", .7)], .05)
    M["plain"] = wash("plain", "#D9A767", [(14, "#B98246", .75), (6, "#95632F", .7)], .10, "#EBC48A")
    M["wicker"] = wash("wicker", "#C68E4E", [(26, "#A26C35", .75), (10, "#7E4F25", .7)], .12, "#DAA968")
    M["creamt"] = wash("creamt", "#F4E6C2", [(12, "#D8C393", .7)], .04, "#FDF5DF")
    M["potty"] = wash("potty", "#F3D46E", [(20, "#DDB24A", .75), (8, "#BC8D33", .7)], .05, "#FBE8A0")
    M["juice"] = wash("juice", "#F3A73C", [(10, "#DB8424", .7)], .05, "#FAC56C")
    M["cup"] = wash("cup", "#6FAEDD", [(13, "#4A84BA", .8), (5, "#33628F", .7)], .05, "#A2D0F0")
    M["tile"] = wash("tile", "#BFDDE6", [(24, "#9CC4D2", .6)], .05, "#DDEFF2")
    M["tub"] = wash("tub", "#FBF7EA", [(16, "#D6DFE3", .8), (6, "#B4C6D0", .7)], .03, "#FFFEF8")
    M["veil"] = blob("veil", "#FFFDF5", .10, .02)
    for n, c in (("red", "#D2402C"), ("blue", "#4B82C0"), ("green", "#5E9F47"), ("yellow", "#F2BE45"), ("cream", "#F1E2BB"), ("teal", "#3F8E8C"), ("orange", "#E58A3C")):
        M["rug_" + n] = wash("rug_" + n, c, [], .13)
    return M


def shape(P, M, pts, mat, w=5.0, shadow=(-.4, .9), grid=6, heavy=.2, color=INK):
    """Closed soft shape with its outline."""
    P.fill(smooth(pts, True), M[mat], shadow, grid)
    P.stroke(pts, w, color, closed=True, heavy=heavy)


def plate(P, M, pts, mat, w=5.0, r=12, shadow=(-.3, .95), grid=7):
    """Closed shape with straight edges and slightly rounded corners."""
    out, n = [], len(pts)
    for i in range(n):
        a, b, c = [np.array(pts[j % n], float) for j in (i - 1, i, i + 1)]
        u, v = a - b, c - b
        q = min(r, np.linalg.norm(u) * .4, np.linalg.norm(v) * .4)
        p0, p1 = b + u / np.linalg.norm(u) * q, b + v / np.linalg.norm(v) * q
        out += [tuple(p0), tuple((p0 + p1) / 2 * .5 + b * .5), tuple(p1)]
    c = lines(out, 4)
    P.fill(c, M[mat], shadow, grid)
    P.stroke(np.vstack([c, c[:2]]), w, raw=True, ends=(1, 1), rough=.12, heavy=.18)


# ------------------------------------------------------------------ the red fire engine
REAR, FRONT_WHEEL = (-300, -76), (226, 0)          # where his mitten grips the rear edge; where the front wheel stands
LADDER = (-232, -262)                              # and the ladder


def fire_engine(P, M, lift=0.0, shadow=True):
    """Big old toy engine, front to the right. About 660 x 330; lift: angle (radians) by which the rear is raised."""
    P.rng.seed("bigengine")
    if shadow:
        k = 1 - min(.5, lift)
        patch(P, 0 + 90 * lift, -4, 350 * k, 34, M["ground"])
        patch(P, 0 + 120 * lift, -2, 300 * k, 20, M["ground"])
    with P.move(FRONT_WHEEL, rot=lift):
        _engine(P, M)


def _wheel(P, M, x, y, r, near=True):
    P.fill(ellipse(x, y, r * .96, r), M["tyre"], grid=7)
    P.stroke(ellipse(x, y, r * .96, r, 0, 22), 6.8, closed=True)
    if not near:
        return
    P.stroke(ellipse(x, y, r * .80, r * .84, 0, 20), 2.6, "#6B625A", closed=True, rough=.2)
    for f, m, w in ((.62, "t_red", 4.8), (.36, "steel", 3.6)):
        P.fill(ellipse(x, y, r * f, r * f * 1.03), M[m], grid=5)
        P.stroke(ellipse(x, y, r * f, r * f * 1.03, 0, 18), w, closed=True)
    for i in range(6):
        a = i * math.pi / 3 + .3
        P.fill(ellipse(x + r * .49 * math.cos(a), y + r * .49 * math.sin(a), r * .055, r * .055), M["steel"], grid=2)
    P.fill(ellipse(x, y, r * .12, r * .12), M["t_red"], grid=3)
    P.stroke([(x - r * .62, y - r * .52), (x - r * .34, y - r * .78), (x, y - r * .86)], 4.2, "#8B8178", (.1, .1), rough=.2)


def _engine(P, M):
    r = 56
    for x in (-176, 246):
        _wheel(P, M, x, -r - 10, r - 4, False)
    P.fill(lines([(-290, -84), (300, -84), (286, -50), (-276, -50)]), M["dark"], grid=9)
    # body with lockers
    plate(P, M, [(-304, -78), (-304, -212), (34, -212), (34, -78)], "engine", 7.0, 16)
    P.stroke([(-294, -196), (-140, -198), (24, -196)], 7, "#F08A72", (.2, .2), rough=.15)
    for x in (-206, -112):
        plate(P, M, [(x - 40, -106), (x - 40, -182), (x + 40, -182), (x + 40, -106)], "engine2", 3.6, 8)
        P.stroke([(x + 18, -146), (x + 28, -146)], 6, "#F1E6C9", (.9, .9))
    # rolled-up hose on its reel
    for q, m, w in ((44, "hose", 5.4), (31, "hose", 3.6), (18, "t_red_side", 4.2)):
        P.fill(ellipse(-24, -146, q, q), M[m], grid=5)
        P.stroke(ellipse(-24, -146, q, q, 0, 20), w, closed=True)
    P.stroke([(18, -140), (24, -118), (14, -100), (24, -92)], 13, "#1E1814", (.9, .9), rough=.05)
    P.stroke([(18, -140), (24, -118), (14, -100), (24, -92)], 7.5, "#DCC08A", (.9, .9), rough=.05)
    P.fill(ellipse(-24, -146, 5, 5), M["bell"], grid=2)
    # bonnet, then the cab in front of it
    plate(P, M, [(140, -78), (150, -196), (262, -190), (300, -164), (306, -78)], "engine", 7.0, 24)
    P.stroke([(166, -184), (214, -182), (258, -176)], 7, "#F08A72", (.2, .2), rough=.15)
    for i in range(3):
        P.stroke([(178 + i * 18, -152), (180 + i * 18, -136)], 3.6, "#5E1512", (.6, .4))
    cab = [(30, -78), (30, -288), (48, -304), (142, -304), (164, -288), (188, -192), (188, -78)]
    plate(P, M, cab, "engine", 7.2, 14)
    plate(P, M, [(56, -206), (56, -272), (134, -272), (156, -206)], "pane", 5.0, 9)
    P.stroke([(72, -222), (92, -256)], 6, "#FFFFFF", (.2, .2), rough=.15, alpha=.8)
    P.stroke([(88, -218), (106, -250)], 4, "#FFFFFF", (.2, .2), rough=.15, alpha=.7)
    P.stroke([(50, -192), (50, -104), (58, -96), (152, -96), (160, -104), (160, -192)], 3.4, "#5E1512", (.4, .4), rough=.2)
    P.stroke([(66, -172), (88, -172)], 7, "#F1E6C9", (.9, .9))
    P.stroke([(44, -290), (92, -293), (138, -290)], 6, "#F08A72", (.2, .2), rough=.15)
    # two blue lights, off: nothing flashes here
    for x in (72, 122):
        P.stroke([(x - 17, -308), (x + 17, -308)], 11, "#1E1814", (.9, .9), rough=.05)
        shape(P, M, [(x - 15, -311), (x - 15, -328), (x - 7, -339), (x + 7, -339), (x + 15, -328), (x + 15, -311)], "lamp", 4.8, grid=4)
        P.stroke([(x - 7, -322), (x - 5, -330)], 4, "#FFFFFF", (.4, .3))
    # golden bell on the bonnet
    P.stroke([(204, -190), (204, -244), (232, -244)], 7, INK, (.9, .9), rough=.06)
    shape(P, M, [(222, -236), (218, -214), (208, -202), (236, -198), (264, -202), (254, -214), (250, -236), (236, -244)], "bell", 5.0, grid=4)
    P.fill(ellipse(236, -196, 6, 6), M["bell"], grid=3)
    P.stroke(ellipse(236, -196, 6, 6, 0, 12), 3.6, closed=True)
    P.stroke([(228, -230), (226, -216)], 4, "#FFF3C4", (.3, .3))
    # lamp, grille, bumper
    P.fill(ellipse(278, -140, 19, 21), M["steel"], grid=4)
    P.stroke(ellipse(278, -140, 19, 21, 0, 16), 5.0, closed=True)
    P.fill(ellipse(280, -139, 11, 13), M["bell"], grid=4)
    P.stroke([(272, -150), (278, -154), (285, -151)], 3.4, "#FFFFFF", (.3, .2))
    for i in range(3):
        P.stroke([(300 + i * 1.5 - 6 * i, -112 + i), (301 + i * 1.5 - 6 * i, -86)], 3.2, "#5E1512", (.5, .4))
    # mudguards and step
    P.fill(lines([(-92, -84), (128, -84), (128, -68), (-92, -68)]), M["steel"], grid=6)
    P.stroke([(-92, -84), (18, -85), (128, -84)], 4.6, ends=(.6, .6))
    P.stroke([(-92, -68), (18, -67), (128, -68)], 5.0, ends=(.6, .6))
    for x in (-206, 226):
        a = np.linspace(math.radians(188), math.radians(352), 12)
        up = [(x + 78 * math.cos(t), -r + 78 * math.sin(t)) for t in a]
        lo = [(x + 60 * math.cos(t), -r + 60 * math.sin(t)) for t in a[::-1]]
        P.fill(np.vstack([smooth(up), smooth(lo)]), M["engine2"], grid=6)
        P.stroke(up, 6.4, ends=(.5, .5))
        P.stroke(lo, 4.0, ends=(.4, .4))
        P.stroke([(x - 40, -r - 57), (x - 8, -r - 69), (x + 26, -r - 64)], 5, "#F08A72", (.2, .2), rough=.15)
    P.stroke([(300, -58), (318, -60), (322, -74)], 17, INK, (.9, .9), rough=.05)
    P.stroke([(300, -58), (318, -60), (322, -74)], 10, "#EFE3C6", (.9, .9), rough=.05)
    for x in (-206, 226):
        _wheel(P, M, x, -r, r)
    # wooden ladder on its two holders
    for x in (-226, -20):
        P.stroke([(x, -212), (x + 2, -250)], 10, INK, (.9, .9), rough=.05)
        P.stroke([(x, -212), (x + 2, -248)], 5, "#EFE3C6", (.9, .9), rough=.05)
    far, near = [(-322, -276), (26, -284)], [(-330, -248), (20, -256)]
    for i in range(9):
        t = .05 + i / 8 * .9
        a, b = [np.array(q[0]) + (np.array(q[1]) - q[0]) * t for q in (far, near)]
        P.stroke([a, (a + b) / 2, b], 8.4, INK, (.9, .9), rough=.05)
        P.stroke([a, (a + b) / 2, b], 4.4, "#D9A767", (.9, .9), rough=.05)
    for a, b in (far, near):
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1)
        P.stroke([a, m, b], 15, INK, (.9, .9), rough=.05)
        P.stroke([a, m, b], 9, "#E0B06C", (.9, .9), rough=.06)
        P.stroke([(a[0] + 12, a[1] - 2), (m[0], m[1] - 2), (b[0] - 12, b[1] - 2)], 2.4, "#F6DBA8", (.2, .2), rough=.2)


def dino(P, M, blink=False, gaze=(0, 0), low=0.0):
    """The dinosaur of the bedroom (props.dino, foot point at 116, 224), here with a live eye."""
    props.dino(P, M, low)
    x, y = [a + (b - a) * low for a, b in zip(*props.DINO_EYE)]
    P.fill(ellipse(x, y, 14, 15), M["dino"] if blink else M["white"], grid=4)
    if blink:
        P.stroke([(x - 13, y - 2), (x - 5, y + 6), (x + 5, y + 6), (x + 13, y - 1)], 4.6, ends=(.3, .3))
    else:
        P.stroke(ellipse(x, y, 14, 15, 0, 16), 3.8, closed=True)
        P.fill(ellipse(x + 3 + gaze[0], y + 1 + gaze[1], 6, 7.6), M["black"], grid=2)
        P.fill(ellipse(x + 1.5 + gaze[0], y - 2 + gaze[1], 2.1, 2.6), M["white"], grid=1)


# ------------------------------------------------------------------ toys for the shelves and the floor
def ball(P, M, r=60):
    P.rng.seed("ball")
    c = (0, -r)
    P.fill(ellipse(*c, r, r), M["creamt"], (-.5, .85), 6)
    for i, col in enumerate(("t_red", "t_blue", "t_yellow")):
        a0 = -2.5 + i * 2.09
        n = [(r * .10 * math.cos(a0 + .5), -r * 1.22 + r * .10 * math.sin(a0 + .5))]
        rim = [(r * .985 * math.cos(a), -r + r * .985 * math.sin(a)) for a in np.linspace(a0, a0 + 1.02, 10)]
        P.fill(np.vstack([smooth([n[0], tuple((np.array(n[0]) + rim[0]) / 2 + [r * .06, -r * .05]), rim[0]]), rim, smooth([rim[-1], tuple((np.array(n[0]) + rim[-1]) / 2 + [r * .06, r * .05]), n[0]])]), M[col], (-.5, .85), 5)
        for q in (rim[0], rim[-1]):
            P.stroke([n[0], tuple((np.array(n[0]) + q) / 2 + [r * .06, (-1 if q is rim[0] else 1) * r * .05]), q], 3.6 * (r / 60) ** .5, ends=(.6, .6))
    P.fill(ellipse(0, -r * 1.22, r * .13, r * .11), M["creamt"], grid=3)
    P.stroke(ellipse(0, -r * 1.22, r * .13, r * .11, 0, 12), 3.2, closed=True)
    P.stroke(ellipse(*c, r, r, 0, 26), 6.0 * (r / 60) ** .5, closed=True, heavy=.25)


def teddy(P, M):
    P.rng.seed("teddy")
    for sg in (-1, 1):
        shape(P, M, [(sg * 20, -18), (sg * 44, -30), (sg * 62, -20), (sg * 60, -2), (sg * 36, 0), (sg * 18, -4)], "bear", 5)
    shape(P, M, [(-36, -20), (-42, -56), (-28, -86), (0, -92), (28, -86), (42, -56), (36, -20), (0, -8)], "bear", 5.4)
    shape(P, M, [(-20, -26), (-24, -52), (0, -68), (24, -52), (20, -26), (0, -18)], "snout", 2.6, color="#96592B")
    for sg in (-1, 1):
        shape(P, M, [(sg * 34, -80), (sg * 54, -62), (sg * 58, -42), (sg * 44, -38), (sg * 34, -54)], "bear", 5)
        shape(P, M, [(sg * 26, -146), (sg * 34, -164), (sg * 50, -160), (sg * 52, -142), (sg * 40, -132)], "bear", 5)
    shape(P, M, [(-44, -112), (-38, -142), (0, -154), (38, -142), (44, -112), (28, -88), (0, -82), (-28, -88)], "bear", 5.6)
    shape(P, M, [(-17, -104), (0, -116), (17, -104), (12, -90), (0, -86), (-12, -90)], "snout", 3.0)
    P.fill(ellipse(0, -108, 7, 5), M["black"], grid=2)
    P.stroke([(0, -103), (0, -97), (-7, -93)], 2.8, ends=(.6, .2))
    P.stroke([(0, -97), (7, -93)], 2.8, ends=(.6, .2))
    for x in (-17, 17):
        P.fill(ellipse(x, -120, 4.6, 5.4), M["black"], grid=2)
        P.fill(ellipse(x - 1.4, -122, 1.5, 1.8), M["white"], grid=1)
    for sg in (-1, 1):                          # a little bow
        shape(P, M, [(0, -84), (sg * 20, -94), (sg * 22, -76)], "t_red", 3.4, grid=4)


def rings(P, M):
    P.rng.seed("rings")
    y = 0
    for w, col in ((52, "t_red"), (45, "t_yellow"), (38, "t_green"), (30, "t_blue"), (22, "t_red")):
        shape(P, M, [(-w, y - 11), (-w + 8, y - 22), (w - 8, y - 22), (w, y - 11), (w - 8, y), (-w + 8, y)], col, 4.8, grid=5)
        P.stroke([(-w + 14, y - 16), (0, y - 17)], 3.4, "#FFF3D8", (.1, .1), alpha=.6)
        y -= 21
    P.fill(ellipse(0, y - 9, 14, 14), M["t_yellow"], grid=4)
    P.stroke(ellipse(0, y - 9, 14, 14, 0, 14), 4.6, closed=True)


def horse(P, M):
    """Little wooden horse on a rocker."""
    P.rng.seed("horse")
    for x in (-34, 30):
        shape(P, M, [(x - 9, -52), (x + 9, -52), (x + 10, -12), (x - 8, -12)], "plain", 4.6, grid=5)
    shape(P, M, [(-50, -62), (-44, -84), (-10, -80), (24, -88), (34, -122), (46, -138), (66, -130), (82, -110), (74, -98), (56, -100), (50, -70), (40, -50), (-40, -48)], "plain", 5.2)
    shape(P, M, [(30, -92), (26, -118), (40, -142), (50, -136), (40, -116), (42, -94)], "t_red", 3.8, grid=5)
    P.stroke([(-48, -76), (-64, -66), (-66, -44)], 9, "#B02E24", (.7, .2), rough=.1)
    P.fill(ellipse(58, -120, 3.6, 4.2), M["black"], grid=2)
    shape(P, M, [(-22, -84), (-18, -66), (8, -66), (12, -86)], "t_blue", 3.8, grid=5)
    P.stroke([(-66, -12), (-30, -1), (0, 1), (32, -1), (68, -14)], 13, INK, (.8, .8), rough=.05)
    P.stroke([(-64, -12), (-30, -2), (0, 0), (32, -2), (66, -14)], 7.5, "#D0553F", (.8, .8), rough=.05)


def train(P, M):
    """Wooden engine with one waggon, about 240 wide."""
    P.rng.seed("train")
    plate(P, M, [(-120, -18), (-120, -52), (-30, -52), (-30, -18)], "t_blue", 4.8, 6)
    for x, c in ((-100, "t_yellow"), (-74, "t_red"), (-50, "t_green")):
        P.fill(ellipse(x, -58, 14, 14), M[c], grid=4)
        P.stroke(ellipse(x, -58, 14, 14, 0, 14), 4.0, closed=True)
    plate(P, M, [(-122, -20), (-122, -46), (-28, -46), (-28, -20)], "t_blue", 4.8, 6)
    P.stroke([(-28, -22), (-6, -22)], 6, INK, (.9, .9))
    plate(P, M, [(-6, -18), (-6, -84), (44, -84), (44, -18)], "t_red", 4.8, 6)
    plate(P, M, [(6, -50), (6, -72), (32, -72), (32, -50)], "pane", 3.4, 4)
    P.stroke([(-14, -88), (52, -88)], 11, INK, (.9, .9), rough=.05)
    P.stroke([(-11, -89), (49, -89)], 5.5, "#4A8339", (.9, .9), rough=.05)
    plate(P, M, [(42, -20), (42, -56), (104, -56), (110, -38), (104, -20)], "t_green", 4.8, 9)
    plate(P, M, [(78, -56), (74, -86), (98, -86), (94, -56)], "t_yellow", 4.4, 5)
    for x, r in ((-100, 15), (-50, 15), (14, 18), (62, 15), (94, 15)):
        P.fill(ellipse(x, -r, r, r), M["plain"], grid=4)
        P.stroke(ellipse(x, -r, r, r, 0, 14), 4.4, closed=True)
        P.fill(ellipse(x, -r, 4, 4), M["t_red"], grid=2)


def little_car(P, M, col="yellow"):
    P.rng.seed("car" + col)
    shape(P, M, [(-62, -16), (-60, -36), (-36, -42), (-24, -64), (18, -64), (34, -42), (58, -36), (62, -16), (0, -12)], "t_" + col, 5)
    plate(P, M, [(-20, -42), (-14, -57), (12, -57), (22, -42)], "pane", 3.2, 4)
    for x in (-36, 36):
        P.fill(ellipse(x, -15, 15, 15), M["tyre"], grid=4)
        P.stroke(ellipse(x, -15, 15, 15, 0, 14), 4.4, closed=True)
        P.fill(ellipse(x, -15, 6, 6), M["hub"], grid=3)


def cube(P, M, col, s=60, turn=.5, high=1.0, at=(0, 0)):
    """Smooth wooden block; at: middle of its footprint."""
    P.rng.seed(f"cube{col}{turn}{s}")

    def g(a):
        return np.array([math.cos(a), .46 * math.sin(a)]) * s
    u, v, c, up = g(turn), g(turn + math.pi / 2), np.array(at, float), np.array([0, -s * high])
    q = [c + u * (a - .5) + v * (b - .5) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))]
    sides = []
    for i in range(4):
        a, b = q[i], q[(i + 1) % 4]
        o = (a + b) / 2 - c
        if o[1] > .01:
            sides.append((o[0], a, b))
    for x, a, b in sorted(sides, key=lambda k: k[0]):
        props.face(P, [a, b, b + up, a + up], M[f"t_{col}" + ("_side" if x < 0 else "")], 4.8)
    props.face(P, [k + up for k in q], M[f"t_{col}_top"], 4.8)


def tower(P, M):
    """Two blocks and a roof."""
    cube(P, M, "green", 78, .45)
    cube(P, M, "yellow", 62, .62, 1.0, (0, -78))
    P.rng.seed("roof")
    props.face(P, [(-46, -134), (18, -122), (-6, -190)], M["t_red_side"], 4.8)
    props.face(P, [(18, -122), (46, -142), (-6, -190)], M["t_red"], 4.8)


def basket(P, M):
    """Wicker basket full of toys, about 190 wide."""
    P.rng.seed("basket")
    patch(P, 6, -2, 112, 16, M["ground"])
    with P.move((0, 0), (-46, -92), -.25, .55):
        rings(P, M)
    P.rng.seed("basket2")
    for x, y, r, c in ((38, -112, 25, "t_blue"), (2, -118, 22, "t_yellow"), (64, -98, 18, "t_green")):
        P.fill(ellipse(x, y, r, r), M[c], grid=5)
        P.stroke(ellipse(x, y, r, r, 0, 16), 4.8, closed=True)
    b = [(-92, -98), (-84, -40), (-70, -4), (-36, 4), (0, 6), (36, 4), (70, -4), (84, -40), (92, -98), (50, -88), (0, -84), (-50, -88)]
    P.fill(smooth(b, True), M["wicker"], (-.5, .85), 7)
    for j in range(5):
        y = -78 + j * 17
        w = 88 - j * 4.6
        for i in range(9):
            x0 = -w + 2 * w * i / 9
            x1 = x0 + 2 * w / 9
            s = 1 if (i + j) % 2 else -1
            sag = 9 * (1 - ((x0 + x1) / 2 / w) ** 2)
            P.stroke([(x0 + 2, y + sag), ((x0 + x1) / 2, y + sag + 4.5 * s), (x1 - 2, y + sag)], 2.8, "#6B4022", (.3, .3), rough=.2)
    P.stroke(b[:9], 6.0, ends=(.6, .6), heavy=.2)
    P.stroke([(-94, -98), (-50, -87), (0, -83), (50, -87), (94, -98)], 15, INK, (.8, .8), rough=.06)
    P.stroke([(-93, -99), (-50, -88), (0, -84), (50, -88), (93, -99)], 9, "#DAA968", (.8, .8), rough=.08)


# ------------------------------------------------------------------ things that lie flat on the floor
RUG = (0.05, .12, 1.52)                             # middle and radius in metres
RINGS = ((1.00, "red"), (.93, "cream"), (.86, "teal"), (.70, "yellow"), (.62, "red"), (.50, "blue"), (.38, "cream"), (.31, "orange"), (.19, "teal"), (.09, "yellow"))


def _circle(view, r, n=96, off=0.0):
    x, y, R = RUG
    return [place(view, x + R * r * math.cos(a + off), y + R * r * math.sin(a + off)) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)]


def rug(P, M, view):
    """Big round woven rug, drawn in the perspective of the view."""
    P.rng.seed("rug")
    P.step = .00004                             # hundreds of strokes: with the usual step the rug would lie over the toys
    for a, b in zip(_circle(view, 1.0, 120), _circle(view, 1.055, 120, .008)):
        col = "#F1E2BB" if P.rng.random() < .8 else "#8C5A30"            # always asked, so no fringe changes its colour while the camera moves
        P.stroke([a[:2], ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1), b[:2]], 3.4 * a[2] / 450, col, (.8, .4), rough=.2)
    for r, col in RINGS:
        c = np.array([q[:2] for q in _circle(view, r)])
        P.fill(c, M["rug_" + col], (0, 1), 26)
        P.stroke(np.vstack([c, c[:2]]), 5.2 if r == 1 else 3.0, INK if r == 1 else "#4B2A1C", raw=True, ends=(1, 1), rough=.18)
    # woven triangles and little dashes, the same all around
    for r0, r1, n, col in ((.72, .845, 30, "red"), (.40, .485, 18, "cream")):
        for i in range(n):
            a = 2 * math.pi * i / n
            d = math.pi / n * .86
            x, y, R = RUG
            q = [place(view, x + R * r * math.cos(t), y + R * r * math.sin(t))[:2] for r, t in ((r0, a - d), (r1, a), (r0, a + d))]
            c = lines(q, 7)
            P.fill(c, M["rug_" + col], (0, 1), 14)
            P.stroke(np.vstack([c, c[:2]]), 2.4, "#4B2A1C", raw=True, ends=(1, 1), rough=.2)
    for r0, r1, n, col in ((.945, .985, 60, "#F2BE45"), (.64, .68, 40, "#8E2A20"), (.225, .275, 14, "#F1E2BB")):
        a, b = _circle(view, r0, n, .05), _circle(view, r1, n, .05)
        for p, q in zip(a, b):
            P.stroke([p[:2], ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), q[:2]], 6.0 * p[2] / 450, col, (.8, .8), rough=.15)


def board_game(P, M, view, x, y, turn=-.35):
    """A winding path of coloured fields and four pawns; nothing to read on it."""
    P.rng.seed("board")
    c, s = math.cos(turn), math.sin(turn)

    def at(u, v):
        return place(view, x + u * c - v * s, y + u * s + v * c)
    k = at(0, 0)[2] / 420
    e = lines([at(u, v)[:2] for u, v in ((-.44, -.32), (.44, -.32), (.44, .32), (-.44, .32))], 8)
    P.fill(e + [0, 7 * k], M["wicker"], (0, 1), 14)
    P.stroke(np.vstack([e, e[:2]]) + [0, 7 * k], 5 * k ** .5, raw=True, ends=(1, 1), rough=.12)
    P.fill(e, M["creamt"], (0, 1), 14)
    P.stroke(np.vstack([e, e[:2]]), 4.4 * k ** .5, raw=True, ends=(1, 1), rough=.12)
    path = [(-.36 + .72 * i / 20, .20 * math.sin(i / 20 * math.pi * 2.6)) for i in range(21)]
    for i in range(20):
        (u0, v0), (u1, v1) = path[i], path[i + 1]
        d = np.array([u1 - u0, v1 - v0])
        n = np.array([-d[1], d[0]]) / np.linalg.norm(d) * .038
        q = lines([at(*p)[:2] for p in ((u0 - n[0], v0 - n[1]), (u1 - n[0], v1 - n[1]), (u1 + n[0], v1 + n[1]), (u0 + n[0], v0 + n[1]))], 6)
        P.fill(q, M["t_" + ("red", "yellow", "blue", "green")[i % 4]], (0, 1), 8)
        P.stroke(np.vstack([q, q[:2]]), 2.4 * k ** .5, "#4B2A1C", raw=True, ends=(1, 1), rough=.15)
    for u, v, col in ((-.24, .02, "red"), (.05, -.20, "blue"), (.20, .16, "yellow"), (.36, -.12, "green")):
        px, py, kk = at(u, v)
        with P.move((0, 0), (px, py), scale=kk * .0024):
            shape(P, M, [(-17, 0), (-15, -10), (-6, -22), (-5, -36), (5, -36), (6, -22), (15, -10), (17, 0), (0, 5)], "t_" + col, 4.6, grid=4)
            P.fill(ellipse(0, -44, 12, 12), M["t_" + col], grid=4)
            P.stroke(ellipse(0, -44, 12, 12, 0, 14), 4.4, closed=True)


# (drawing, x, y in metres, metres per unit, more)
FLOOR = [
    (basket, -2.05, 1.95, .0034, {}),
    (tower, -1.98, .62, .0030, {}),
    (cube, -1.62, .10, .0030, dict(col="blue", s=58, turn=.3)),
    (cube, -2.12, -.12, .0030, dict(col="red", s=58, turn=.75)),
    (cube, -1.74, -.62, .0030, dict(col="yellow", s=58, turn=.5)),
    (ball, 2.12, .72, .0034, dict(r=60)),
    (cube, 1.52, 1.30, .0030, dict(col="green", s=58, turn=.35)),
]
GAME = (1.74, -.30)
# (drawing, angle on the wall, height of the shelf board, metres per unit, more)
SHELF = [
    (teddy, -47.5, 1.52, .0027, {}), (rings, -39.5, 1.52, .0027, {}), (little_car, -32.5, 1.52, .0026, dict(col="yellow")),
    (train, -43.5, .86, .0027, {}), (horse, -32.5, .86, .0027, {}),
    (ball, -79, 1.78, .0026, dict(r=54)), (teddy, -69, 1.78, .0026, {}), (horse, -76, 1.20, .0026, {}), (cube, -66, 1.20, .0030, dict(col="blue", s=52)), (rings, -78, .62, .0027, {}), (little_car, -68, .62, .0028, dict(col="red")),
    (rings, 65.5, 1.78, .0027, {}), (teddy, 73, 1.78, .0026, {}), (little_car, 65.5, 1.20, .0027, dict(col="blue")), (ball, 72.5, 1.20, .0026, dict(r=54)), (train, 69, .62, .0026, {}),
]


def on_shelf(view, deg, z):
    a, r = math.radians(deg), 4.0 - .20
    return place(view, r * math.sin(a), r * math.cos(a), z)


def shelf_toys(P, M, view):
    for draw, deg, z, unit, more in SHELF:
        x, y, k = on_shelf(view, deg, z)
        if -80 < x < 2000 and 40 < y < 1200:
            with P.move((0, 0), (x, y), scale=unit * k):
                draw(P, M, **more)


def floor_toys(P, M, view, only=lambda x, y: True):
    for draw, x, y, unit, more in sorted((q for q in FLOOR if only(q[1], q[2])), key=lambda q: -q[2]):
        px, py, k = place(view, x, y)
        if not (0 < k < 3000 and -200 < px < 2120 and py < 1250):
            continue
        with P.move((0, 0), (px, py), scale=unit * k):
            if draw is not basket:
                patch(P, 4, -4, 62, 15, M["ground"])
            draw(P, M, **more)
    if only(*GAME):
        board_game(P, M, view, *GAME)
