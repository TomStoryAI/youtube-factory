"""Scene 02, the playroom (script beats 06 and 07): key pictures, one function per picture.

blender -b --factory-startup -P pictures.py -- OUTDIR [name,name,...]        (names as in PICTURES; "leer_VIEW" is the room with toys only)
Pysio is the approved drawing (tools/blender/poses.py); the room comes from set_playroom.py, the toys from props_playroom.py.
"""
import math
import os
import pathlib
import random
import sys

TOOLS = pathlib.Path(__file__).resolve().parents[4] / "tools/blender"
sys.path.insert(0, str(TOOLS))
import bpy
import numpy as np

import acting as ac
import inkdraw as d
import paintkit as pk
import poses as ps
import props_playroom as pp
from acting import Body
from inkdraw import ellipse, patch, smooth

SIZE = .00166                               # his size: units of the drawing per pixel-per-metre, as in the bedroom
ENGINE, UNIT = (.36, .12), .00252           # where the middle of the fire engine stands; metres per unit
EVERY = (0, 1, 2, 3)                        # four coal buttons

# elbow x y, wrist x y, direction of the mitten x y (units of the drawing, as in scene_drawn.py)
REST_L, REST_R = (132, 650, 170, 742, .55, .84), (640, 650, 610, 758, -.45, .89)
STAND_L, STAND_R = (120, 640, 60, 720, -.75, .66), (650, 610, 700, 690, .75, .66)
HANG_L, HANG_R = (118, 652, 92, 768, -.20, .98), (650, 646, 668, 764, .15, .99)
CLOSE_L, CLOSE_R = (126, 676, 134, 762, .10, .99), (644, 672, 636, 762, -.10, .99)          # close to the body (chosen by the user); where="mid0"
CHIN = (688, 662, 536, 520, -.84, -.54)


def L(a, where="mid", kind="rest", size=1.0, **more):
    return dict(side="L", a=a, where=where, kind=kind, size=size, **more)


def Ri(a, where="mid", kind="rest", size=1.0, **more):
    return dict(side="R", a=a, where=where, kind=kind, size=size, **more)


# ------------------------------------------------------------------ the stage
def room(M, view, engine=True, lift=0.0, front=lambda x, y: y < -.3):
    """Room with everything that has its fixed place. front: toys nearer to us than Pysio."""
    cx, cy, k = pp.place(view, 0, 3.97, 1.50)
    ac.WINDOW[view] = (cx, cy, .80 * k / 100 * 1.04, -4)
    ac.outside(M, view)
    ac.snowfall(M, view, 3.0)
    pp.shelf_toys(ac.page("shelf", -.98), M, view)
    pp.rug(ac.page("rug", -.99), M, view)
    pp.floor_toys(ac.page("toys", -.28), M, view, lambda x, y: not front(x, y))
    pp.floor_toys(ac.page("toysfront", 3.4), M, view, front)
    if engine:
        fire_engine(M, view, lift)


def fire_engine(M, view, lift=0.0, z=.10):
    x, y, k = pp.place(view, *ENGINE)
    P = ac.page("engine", z)
    with P.move((0, 0), (x, y), scale=UNIT * k):
        pp.fire_engine(P, M, lift)


def on_engine(view, at, lift=0.0):
    """Picture point of a spot on the engine (units of its drawing), raised with it."""
    c, s = math.cos(lift), math.sin(lift)
    u, v = at[0] - pp.FRONT_WHEEL[0], at[1] - pp.FRONT_WHEEL[1]
    x, y, k = pp.place(view, *ENGINE)
    return x + (pp.FRONT_WHEEL[0] + u * c - v * s) * UNIT * k, y + (pp.FRONT_WHEEL[1] + u * s + v * c) * UNIT * k


def stand(M, view, x, y, lean=0.0, sq=0.0, shadow=True):
    """He stands at a floor point in metres: his body, with his shadow."""
    px, py, k = pp.place(view, x, y)
    s = SIZE * k
    if shadow:
        ac.ground(M, px, py, s)
    return Body((px, py - 18 * s), s, lean, sq)


