"""Toys and thought pictures, drawn with the same brush as Pysio. No brand names, no logos, no lettering."""
import math

import numpy as np

from inkdraw import INK, ellipse, patch, smooth, wash

COLORS = {"red": ("#D8432F", "#B02E24", "#85211D", "#EA6A50"), "blue": ("#4B82C0", "#326097", "#234670", "#74A4D6"),
          "yellow": ("#F2BE45", "#D6962B", "#AC701F", "#FAD877"), "green": ("#6DAA4C", "#4A8339", "#31602B", "#92C76D")}


def mats():
    M = {}
    for n, (a, b, c, l) in COLORS.items():
        M["t_" + n] = wash("t_" + n, a, [(26, b, .7), (9, c, .7)], .05, l)
        M["t_" + n + "_side"] = wash("t_" + n + "_side", b, [(14, c, .7)], .05)
        M["t_" + n + "_top"] = wash("t_" + n + "_top", l, [(7, a, .7)], .05)
    M["tyre"] = wash("tyre", "#3A3430", [(14, "#1F1B18", .8)], .06, "#575049")
    M["hub"] = wash("hub", "#EFE3C6", [(6, "#C9B78F", .8)], .04)
    M["belly"] = wash("belly", "#CFE08F", [(9, "#A5BF66", .7)], .05)
    M["dino"] = wash("dino", "#62A74B", [(34, "#458539", .75), (13, "#2F642C", .75)], .08, "#8CC56A")
    M["shelf"] = wash("shelf", "#B98148", [(12, "#8C5A30", .8)], .08, "#D09B60")
    M["wall"] = wash("wall", "#EBCF9A", [(30, "#D7B075", .6)], .08, "#F5E0B4")
    M["floor"] = wash("floor", "#C98F52", [(14, "#A66E3A", .7)], .08)
    M["rug"] = wash("rug", "#E9D7A6", [(8, "#C9AE74", .8)], .06)
    M["ground2"] = None
    return M


def lines(pts, step=5.0):
    """Closed outline with straight edges."""
    out = []
    for a, b in zip(pts, list(pts[1:]) + [pts[0]]):
        a, b = np.array(a, float), np.array(b, float)
        k = max(2, int(np.linalg.norm(b - a) / step))
        out += [a + (b - a) * i / k for i in range(k)]
    return np.array(out)


def face(P, pts, mat, w=5.0):
    c = lines(pts)
    P.fill(c, mat, (-.3, .95), 7)
    P.stroke(np.vstack([c, c[:2]]), w, raw=True, ends=(1, 1), rough=.12, heavy=.15)


def brick(P, M, col, cx, cy, n=2, m=2, turn=.5, size=1.0, high=1.0):
    """Building brick with big studs, seen from slightly above. cx, cy: middle of its footprint."""
    P.rng.seed(f"brick{col}{n}{m}{turn}")
    S, H = 34 * size, 40 * size * high

    def g(a):
        return np.array([math.cos(a), .46 * math.sin(a)])
    u, v, c, up = g(turn) * S, g(turn + math.pi / 2) * S, np.array([cx, cy], float), np.array([0, -H])

    def p(a, b):
        return c + u * (a - n / 2) + v * (b - m / 2)
    corners = [p(0, 0), p(n, 0), p(n, m), p(0, m)]
    patch(P, cx + 8 * size, cy + 6 * size, (n + m) * S * .52, (n + m) * S * .22, M["ground"])
    sides = []
    for i in range(4):
        a, b = corners[i], corners[(i + 1) % 4]
        out = (a + b) / 2 - c
        if out[1] > .01:
            sides.append((out[0], a, b))
    sides.sort(key=lambda q: q[0])
    for i, (x, a, b) in enumerate(sides):
        face(P, [a, b, b + up, a + up], M[f"t_{col}" + ("_side" if x < 0 else "")], 4.6 * size ** .5)
    face(P, [q + up for q in corners], M[f"t_{col}_top"], 4.6 * size ** .5)
    studs = sorted(((p(i + .5, j + .5) + up) for i in range(n) for j in range(m)), key=lambda q: q[1])
    for q in studs:
        rx, ry, h = 10.5 * size, 5.6 * size, 8.5 * size
        t = np.linspace(0, math.pi, 12)
        body = [(q[0] + rx * math.cos(a), q[1] + ry * math.sin(a)) for a in t] + [(q[0] - rx * math.cos(a), q[1] - h + ry * math.sin(-a) * -1) for a in t]
        P.fill(np.array(body), M[f"t_{col}"], (-.6, .8), 4)
        P.stroke([(q[0] + rx, q[1] - h)] + [(q[0] + rx * math.cos(a), q[1] + ry * math.sin(a)) for a in t] + [(q[0] - rx, q[1] - h)], 3.6 * size ** .5, ends=(.7, .7), rough=.1)
        e = ellipse(q[0], q[1] - h, rx, ry, 0, 18)
        P.fill(e, M[f"t_{col}_top"], grid=4)
        P.stroke(e, 3.4 * size ** .5, closed=True, rough=.1)


