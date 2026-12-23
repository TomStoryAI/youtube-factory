"""Pysio sitting on the floor, and what he sees in his thoughts: juice, potty, bathroom. From the approved key pictures."""
import math

import numpy as np

import acting as ac
import inkdraw as d
import poses as ps
import props_playroom as pp
from inkdraw import ellipse, patch, smooth
from timing import mix

EVERY = (0, 1, 2, 3)
BUBBLE, TAIL = (1330, 336), (820, 430)          # middle of the big thought bubble, and where it comes from


def sole(P, M, x, y, rot):
    """Foot stretched out towards us."""
    P.rng.seed(f"sole{x}")
    c = [(x - 62, y + 34), (x - 70, y - 14), (x - 48, y - 66), (x, y - 86), (x + 48, y - 66), (x + 70, y - 14), (x + 62, y + 34), (x, y + 54)]
    with P.move((x, y), rot=rot):
        P.fill(smooth(c, True), M["limb"], (-.5, .85))
        P.stroke(c, 7.0, closed=True, **ps.SKIN)
        P.stroke([(x - 30, y + 22), (x, y + 30), (x + 30, y + 22)], 2.6, "#8FAECB", (.1, .1), rough=.2)


def seated(M, px, py, s, k, arms, head=.05, shift=(2, 0), face=None, chest=(0, 0), lean=0.0, sq=0.0, swing=0.0, z=1.2):
    """He sits on the floor at a picture point. k: 0 he still stands .. 1 he sits, both feet stretched towards us."""
    ac.ground(M, px, py + 6 * s * k, s * mix(1.0, 1.12, k))
    P = ac.page("sits", z, 59)
    with P.move(ac.BASE, (px, py - mix(18, 10, k) * s), lean, (s * (1 + .6 * sq), s * (1 - sq))):
        if k < .5:
            P.rng.seed("feet")
            ps.foot(P, M, ps.FOOT_R, (-6, 0), 0)
        with P.move((378, 988), scale=(mix(1.0, 1.10, k), mix(1.0, .80, k))):
            ps.lower(P, M)
        P.rng.seed("low buttons")
        with P.move((0, 0), (0, 74 * k)):
            ps.buttons(P, M, (2, 3))
        if k < .5:
            P.rng.seed("foot")
            ps.foot(P, M, ps.FOOT_L, (18, 0), 0)
        else:
            up = min(1.0, .55 + (k - .5) * .9)
            for x, y, r in ((180, 962, -.18), (582, 968, .20)):
                with P.move((x, y + 40), scale=up):
                    sole(P, M, x, y, r)
        with P.move((0, 0), (chest[0], 62 * k + chest[1])):
            ac._put(P, M, arms, "mid0")
            ps.chest(P, M)
            ps.buttons(P, M, (0, 1))
            ac._put(P, M, arms, "mid")
            ps.head(P, M, head - lean, shift, **(face or {}))
            with P.move(ps.NECK, (ps.NECK[0] + shift[0] * .4, ps.NECK[1] + shift[1] * .8), (head - lean) * .4):
                ac.dp.scarf(P, M, swing)
            ac._put(P, M, arms, "front")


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


def cloud(M, k, t, rx, ry, inside=None, at=BUBBLE, tail=TAIL):
    """Thought bubble that grows out of his head (k 0..1) and floats a little."""
    if k < .03:
        return
    P = ac.page("bubble", 3.8, 60)
    P.rng.seed("cloud")
    with P.move(tail, scale=k):
        with P.move(at, (at[0], at[1] + 3 * math.sin(t * 2.6)), .010 * math.sin(t * 2.1)):
            ps.bubble(P, M, *at, rx, ry, tail)
            if inside:
                inside(P, M, t)
                patch(P, *at, .91 * rx, .885 * ry, M["veil"])          # memories are a little paler


def juice(P, M, t):
    """Yesterday: a big cup of juice. He nods while he drinks."""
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
    n = .02 + .025 * math.sin(t * 5.2)
    small(P, M, (1318, 578), .49, [], dict(eyes="happy", brows="up", mouth=("talk", 13, 12)), ((18, 0, 0), (-6, 0, 0)), head=n,
          late=[cup, dict(s=ps.L, e=(146, 716), w=(300, 770), point=(.52, -.85), thumb=-1, size=.92), dict(s=ps.R, e=(692, 716), w=(572, 770), point=(-.50, -.87), thumb=1, size=.92)])


def potty(P, M, t):
    """And then the little potty: relieved and pleased, he giggles."""
    def pot(P, M):
        P.rng.seed("potty")
        pp.shape(P, M, [(128, 836), (140, 930), (172, 1010), (240, 1040), (378, 1048), (516, 1040), (584, 1010), (616, 930), (628, 836), (560, 868), (378, 884), (196, 868)], "potty", 8)
        P.stroke([(120, 832), (196, 868), (378, 886), (560, 868), (636, 832)], 26, d.INK, (.8, .8), rough=.04)
        P.stroke([(121, 831), (196, 866), (378, 884), (560, 866), (635, 831)], 16, "#FBE08C", (.8, .8), rough=.05)
    # its back rest first, then he sits in it
    with P.move(ac.BASE, (1322, 556), 0, .43):
        pp.shape(P, M, [(112, 860), (60, 740), (84, 626), (190, 560), (378, 540), (566, 560), (672, 626), (696, 740), (644, 860), (378, 880)], "potty", 8)
    small(P, M, (1322, 556), .43, [dict(s=ps.L, e=(120, 668), w=(228, 792), point=(.55, .84), thumb=-1, kind="rest"), dict(s=ps.R, e=(652, 664), w=(546, 792), point=(-.5, .87), thumb=1, kind="rest")],
          dict(eyes="happy", brows="up", mouth="laugh"), None, (0, 1, 2), head=-.05 + .03 * math.sin(t * 7), between=pot)
    P.rng.seed("feet2")
    with P.move(ac.BASE, (1322, 556), 0, .43):
        ps.foot(P, M, ps.FOOT_L, (6, 70), .1)
        ps.foot(P, M, ps.FOOT_R, (-40, 104), .28)
    # one tiny drop and two little giggle lines
    drop = [(1150, 452), (1140, 470), (1143, 484), (1151, 488), (1160, 483), (1162, 470)]
    pp.shape(P, M, drop, "potty", 4)
    for a, b in (((1428, 236), (1452, 222)), ((1436, 262), (1464, 258)), ((1132, 502), (1120, 512)), ((1168, 502), (1180, 511))):
        P.stroke([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 2), b], 5, ends=(.4, .2))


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


def bath(P, M, t):
    bathroom(P, M, (BUBBLE[0], BUBBLE[1] + 2), 1.36)