FEET = ((18, 0, 0), (-6, 0, 0))


# ------------------------------------------------------------------ beat 06
def arrives(M):
    """He comes through the stair door, stops and looks round with big eyes."""
    room(M, "wide")
    b = stand(M, "wide", 2.08, 2.42, .05)
    ac.front(M, b, [Ri((664, 606, 738, 660, .86, .50), "back", thumb=-1), L((104, 632, 30, 676, -.86, .50))], .04, (-4, 0),
             dict(eyes="open", gaze=(-9, 0), wide=1.08, brows="up", mouth="smile"), ((40, -2, .05), (34, -26, -.32)), EVERY, z=1.2, seed=51)


def spots(M):
    """Mitten at the chin: what is standing there on the rug?"""
    room(M, "medium")
    b = stand(M, "medium", -1.18, .30)
    ac.front(M, b, [L(HANG_L), Ri(CHIN, "front", "open", .88, thumb=-1)], .07, (4, 0),
             dict(eyes="open", gaze=(10, 6), wide=1.04, brows=("calm", "up", .7), mouth="hmm"), FEET, EVERY, z=1.2, seed=52)


def calls(M):
    """Both mittens round his mouth: Marchewko, gdzie jestes?"""
    room(M, "medium")
    b = stand(M, "medium", -1.18, .30, .10)
    ac.front(M, b, [L((84, 612, 236, 500, .62, -.78), "front", "open", .96), Ri((716, 606, 590, 484, -.52, -.85), "front", "open", .96)], .03, (16, 6),
             dict(eyes="open", gaze=(6, -6), wide=1.0, brows="up", mouth=("talk", 30, 34)), FEET, EVERY, z=1.2, seed=53)


def grips(M):
    """He stands beside the engine and takes the ladder with the mitten next to it."""
    room(M, "medium")
    b = stand(M, "medium", -.84, .10, .10, .03)
    k = b.s
    ladder = on_engine("medium", (-236, -258))
    right = b.held("R", (ladder[0] - 34 * k, ladder[1] - 40 * k), (.62, .78), -1, True)
    ac.front(M, b, [L(CLOSE_L, "mid0"), Ri(right, "mid0")], .20, (14, 6),
             dict(eyes="open", gaze=(10, 8), brows="calm", mouth="hmm"), FEET, EVERY, z=1.2, seed=54, scarf=.45)


LIFT = .40


def lifts(M, view, x, y, lift, gaze, lean=.20, head=.36):
    """He stands beside the engine and lifts it with the arm next to it; the other arm hangs at his side.

    The far arm never reaches across: it would vanish behind the scarf. The balls stay on top of each other, he only tips
    forward: a snowman does not stretch.
    """
    b = stand(M, view, x, y, lean, .06)
    k = b.s
    ladder = on_engine(view, (-236, -258), lift)
    right = b.held("R", (ladder[0] - 40 * k, ladder[1] - 26 * k), (.80, .60), -1, True)
    ac.front(M, b, [L(CLOSE_L, "mid0"), Ri(right, "mid0")], head, (24, 8),
             dict(eyes="open", gaze=gaze, wide=1.06, brows="up", mouth="oh"), ((26, 28, -lean), (0, -30, -lean)), EVERY, z=1.2, seed=55, swing=.14, scarf=.45, chest=(10, 5))


def peeks(M):
    """The engine is tilted up; he looks under it and somebody green sits there."""
    room(M, "low", lift=LIFT, front=lambda x, y: y < -.3)
    dino(M, "low", (.24, .06))
    lifts(M, "low", -.78, .10, LIFT, (10, 10))


def dino(M, view, at, blink=False, gaze=(0, 0), z=.55, unit=.00178):
    x, y, k = pp.place(view, *at)
    P = ac.page("dino", z)
    with P.move((116, 224), (x, y), scale=unit * k, flip=True):
        pp.dino(P, M, blink, gaze)