def wheel(P, M, x, y, r, front=True):
    P.fill(ellipse(x, y, r * .92, r), M["tyre"], grid=6)
    P.stroke(ellipse(x, y, r * .92, r, 0, 20), 6.0, closed=True)
    if front:
        P.fill(ellipse(x - 1, y, r * .52, r * .58), M["t_red"], grid=5)
        P.stroke(ellipse(x - 1, y, r * .52, r * .58, 0, 16), 4.0, closed=True)
        P.fill(ellipse(x - 1, y, r * .22, r * .25), M["hub"], grid=4)
        P.stroke(ellipse(x - 1, y, r * .22, r * .25, 0, 12), 3.0, closed=True)
        P.stroke([(x - r * .62, y - r * .44), (x - r * .36, y - r * .72), (x - r * .02, y - r * .80)], 3.6, "#8B8178", (.1, .1), rough=.2)


def ride_on_car(P, M):
    """Little red car to sit on and push along; front to the left. About 400 x 270."""
    P.rng.seed("car")
    patch(P, 205, 246, 226, 26, M["ground"])
    for x, y in ((136, 202), (330, 200)):
        wheel(P, M, x, y, 32, False)
    # steering wheel: far half, column, near half
    ring = ellipse(172, 40, 50, 17, -.16, 28)
    P.stroke([(150, 118), (158, 84), (169, 44)], 15, "#2A2521", (.9, .9), rough=.06)
    body = [(14, 190), (12, 160), (22, 136), (46, 120), (86, 110), (128, 104), (160, 106), (184, 122), (204, 138), (236, 142), (264, 132), (282, 112), (306, 100), (338, 102), (366, 118),
            (384, 146), (390, 178), (384, 204), (360, 212), (340, 190), (306, 178), (274, 190), (256, 214), (150, 218), (132, 194), (100, 180), (66, 190), (50, 212), (26, 210)]
    P.fill(smooth(body, True), M["t_red"], (-.2, 1), 8)
    P.stroke(body, 7.4, closed=True, heavy=.25)
    for s, w in (([(46, 140), (92, 126), (146, 124)], 2.8), ([(204, 154), (238, 160), (270, 150)], 3.0), ([(160, 122), (180, 146), (182, 206)], 2.8), ([(296, 118), (330, 116), (360, 136)], 2.6)):
        P.stroke(s, w, "#5E1512", (.4, .08), rough=.2)
    P.stroke([(60, 128), (98, 118), (134, 115)], 6, "#F29B82", (.1, .1), rough=.2, alpha=.85)
    P.stroke([(300, 110), (326, 108), (350, 118)], 6, "#F29B82", (.1, .1), rough=.2, alpha=.85)
    # friendly front: lamp, grille, bumper
    for i in range(4):
        P.stroke([(20 + i * 7, 160 - i * 2), (19 + i * 7, 176 - i), (21 + i * 7, 192)], 2.8, "#5E1512", (.5, .3), rough=.15)
    P.fill(ellipse(60, 146, 15, 17), M["hub"], grid=4)
    P.stroke(ellipse(60, 146, 15, 17, 0, 14), 4.6, closed=True)
    P.stroke([(54, 140), (59, 136), (65, 138)], 3.0, "#FFFFFF", (.2, .1))
    P.stroke([(8, 200), (20, 208), (44, 208)], 11, "#EFE3C6", (.8, .6), rough=.05)
    P.stroke([(5, 195), (18, 203), (46, 202)], 3.6, ends=(.5, .3))
    P.stroke([(6, 206), (20, 215), (44, 214)], 3.6, ends=(.5, .3))
    for x, y in ((98, 212), (306, 211)):
        wheel(P, M, x, y, 38)
    P.stroke(ring, 13, "#2A2521", closed=True, rough=.05)
    P.stroke([(126, 47), (170, 42), (218, 32)], 8, "#2A2521", (.9, .9), rough=.05)
    P.stroke([(134, 32), (160, 25), (190, 22)], 3.0, "#8B8178", (.1, .1), rough=.2)


# the little dinosaur, sitting and lying flat on its belly: the same points, so it can get up
DINO_SPIKES = [(30, 176), (52, 154), (72, 128), (88, 98), (98, 66), (108, 36), (128, 14)], [(8, 197), (36, 181), (64, 166), (92, 156), (118, 153), (142, 146), (164, 134)]
DINO_ARM = [(150, 122), (172, 128), (190, 124), (192, 134), (176, 142), (150, 140)], [(172, 198), (196, 206), (222, 206), (228, 216), (204, 223), (172, 216)]
DINO_BODY = ([(4, 206), (28, 184), (52, 164), (74, 140), (92, 108), (102, 74), (112, 42), (134, 20), (166, 14), (198, 24), (216, 44), (214, 62), (194, 74), (166, 78), (156, 90), (162, 116), (168, 146), (162, 176),
              (164, 196), (178, 210), (174, 222), (140, 224), (132, 208), (112, 208), (104, 224), (68, 224), (62, 212), (70, 200), (48, 200), (24, 212)],
             [(-28, 214), (0, 202), (28, 187), (56, 172), (88, 160), (116, 157), (138, 151), (158, 138), (188, 131), (220, 140), (238, 160), (236, 180), (216, 193), (192, 198), (182, 202), (180, 207), (180, 212), (178, 216),
              (176, 219), (172, 222), (164, 224), (148, 225), (136, 225), (122, 225), (104, 225), (74, 225), (56, 224), (44, 221), (24, 220), (-2, 219)])
DINO_BELLY = [(148, 88), (154, 116), (160, 146), (154, 176), (138, 190), (128, 176), (134, 146), (134, 116), (138, 94)], [(180, 200), (174, 208), (164, 215), (146, 219), (124, 220), (120, 214), (136, 209), (152, 204), (168, 199)]
DINO_LEG = [(100, 170), (88, 182), (86, 200)], [(94, 184), (78, 194), (82, 212)]
DINO_MARKS = [([(66, 168), (74, 160), (84, 158)], [(56, 188), (65, 182), (75, 181)]), ([(92, 128), (102, 122), (112, 124)], [(98, 174), (108, 169), (118, 171)]),
              ([(108, 86), (118, 82), (126, 86)], [(132, 167), (142, 163), (150, 167)]), ([(54, 186), (60, 180), (68, 180)], [(26, 205), (33, 199), (42, 198)])]
DINO_MOUTH = [(212, 56), (194, 62), (174, 58), (168, 51)], [(234, 175), (216, 181), (196, 177), (190, 170)]
DINO_NOSE = (207, 38), (228, 155)
DINO_EYE = (160, 38), (186, 155)