def hello(M):
    """Close: the dinosaur under the engine and Pysio look at each other."""
    room(M, "under", lift=.52, front=lambda x, y: y < -.3)
    dino(M, "under", (.22, .02), gaze=(2, -4))
    lifts(M, "under", -.78, .10, .52, (11, 10))


def nothing(M):
    """No carrot here: he shakes his head, the shoulders sink, the engine is back on its wheels."""
    room(M, "medium")
    b = stand(M, "medium", -1.18, .20, 0, .04)
    ac.front(M, b, [L((128, 684, 138, 782, .10, .99), "mid0"), Ri((642, 680, 632, 782, -.10, .99), "mid0")], -.10, (-8, 16),
             dict(eyes="shut", brows="worried", mouth="worried"), FEET, EVERY, z=1.2, seed=57, swing=.10)


def listens(M):
    """He looks up to us and listens."""
    room(M, "medium")
    b = stand(M, "medium", -1.18, .20)
    ac.front(M, b, [L(CLOSE_L, "mid0"), Ri(CLOSE_R, "mid0")], .09, (2, 0), dict(eyes="open", gaze=(1, -2), wide=1.04, brows=("calm", "up", .6), mouth="hmm"), FEET, EVERY, z=1.2, seed=58)


# ------------------------------------------------------------------ beat 07
SEAT = (-.98, .02)


def sole(P, M, x, y, rot):
    """Foot stretched out towards us."""
    P.rng.seed(f"sole{x}")
    c = [(x - 62, y + 34), (x - 70, y - 14), (x - 48, y - 66), (x, y - 86), (x + 48, y - 66), (x + 70, y - 14), (x + 62, y + 34), (x, y + 54)]
    with P.move((x, y), rot=rot):
        P.fill(smooth(c, True), M["limb"], (-.5, .85))
        P.stroke(c, 7.0, closed=True, **ps.SKIN)
        P.stroke([(x - 30, y + 22), (x, y + 30), (x + 30, y + 22)], 2.6, "#8FAECB", (.1, .1), rough=.2)


def sits(M, arms, head=.05, shift=(2, 0), **face):
    """New pose: he sits on the rug, the lower ball sinks in, both feet stretched towards us."""
    room(M, "think", front=lambda x, y: y < -.45)
    px, py, k = pp.place("think", *SEAT)
    s = SIZE * k
    ac.ground(M, px, py + 6 * s, s * 1.12)
    P = ac.page("sits", 1.2, 59)
    with P.move(ac.BASE, (px, py - 10 * s), scale=s):
        with P.move((378, 988), scale=(1.10, .80)):
            ps.lower(P, M)
        P.rng.seed("low buttons")
        with P.move((0, 0), (0, 74)):
            ps.buttons(P, M, (2, 3))
        sole(P, M, 180, 962, -.18)
        sole(P, M, 582, 968, .20)
        with P.move((0, 0), (0, 62)):
            ps.chest(P, M)
            ps.buttons(P, M, (0, 1))
            ac._put(P, M, arms, "mid")
            ps.head(P, M, head, shift, **face)
            with P.move(ps.NECK, rot=head * .4):
                ac.dp.scarf(P, M)
            ac._put(P, M, arms, "front")


TAP = Ri(CHIN, "front", "open", .88, thumb=-1)
KNEE_L = L((112, 660, 128, 778, .30, .95))
BUBBLE, TAIL = (1330, 336), (820, 430)


def cloud(M, rx, ry, tail, at=BUBBLE):
    P = ac.page("bubble", 3.8, 60)
    P.rng.seed("cloud")
    ps.bubble(P, M, *at, rx, ry, tail)
    return P


def thinks(M):
    sits(M, [KNEE_L, TAP], eyes="open", gaze=(9, -13), brows=("calm", "up", .7), mouth="hmm")
    cloud(M, 132, 96, (905, 372), (1100, 236))