def dino(P, M, low=0.0):
    """Small green dinosaur, looking to the right. About 230 x 240. low: 0 it sits .. 1 it lies flat on its belly, its head on the floor."""
    def at(pair):
        a, b = (np.array(q, float) for q in pair)
        return a + (b - a) * low
    P.rng.seed("dino")
    patch(P, 116 - 6 * low, 226, 112 + 24 * low, 17, M["ground"])
    for i, (x, y) in enumerate(at(DINO_SPIKES)):
        a = -2.35 + i * .12 + low * (.50 - .10 * i)
        t = np.array([math.cos(a), math.sin(a)])
        s = np.array([-t[1], t[0]])
        c = np.array([x, y]) + t * -5
        face(P, [c - s * 11, c + t * 23, c + s * 11], M["t_yellow"], 4.0)
    arm, body = at(DINO_ARM), at(DINO_BODY)
    P.fill(smooth(body, True), M["dino"], (-.6, .8), 6)
    P.fill(smooth(at(DINO_BELLY), True), M["belly"], (-.4, .9), 5)
    if low < .3:
        for y, w in ((110, 10), (130, 12), (150, 12), (170, 10)):
            P.stroke([(137 - (y > 120) * 2, y), (145, y + 3), (155, y)], 2.0 * (1 - low / .3) + .01, "#6C8A3E", (.2, .2), rough=.2)
    P.stroke(body, 6.4, closed=True, heavy=.25)
    P.fill(smooth(arm, True), M["dino"], (-.2, 1), 5)
    P.stroke(arm, 4.6, ends=(.2, .2))
    P.stroke(at(DINO_LEG), 3.6, ends=(.1, .5))
    for s in DINO_MARKS:
        P.stroke(at(s), 4.0, "#2F642C", (.3, .1), rough=.2)
    x, y = at(DINO_EYE)
    P.fill(ellipse(x, y, 12, 13), M["white"], grid=4)
    P.stroke(ellipse(x, y, 12, 13, 0, 14), 3.8, closed=True)
    P.fill(ellipse(x + 4, y + 2, 5, 6.4), M["black"], grid=2)
    P.fill(ellipse(x + 2.6, y - 1, 1.8, 2.2), M["white"], grid=1)
    P.stroke(at(DINO_MOUTH), 3.6, ends=(.3, .15))
    P.fill(ellipse(*at(DINO_NOSE), 2.2, 2.6), M["black"], grid=1)


def fire_engine(P, M):
    """Tiny wooden toy engine, clearly a toy. About 150 x 90."""
    P.rng.seed("engine")
    face(P, [(8, 66), (8, 34), (92, 34), (92, 66)], M["t_red"], 4.4)
    face(P, [(92, 66), (92, 14), (128, 14), (142, 40), (142, 66)], M["t_red"], 4.4)
    face(P, [(102, 22), (124, 22), (133, 40), (102, 40)], M["t_blue_top"], 3.4)
    for a, b in (((4, 28), (100, 8)), ((6, 20), (98, 0))):
        P.stroke([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), b], 5.0, "#D6962B", (.9, .9), rough=.05)
    for i in range(6):
        x = 16 + i * 15
        P.stroke([(x, 25.5 - i * 3.1), (x, 17.5 - i * 3.1)], 3.4, "#AC701F", (.9, .9))
    P.fill(ellipse(110, 9, 6, 5), M["t_blue"], grid=3)
    P.stroke(ellipse(110, 9, 6, 5, 0, 10), 3.0, closed=True)
    for x in (34, 112):
        P.fill(ellipse(x, 70, 14, 14), M["tyre"], grid=4)
        P.stroke(ellipse(x, 70, 14, 14, 0, 14), 3.8, closed=True)
        P.fill(ellipse(x, 70, 5.4, 5.4), M["hub"], grid=3)