def small(P, M, at, s, arms, face, feet=None, buttons=EVERY, head=0.0, shift=(0, 0), late=(), between=None):
    """Pysio inside a thought bubble: the same drawing, small. between: drawn over his body, under his arms."""
    with P.move(ac.BASE, at, 0, s):
        P.rng.seed("small")
        if feet:
            ps.foot(P, M, ps.FOOT_R, feet[1][:2], feet[1][2])
        ps.lower(P, M)
        if feet:
            ps.foot(P, M, ps.FOOT_L, feet[0][:2], feet[0][2])
        ps.chest(P, M)
        ps.buttons(P, M, buttons)
        if between:
            between(P, M)
        for a in arms:
            ps.arm(P, M, **a)
        ps.head(P, M, head, shift, **face)
        ac.dp.scarf(P, M)
        for a in late:
            a() if callable(a) else ps.arm(P, M, **a)


def juice(M):
    """Yesterday: a big cup of juice."""
    sits(M, [KNEE_L, TAP], eyes="open", gaze=(9, -13), brows=("calm", "up", .7), mouth="smile")
    P = cloud(M, 330, 262, TAIL)

    def cup():
        P.rng.seed("cup")
        P.stroke([(430, 545), (420, 496), (413, 444)], 17, d.INK, (.9, .9), rough=.05)
        P.stroke([(430, 545), (420, 496), (413, 444)], 10, "#E8604A", (.9, .9), rough=.05)
        pp.shape(P, M, [(338, 540), (356, 748), (376, 772), (436, 780), (496, 772), (516, 748), (534, 540), (436, 530)], "cup", 6.5)
        P.fill(ellipse(436, 542, 94, 19), M["juice"], grid=6)
        P.stroke(ellipse(436, 542, 97, 21, 0, 22), 6, closed=True)
        for x, y, r in ((392, 620, 15), (438, 650, 15), (484, 620, 15), (438, 594, 10), (414, 700, 12), (464, 700, 12)):
            P.fill(ellipse(x, y, r, r), M["creamt"], grid=4)
        P.stroke([(430, 545), (420, 496), (413, 444)], 10, "#E8604A", (.9, .9), rough=.05)
    small(P, M, (1318, 578), .49, [], dict(eyes="happy", brows="up", mouth=("talk", 13, 12)), ((18, 0, 0), (-6, 0, 0)), head=.02,
          late=[cup, dict(s=ps.L, e=(146, 716), w=(300, 770), point=(.52, -.85), thumb=-1, size=.92), dict(s=ps.R, e=(692, 716), w=(572, 770), point=(-.50, -.87), thumb=1, size=.92)])
    veil(P, M)


def veil(P, M):
    """Memories are a little paler."""
    patch(P, *BUBBLE, 300, 232, M["veil"])


def potty(M):
    """And then the little potty: relieved and pleased."""
    sits(M, [KNEE_L, TAP], eyes="open", gaze=(9, -13), brows=("calm", "up", .5), mouth="smile")
    P = cloud(M, 330, 262, TAIL)

    def pot(P, M):
        P.rng.seed("potty")
        pp.shape(P, M, [(128, 836), (140, 930), (172, 1010), (240, 1040), (378, 1048), (516, 1040), (584, 1010), (616, 930), (628, 836), (560, 868), (378, 884), (196, 868)], "potty", 8)
        P.stroke([(120, 832), (196, 868), (378, 886), (560, 868), (636, 832)], 26, d.INK, (.8, .8), rough=.04)
        P.stroke([(121, 831), (196, 866), (378, 884), (560, 866), (635, 831)], 16, "#FBE08C", (.8, .8), rough=.05)
    # its back rest first, then he sits in it
    with P.move(ac.BASE, (1322, 556), 0, .43):
        pp.shape(P, M, [(112, 860), (60, 740), (84, 626), (190, 560), (378, 540), (566, 560), (672, 626), (696, 740), (644, 860), (378, 880)], "potty", 8)
    small(P, M, (1322, 556), .43, [dict(s=ps.L, e=(120, 668), w=(228, 792), point=(.55, .84), thumb=-1, kind="rest"), dict(s=ps.R, e=(652, 664), w=(546, 792), point=(-.5, .87), thumb=1, kind="rest")],
          dict(eyes="happy", brows="up", mouth="laugh"), None, (0, 1, 2), head=-.05, between=pot)
    P.rng.seed("feet2")
    with P.move(ac.BASE, (1322, 556), 0, .43):
        ps.foot(P, M, ps.FOOT_L, (6, 70), .1)
        ps.foot(P, M, ps.FOOT_R, (-40, 104), .28)
    # one tiny drop and two little giggle lines
    drop = [(1150, 452), (1140, 470), (1143, 484), (1151, 488), (1160, 483), (1162, 470)]
    pp.shape(P, M, drop, "potty", 4)
    for a, b in (((1428, 236), (1452, 222)), ((1436, 262), (1464, 258)), ((1132, 502), (1120, 512)), ((1168, 502), (1180, 511))):
        P.stroke([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 2), b], 5, ends=(.4, .2))
    veil(P, M)


def bathroom(P, M, at, k):
    """What he thinks of: the bathroom. Blue tiles, tub on feet, round mirror, striped mat."""
    P.rng.seed("bath")
    with P.move((0, 0), at, scale=k):
        r = ellipse(0, 4, 176, 112, 0, 64)
        P.fill(r, M["wall"], (-.3, .95), 8)
        tiles = np.array([q for q in r if -22 < q[1] < 46])
        lft, rgt = sorted([q for q in tiles if q[0] < 0], key=lambda q: q[1]), sorted([q for q in tiles if q[0] > 0], key=lambda q: -q[1])
        P.fill(np.vstack([[(-168, -24)], lft, [(-162, 48)], [(162, 48)], rgt, [(168, -24)]]), M["tile"], (0, 1), 9)
        P.stroke([(-169, -24), (0, -25), (169, -24)], 3.4, ends=(.6, .6))
        for y in (0, 24):
            P.stroke([(-170, y), (0, y + .5), (170, y)], 1.8, "#7FAEC0", (.6, .6), rough=.2)
        for x in range(-150, 160, 27):
            P.stroke([(x, -22), (x + .5, 12), (x, 46)], 1.8, "#7FAEC0", (.6, .6), rough=.2)
        low = np.array([q for q in r if q[1] > 46])
        P.fill(np.vstack([[(-162, 47)], low[np.argsort(low[:, 0])], [(162, 47)]]), M["floor"], (0, 1), 8)
        P.stroke([(-161, 47), (0, 46), (161, 47)], 3.6, ends=(.5, .5))
        P.fill(ellipse(-88, -60, 26, 27), M["t_blue_top"], grid=5)                       # window
        P.stroke(ellipse(-88, -60, 26, 27, 0, 20), 8, "#8C5A30", closed=True)
        P.stroke([(-88, -85), (-88, -35)], 4, "#8C5A30", (.9, .9))
        P.stroke([(-112, -60), (-64, -60)], 4, "#8C5A30", (.9, .9))
        P.fill(ellipse(92, -52, 25, 30), M["pane"], grid=5)                              # mirror over the basin
        P.stroke(ellipse(92, -52, 25, 30, 0, 20), 6.5, "#8C5A30", closed=True)
        P.stroke([(82, -46), (94, -66)], 4, "#FFFFFF", (.2, .2))
        P.stroke([(92, 18), (92, 50)], 11, d.INK, (.9, .9), rough=.05)
        P.stroke([(92, 18), (92, 48)], 6, "#FBF7EA", (.9, .9), rough=.05)
        pp.shape(P, M, [(58, 2), (62, 16), (76, 25), (108, 25), (122, 16), (126, 2), (92, -2)], "tub", 4.4, grid=5)
        for x in (-104, -14):                                                            # tub
            P.stroke([(x, 56), (x - 3, 72)], 9, "#C08A2E", (.9, .7), rough=.05)
        pp.shape(P, M, [(-130, 12), (-124, 40), (-104, 60), (-60, 64), (-16, 60), (6, 40), (14, 10), (-58, 18)], "tub", 5)
        P.fill(ellipse(-58, 11, 76, 10), M["pane"], grid=5)
        P.stroke(ellipse(-58, 11, 77, 11, 0, 26), 9, d.INK, closed=True, rough=.05)
        P.stroke(ellipse(-58, 11, 77, 11, 0, 26), 5, "#FFFDF4", closed=True, rough=.05)
        P.stroke([(-128, 8), (-134, -8), (-124, -14), (-114, -8)], 6, "#C08A2E", (.8, .8), rough=.06)
        for i, c in enumerate(("t_red", "t_yellow", "t_blue", "t_red", "t_yellow")):     # striped mat
            x = 28 + i * 19
            pp.plate(P, M, [(x, 74), (x + 19, 73), (x + 17, 92), (x - 3, 93)], c, 2.6, 2, grid=5)
        P.stroke(r, 5.0, closed=True, heavy=.2)