def playroom(P, M):
    """What he imagines: his playroom, simple enough for a two-year-old. About 330 x 230, origin in the middle."""
    P.rng.seed("playroom")
    room = ellipse(0, 4, 168, 108, 0, 60)
    P.fill(room, M["wall"], (-.3, .95), 8)
    low = np.array([q for q in room if q[1] > 42])
    P.fill(np.vstack([[(-158, 42)], low[np.argsort(-low[:, 0])][::-1], [(158, 42)]]), M["floor"], (0, 1), 8)
    P.stroke([(-157, 42), (0, 41), (157, 42)], 3.6, ends=(.5, .5))
    P.stroke([(-96, -84), (-10, -103), (92, -86)], 9, "#A66E3A", (.6, .6), rough=.08)       # beam under the roof
    # round window
    P.fill(ellipse(-92, -34, 29, 30), M["t_blue_top"], grid=5)
    P.stroke(ellipse(-92, -34, 29, 30, 0, 20), 8, "#8C5A30", closed=True)
    P.stroke([(-92, -62), (-92, -6)], 4, "#8C5A30", (.9, .9))
    P.stroke([(-119, -34), (-65, -34)], 4, "#8C5A30", (.9, .9))
    # shelf with a ball, a book-free row of toys
    for y in (-34, 12):
        face(P, [(12, y), (128, y), (128, y + 8), (12, y + 8)], M["shelf"], 3.6)
    face(P, [(8, -66), (15, -66), (15, 42), (8, 42)], M["shelf"], 3.4)
    face(P, [(126, -66), (133, -66), (133, 42), (126, 42)], M["shelf"], 3.4)
    P.fill(ellipse(38, -50, 15, 15), M["t_yellow"], grid=4)
    P.stroke(ellipse(38, -50, 15, 15, 0, 14), 3.8, closed=True)
    P.stroke([(26, -58), (38, -50), (52, -55)], 3, "#D8432F", (.6, .6))
    with P.move((116, 224), (92, -35), scale=.17):
        dino(P, M)
    brick(P, M, "blue", 42, 8, 2, 1, .25, .55)
    brick(P, M, "green", 92, 9, 2, 1, .25, .55)
    # rug and the little fire engine
    for r, c in ((1, "t_red_top"), (.74, "rug"), (.46, "t_blue_top")):
        P.fill(ellipse(-10, 78, 92 * r, 24 * r), M[c], grid=6)
        P.stroke(ellipse(-10, 78, 92 * r, 24 * r, 0, 30), 3.4, closed=True)
    with P.move((75, 84), (-14, 86), scale=.80):
        fire_engine(P, M)
    P.stroke(room, 5.0, closed=True, heavy=.2)


# ------------------------------------------------------------------ where the toys stand
# camera position, axes and lens of each room picture (from scene_bedroom.cam_at, frames 125 and 318, see plate.py)
VIEWS = {
    "bed": ((-0.8465, -3.7133, 2.4992), ((0.9874, 0.15825, 0.0), (-0.04464, 0.2785, 0.9594), (0.15183, -0.94731, 0.28206)), 32.0),
    "room": ((-0.6988, -5.15, 1.7997), ((0.997, 0.07735, 0.0), (-0.01327, 0.17107, 0.98517), (0.0762, -0.98222, 0.17158)), 32.0),
}


def on_floor(view, x, y):
    """Floor point in metres -> picture point and pixels per metre there."""
    p, R, lens = VIEWS[view]
    c = np.array(R) @ (np.array([x, y, 0.0]) - p)
    k = lens / 36 * 1920 / -c[2]
    return 960 + c[0] * k, 540 - c[1] * k, k


def floor_at(view, px, py):
    """The other way round: picture point on the floor -> metres."""
    p, R, lens = VIEWS[view]
    f = lens / 36 * 1920
    d_ = np.array(R).T @ np.array([(px - 960) / f, (540 - py) / f, -1.0])
    t = -p[2] / d_[2]
    return p[0] + d_[0] * t, p[1] + d_[1] * t


# (kind, floor x, floor y, size in metres per drawing unit, more). A toy has this one place in every picture.
TOYS = [
    ("car", .64, 1.44, .00222, {}),
    ("dino", -2.80, .14, .00215, {}),
    ("brick", -2.40, .15, .0024, dict(col="blue", n=3, m=2, turn=.35)),
    ("brick", -2.06, -.42, .0024, dict(col="yellow", n=2, m=2, turn=.7, high=.95)),
    ("brick", .74, .86, .0024, dict(col="red", n=2, m=2, turn=.5)),
    ("brick", -2.55, -.78, .0024, dict(col="green", n=4, m=2, turn=.28)),
    ("brick", -1.72, -.98, .0024, dict(col="red", n=2, m=2, turn=.8, high=1.05)),
    ("brick", .62, -.62, .0024, dict(col="blue", n=2, m=2, turn=.25)),
    ("brick", 1.10, -.30, .0024, dict(col="yellow", n=3, m=2, turn=.6)),
]