def aha(M):
    """Aha! The bathroom! Mitten at the forehead, eyes wide."""
    sits(M, [L((96, 640, 52, 540, -.45, -.89), "mid", "open", .92), Ri((716, 446, 652, 268, -.93, -.37), "front", "open", .92, thumb=-1)], eyes="open", gaze=(4, -6), wide=1.16, brows="up", mouth=("talk", 27, 27), head=-.04, shift=(2, -10))
    P = cloud(M, 330, 262, TAIL)
    bathroom(P, M, (BUBBLE[0], BUBBLE[1] + 2), 1.36)


PICTURES = {"01_kommt_an": ("wide", arrives), "02_entdeckt": ("medium", spots), "03_ruft": ("medium", calls), "04_greift": ("medium", grips), "05_schaut_drunter": ("low", peeks),
            "06_dino": ("under", hello), "07_nicht_da": ("medium", nothing), "08_hoert_zu": ("medium", listens), "09_denkt_nach": ("think", thinks), "10_saft": ("think", juice),
            "11_toepfchen": ("think", potty), "12_aha_bad": ("think", aha)}


# ------------------------------------------------------------------ rendering
def alpha(path, invert=False, px=3):
    """Raw mask -> see-through map, grown by a few pixels so that the ink line stays with its thing."""
    im = ps.load(str(path))
    w, h = im.size
    a = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(a)
    a = a.reshape(h, w, 4)[..., 0]
    a = ((a < .5) if invert else (a > .5)).astype(np.float32)
    for _ in range(px):
        q = np.pad(a, 1, mode="edge")
        a = np.maximum.reduce([a, q[:-2, 1:-1], q[2:, 1:-1], q[1:-1, :-2], q[1:-1, 2:]])
    return pk.np_image("map", np.stack([a, a, a, a * 0 + 1], -1)[::-1])


def main():
    a = sys.argv[sys.argv.index("--") + 1:]
    out = os.path.abspath(a[0])
    os.makedirs(out, exist_ok=True)
    for n in a[1].split(",") if len(a) > 1 else list(PICTURES):
        view, draw = PICTURES[n] if n in PICTURES else (n[5:], None)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        random.seed(3)
        sc = bpy.context.scene
        M = pp.mats(ac.outside_mats(ps.mats()))
        ps.picture_plane("room", ps.load(str(pp.SET / f"{view}.png")), -1, alpha(pp.SET / f"{view}_window.png", True))
        draw(M) if draw else room(M, view)
        rim, rim_a = ps.page_frame()
        ps.picture_plane("rim", rim, 6, rim_a)
        ps.camera(sc)
        sc.render.filepath = os.path.join(out, n + ".png")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()