def toys(P, M, view, only=lambda x, y: True):
    for kind, x, y, unit, more in sorted((q for q in TOYS if only(q[1], q[2])), key=lambda q: -q[2]):        # far ones first
        px, py, k = on_floor(view, x, y)
        if py > 1120:
            continue                                                        # below the edge of this picture
        s = unit * k
        if kind == "brick":
            more = dict(more)
            brick(P, M, more.pop("col"), px, py, size=s, **more)
        else:
            draw, foot = (ride_on_car, (205, 246)) if kind == "car" else (dino, (116, 224))
            with P.move(foot, (px, py), scale=s):
                draw(P, M)


# ------------------------------------------------------------------ the blanket on his bed, wide view of the bedroom
LAP_ROOM = [(640, 690), (645, 640), (670, 598), (716, 574), (764, 578), (802, 592), (846, 572), (900, 558), (950, 562), (990, 572), (1040, 584), (1110, 595), (1200, 610), (1130, 700), (1060, 815), (1035, 812), (990, 803), (920, 790), (850, 774), (760, 750), (672, 726)]
LAP_ROOM_FOLDS = [([(818, 594), (838, 640), (834, 684)], 2.8), ([(900, 578), (924, 622), (926, 668)], 3.0), ([(706, 688), (738, 676), (774, 682)], 2.6), ([(880, 726), (918, 712), (950, 718)], 2.6),
                  ([(660, 636), (684, 610), (720, 600)], 3.0), ([(972, 590), (984, 632), (976, 668)], 2.6), ([(750, 738), (756, 712), (746, 690)], 2.6)]
FOOT_OF_BED = 1070


def bed_blanket(p):
    """The blanket slides along the bed to its foot: 0 in his lap, 1 pushed together. It keeps its width and hangs over the edge all the time.
    Only its length gets shorter, in folds. Returns outline and folds for acting.blanket()."""
    c = 1 - .45 * p

    def go(x, y):
        if x >= FOOT_OF_BED:
            return x, y
        near = min(1.0, max(0.0, (y - 600) / 130))             # the edge near to us runs downwards
        nx = FOOT_OF_BED - (FOOT_OF_BED - x) * c
        return nx, y + .23 * (nx - x) * near
    shape = []
    for i, q in enumerate(LAP_ROOM):
        x, y = go(*q)
        if 2 <= i <= 11:
            y += (560 + 9 * math.sin(i * 2.2) + (22 if i == 2 else 0) - y) * p - 20 * math.sin(math.pi * p) * max(0.0, 1 - abs(i - 4) / 4)
        elif i >= 15:
            y += 7 * p * math.sin(i * 2.6)                       # the hanging edge gets wavy
        shape.append((x, y))
    folds = [([go(*q) for q in f], w * (1 - p)) for f, w in LAP_ROOM_FOLDS]
    for x, top, low in ((716, 588, 716), (786, 584, 742), (856, 580, 752), (936, 580, 776), (1010, 590, 782)):
        folds.append(([go(x, top), go(x + 20, (top + low) / 2), go(x + 4, low)], 3.2 * p))
    return shape, [(f, w) for f, w in folds if w > .25]


def bed_pile(post=1008):
    """The blanket at the foot of the bed for pictures where he passes before the bed: there nothing hides its end, so it stops at the bedpost."""
    shape, folds = bed_blanket(1)
    cut = []
    for a, b in zip(shape, shape[1:] + shape[:1]):
        if a[0] <= post:
            cut.append(a)
        if (a[0] <= post) != (b[0] <= post):
            q = (post, a[1] + (b[1] - a[1]) * (post - a[0]) / (b[0] - a[0]))
            cut += [q, (post, q[1] + 12)] if a[0] <= post else [(post, q[1] - 12), q]          # a clear corner at the post
    return cut, [(f, w) for f, w in folds if max(x for x, _ in f) < post - 6]
