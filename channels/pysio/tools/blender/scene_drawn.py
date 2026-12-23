"""The bedroom scene (script beats 02 to 05) as drawn animation, 24 drawings per second.

blender -b --factory-startup -P scene_drawn.py -- PLATEDIR OUTDIR part n,n,n | first-last
Every part is one view of the room and one function draw(t, M); times inside a part start at 0.
"""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np

import acting as ac
import glide
import paintkit as pk
import poses as ps
import props
from acting import Body
from glide import Line, Point
from timing import ease, mix, tr

RATE = 24


def breath(t, every=2.6):
    return math.sin(t * 2 * math.pi / every)


def shut(t, times, long=.10):
    return any(b <= t < b + long for b in times)


# ================================================================== bed view: asleep, getting up, stretching
# outline of the blanket asleep and in his lap: same number of points, so one turns into the other
FOOT_SIDE = ps.FOOT_END + [(1050, 1020), (950, 985)]
SLEEP_TOP = [(672, 806), (700, 742), (752, 716), (806, 700), (846, 660), (880, 606), (930, 578), (1000, 584), (1080, 628), (1170, 668), (1262, 700)] + FOOT_SIDE + [(860, 950), (770, 925), (706, 880)]
LAP_TOP = [(676, 800), (680, 742), (716, 700), (776, 676), (836, 690), (884, 712), (940, 684), (1010, 664), (1086, 678), (1180, 692), (1262, 706)] + FOOT_SIDE + [(860, 944), (780, 912), (712, 868)]
SLEEP_FOLDS = [([(960, 640), (1000, 700), (1006, 770)], 3.4), ([(1070, 672), (1096, 730), (1090, 790)], 3.2), ([(850, 830), (900, 806), (960, 810)], 3.0), ([(1000, 880), (1050, 860), (1100, 868)], 2.8),
               ([(790, 860), (800, 900), (790, 925)], 2.8), ([(1180, 720), (1196, 770), (1188, 820)], 2.8), ([(940, 900), (946, 940), (934, 968)], 2.8)]
LAP_FOLDS = [([(906, 716), (930, 770), (925, 830)], 3.0), ([(1010, 700), (1040, 752), (1042, 812)], 3.2), ([(760, 850), (800, 836), (846, 842)], 2.8), ([(980, 900), (1030, 884), (1070, 890)], 2.8),
             ([(700, 772), (730, 742), (776, 730)], 3.4), ([(1130, 730), (1140, 780), (1128, 824)], 2.8), ([(812, 926), (820, 890), (806, 862)], 3.0)]
LAP_LAST = ([(884, 714), (880, 760), (850, 806)], 3.6)
SLEEP_HEM = [(664, 796), (690, 738), (744, 706), (800, 690), (836, 652), (870, 600), (900, 592), (916, 616), (884, 676), (842, 730), (786, 756), (738, 772), (708, 816), (690, 836), (668, 828)]
LAP_HEM = [(674, 804), (680, 742), (716, 700), (776, 676), (830, 688), (868, 706), (884, 714), (872, 724), (828, 704), (778, 694), (728, 716), (698, 752), (690, 800), (688, 822), (678, 822)]

SEAT, LYING = (881.9, 772.4), (1082.0, 734.0)
W = 8.0                                     # he sleeps until here
WAKE_LEN = W + 7.0
RISE = [(W + 1.55, 0.0), (W + 1.80, -.035), (W + 3.05, 1.03), (W + 3.40, 1.0)]
YAWN = (W + 4.15, W + 5.60)
STRETCH = [(0, 0.0), (W + 3.75, 0.0), (W + 4.10, 1.0, "in"), (W + 4.60, 2.0, "out"), (W + 5.55, 2.0), (W + 5.95, 1.0, "in"), (W + 6.35, 0.0, "out")]

# elbow x y, wrist x y, direction of the mitten x y
REST_L, REST_R = (132, 650, 170, 742, .55, .84), (640, 650, 610, 758, -.45, .89)
UP_L, UP_R = (98, 470, 66, 330, -.25, -.97), (660, 440, 700, 300, .30, -.95)
OUT_L, OUT_R = (92, 640, 8, 560, -.86, -.50), (690, 636, 776, 548, .88, -.46)


def three(a, b, c, k):
    return mix(a, b, k) if k <= 1 else mix(b, c, k - 1)


def wake(t, M):
    u = tr(t, RISE)
    br = breath(t) * (1 if t < W + 1.6 else .6)
    k = min(1.0, max(0.0, u))
    st = tr(t, STRETCH)
    # blanket: breathes with him, then slides from his chest because he sits up
    top = [mix(a, b, k) for a, b in zip(SLEEP_TOP, LAP_TOP)]
    bulge = {4: 1.6, 5: 3.2, 6: 4.4, 7: 4.0, 8: 2.4}
    top = [(x, y - bulge.get(i, 0) * br * (1 - .8 * k)) for i, (x, y) in enumerate(top)]
    hem = [mix(a, b, k) for a, b in zip(SLEEP_HEM, LAP_HEM)]
    hem = [(x, y - (2.6 * br * (1 - k) if 3 <= i <= 9 else 0)) for i, (x, y) in enumerate(hem)]
    folds = [([(x, y - 1.6 * br * (1 - k)) for x, y in mix(a[0], b[0], k)], mix(a[1], b[1], k)) for a, b in zip(SLEEP_FOLDS, LAP_FOLDS)]
    if k > .6:
        folds.append((LAP_LAST[0], LAP_LAST[1] * (k - .6) / .4))
    ac.blanket(M, top, folds, hem if k < .97 else None)
    # face
    asleep = t < W + .55
    closed = asleep or shut(t, (W + .85, W + 1.25, W + 2.9, W + 6.55), .16) or YAWN[0] - .1 < t < YAWN[1] + .15
    wide = tr(t, [(W + .5, .80), (W + 1.5, .90), (W + 3.2, 1.0)])
    gaze = tr(t, [(0, (0, 5)), (W + 1.0, (0, 5)), (W + 1.4, (5, 1)), (W + 3.2, (6, 0)), (W + 3.5, (-5, 2)), (W + 6.2, (0, -2)), (W + 6.7, (3, -3))])
    brows = "sleep" if asleep else ("sleep", "calm", tr(t, [(W + .5, 0.0), (W + 1.6, 1.0)]))
    if t > YAWN[0] - .1:
        brows = ("calm", "up", tr(t, [(YAWN[0] - .1, 0.0), (YAWN[0] + .2, 1.0), (YAWN[1], 1.0), (YAWN[1] + .3, 0.0)]))
    face = dict(eyes="shut" if closed else "open", wide=wide, gaze=gaze, brows=brows, mouth="yawn" if YAWN[0] <= t < YAWN[1] else "sleep" if k < .5 else "smile")
    head = tr(t, [(0, -.30), (W + 1.55, -.30), (W + 1.80, -.33), (W + 2.7, .05), (W + 3.3, .03), (W + 3.8, .05), (W + 4.6, -.10), (W + 5.5, -.10), (W + 6.2, .02)]) + .008 * br
    shift = tr(t, [(0, (0, 10)), (W + 1.8, (0, 10)), (W + 3.0, (0, 0)), (W + 3.8, (0, 4)), (W + 4.6, (-4, 4)), (W + 5.5, (-4, 4)), (W + 6.2, (0, 0))])
    if t < W + 1.8:
        ac.sleeper(M, head, -2.2 * br, face)          # the approved sleeping picture
        return
    # the way up is a bow, not a straight line: hips slide back first, then the back straightens
    base = mix(LYING, SEAT, ease(k * 1.15))
    lean = mix(-1.12, 0.0, u) + tr(t, [(W + 3.75, 0.0), (W + 4.1, .03), (W + 4.6, -.02), (W + 5.5, -.02), (W + 6.2, 0.0)])
    sq = tr(t, [(W + 3.7, 0.0), (W + 4.1, .035), (W + 4.55, -.035, "out"), (W + 5.5, -.03), (W + 5.95, .02), (W + 6.3, 0.0)]) - .004 * br * k
    body = Body(base, .64, lean, sq)
    where = "mid"
    if t < W + 3.4:
        # he pushes himself up with both hands on the mattress
        a = min(1.0, max(0.0, (u - .10) / .3))
        g = ease((u - .62) / .38)
        l = mix(body.held("L", mix((760, 720), (692, 684), a), (-.20, .98), 1), REST_L, g)
        r = mix(body.held("R", mix((980, 700), (1012, 678), a), (.30, .95), -1), REST_R, g)
    elif st <= .5:
        l, r = mix(REST_L, OUT_L, st), mix(REST_R, OUT_R, st)
    else:
        sh = .012 * math.sin(t * 40) if st > 1.98 else 0           # the stretch trembles a little
        l, r = three(REST_L, OUT_L, UP_L, st), three(REST_R, OUT_R, UP_R, st)
        l, r = (*l[:4], l[4] + sh, l[5]), (*r[:4], r[4] - sh, r[5])
        where = "back"
    kind = "rest" if st <= .5 else "open"
    size = 1.0
    ac.front(M, body, [dict(side="L", a=l, where=where, kind=kind, size=size), dict(side="R", a=r, where=where, kind=kind, size=size)], head, shift, face,
             thin=ease(k * 1.7), scarf=mix(1.0, .3, k), seed=4)


# ================================================================== bed view: cheeks, empty nose spot, the question, the idea
# one timeline for three parts; it starts where he has just stretched
OFF_LC, CHEEK_L = (80, 648, 142, 508, .30, -.95), (92, 640, 170, 484, .45, -.89)
OFF_RC, CHEEK_R = (712, 628, 628, 488, -.22, -.97), (700, 620, 596, 462, -.38, -.92)
NEAR_N, NOSE = (712, 616, 592, 462, -.80, -.60), (700, 610, 556, 446, -.86, -.50)
SIDE_L, SIDE_R = (92, 664, 56, 640, -.30, -.95), (700, 664, 726, 640, .30, -.95)            # on the way up and down
OPEN_L, OPEN_R = (104, 694, 236, 652, .62, -.78), (676, 690, 540, 640, -.62, -.78)          # empty mittens in front of him
SHRUG_L, SHRUG_R = (92, 640, 48, 520, -.45, -.89), (680, 640, 724, 520, .48, -.88)
BEG_L, BEG_R = (100, 664, 10, 590, -.72, -.70), (690, 664, 770, 588, .74, -.68)             # asking us: arms wide
CHIN, POINT_UP = (688, 662, 536, 520, -.84, -.54), (668, 470, 676, 332, .10, -1)
S_SHOCK, S_IDEA = 8.75, 28.75
SIT_LEN = 35.0


def pats(times, there, away, d=.13, hold=.16):
    """Keys for patting: quick there, short rest, softer back."""
    out_ = []
    for t0 in times:
        out_ += [(t0 - d, away), (t0, there), (t0 + hold, there), (t0 + hold + d + .05, away)]
    return out_


ARM_L = [(0, REST_L), (.45, REST_L), (.70, SIDE_L, "in"), (.95, OFF_LC, "out")] + pats([1.15, 1.75], CHEEK_L, OFF_LC) \
    + [(2.60, OFF_LC), (2.75, CHEEK_L), (3.10, CHEEK_L), (3.30, OFF_LC), (3.60, SIDE_L, "in"), (3.95, REST_L, "out"), (8.75, REST_L), (9.00, (128, 662, 160, 752, .55, .84)), (9.13, SIDE_L, "in"), (9.32, SHRUG_L, "out"), (13.0, SHRUG_L), (13.3, (84, 640, 30, 508, -.50, -.86)), (14.9, SHRUG_L), (16.85, SHRUG_L), (17.2, SIDE_L, "in"), (17.6, REST_L, "out"), (18.5, REST_L), (18.75, SIDE_L, "in"), (19.1, BEG_L, "out"), (23.6, BEG_L),
       (24.1, SIDE_L, "in"), (24.6, REST_L, "out")]
ARM_R = [(0, REST_R), (1.10, REST_R), (1.30, SIDE_R, "in"), (1.50, OFF_RC, "out")] + pats([2.10], CHEEK_R, OFF_RC) + [(2.60, OFF_RC), (2.75, CHEEK_R), (3.15, CHEEK_R), (3.60, NEAR_N)] + pats([3.85], NOSE, NEAR_N, hold=.45) + pats([4.85], NOSE, NEAR_N, hold=.40) \
    + pats([6.10, 6.58, 7.06], NOSE, NEAR_N, .15, .11) + [(7.40, NEAR_N), (7.80, OPEN_R), (8.72, OPEN_R), (9.00, (676, 698, 546, 652, -.62, -.78)), (9.25, SHRUG_R, "pop"), (13.0, SHRUG_R), (13.3, (690, 640, 742, 508, .52, -.86)), (14.9, SHRUG_R), (16.85, SHRUG_R), (17.2, SIDE_R, "in"), (17.6, REST_R, "out"), (18.5, REST_R), (18.75, SIDE_R, "in"), (19.1, BEG_R, "out"), (23.6, BEG_R),
       (24.1, SIDE_R, "in"), (24.6, REST_R, "out"), (28.9, REST_R), (29.15, SIDE_R, "in"), (29.45, CHIN, "out"), (32.95, CHIN), (33.15, (690, 640, 640, 560, -.10, -.99), "in"), (33.45, POINT_UP, "pop"), (36, POINT_UP)]
S_HEAD = [(0, .02), (1.0, .02), (1.15, .055), (1.5, .03), (2.1, -.02), (2.6, .02), (3.6, .02), (3.85, .06), (4.6, .05), (4.85, .07), (5.6, .06), (5.8, .10), (6.1, .05), (7.1, .06), (7.6, .10), (8.6, .10), (8.75, .10), (9.0, .11), (9.22, -.05, "pop"), (9.9, -.05),
          (10.1, -.10), (10.5, -.10), (10.75, .06), (11.2, .06), (11.5, -.02), (12.8, .05), (13.9, -.05), (15.0, .02), (16.9, .02), (17.6, .08), (18.3, .08), (18.6, .05), (19.1, -.07), (20.4, -.08), (21.4, .08), (22.6, .06), (23.8, -.02), (24.8, .05), (28.7, .03), (29.3, .05), (30.4, .06), (31.6, .02), (32.9, .07), (33.45, -.12, "pop"), (36, -.12)]
S_SHIFT = [(0, (0, 0)), (7.1, (0, 0)), (7.6, (0, 10)), (8.6, (0, 10)), (8.72, (0, 8)), (9.0, (0, 20)), (9.2, (0, -20), "out"), (9.45, (0, -11)), (15.5, (0, -10)), (16.8, (0, -10)), (17.6, (0, 11)), (18.3, (0, 11)), (18.6, (0, 6)), (19.1, (0, 4)), (23.6, (0, 4)), (24.6, (0, 0)), (25.6, (0, 0)), (25.85, (0, 9)), (26.15, (0, 0)), (26.4, (0, 7)), (26.7, (0, 0)),
           (29.4, (2, 0)), (32.95, (2, 0)), (33.15, (2, 8)), (33.4, (6, -10), "out"), (33.7, (6, -4)), (36, (6, -4))]
S_SQ = [(0, 0.0), (8.70, 0.0), (9.0, .055), (9.17, -.05, "out"), (9.4, .012), (9.6, 0.0), (16.8, 0.0), (17.0, -.015), (17.7, .03), (18.3, .03), (18.6, .035), (19.1, 0.0), (32.9, 0.0), (33.15, .04), (33.38, -.035, "out"), (33.6, .01), (33.8, 0.0)]
S_LEAN = [(0, 0.0), (9.9, 0.0), (18.5, 0.0), (19.1, .02), (20.4, -.035), (21.4, .035), (22.8, .02), (23.8, 0.0), (36, 0.0)]
S_NEAR = [(0, 0.0), (18.4, 0.0), (18.65, -.12), (19.25, 1.0), (23.5, 1.0), (24.4, 0.0), (36, 0.0)]          # he leans right up to us
S_GAZE = [(0, (3, -3)), (.9, (3, -3)), (1.1, (-7, 4)), (1.55, (-7, 4)), (2.0, (9, 4)), (2.4, (9, 4)), (2.7, (0, -2)), (3.5, (0, -2)), (3.8, (7, 6)), (4.6, (7, 6)), (4.8, (5, 8)), (5.5, (5, 8)), (5.7, (-8, 0)), (6.0, (-8, 0)), (6.12, (9, 0)), (6.5, (9, 0)), (6.62, (3, 6)), (7.3, (3, 6)),
          (7.7, (7, 11)), (8.7, (7, 11)), (9.0, (2, 7)), (9.2, (2, -4)), (9.9, (2, -4)), (10.05, (-10, -1)), (10.5, (-10, -1)), (10.7, (11, -1)), (11.2, (11, -1)), (11.4, (8, -6)), (12.3, (8, -6)), (12.5, (1, -2)), (15.0, (1, -2)), (15.3, (8, -6)), (16.9, (8, -6)),
          (17.5, (2, 11)), (18.2, (2, 11)), (18.45, (0, -1)), (24.2, (0, -1)), (26.9, (0, -1)), (27.1, (-7, 0)), (27.8, (-7, 0)), (28.7, (4, -6)), (29.3, (9, -13)), (30.9, (9, -13)), (31.1, (0, -2)), (31.8, (0, -2)), (32.0, (9, -12)), (33.0, (9, -12)), (33.5, (6, -14)), (34.3, (6, -14)), (34.5, (1, -3)), (36, (1, -3))]
S_WIDE = [(0, 1.0), (5.6, 1.0), (5.8, 1.05), (7.2, 1.0), (9.0, .96), (9.2, 1.20, "out"), (9.6, 1.14), (15.4, 1.12), (16.5, 1.04), (18.6, 1.04), (19.1, 1.10), (23.6, 1.08), (24.4, 1.0), (33.1, 1.0), (33.4, 1.06), (36, 1.03)]
S_BLINK = (.30, 1.62, 2.52, 5.05, 7.25, 8.05, 8.92, 10.58, 12.42, 14.95, 17.1, 18.6, 21.0, 23.7, 25.2, 26.95, 28.3, 30.95, 31.9, 33.08, 34.42)
# voice as planned in script.md (Polish): syllables with opening 0..1 and width; to be moved once the real voice exists
TALK = [(11.30, 11.62, "m"),                                                                                                                         # Hm?
        (12.40, 12.68, "e"), (12.70, 12.95, "e"), (12.98, 13.25, "o"), (13.27, 13.50, "a"), (13.54, 13.86, "a"), (13.90, 14.18, "e"), (14.20, 14.62, "a"),    # Gdzie jest moja marchewka
        (19.50, 19.74, "i"), (19.78, 20.02, "i"), (20.08, 20.30, "i"), (20.32, 20.54, "e"), (20.56, 20.78, "i"), (20.80, 21.02, "e"), (21.04, 21.26, "i"), (21.32, 21.54, "o"), (21.56, 21.78, "e"),
        (21.84, 22.10, "a"), (22.12, 22.34, "e"), (22.36, 22.80, "o"),                                                                                # Czy wy widzieliscie moja marchewke
        (30.00, 30.50, "m"), (30.72, 30.92, "o"), (30.94, 31.14, "e"), (31.18, 31.36, "e"), (31.38, 31.56, "a"), (31.58, 31.86, "u"),                    # Hmm... moze jest na gorze?
        (32.02, 32.18, "o"), (32.20, 32.36, "i"), (32.38, 32.56, "o"), (32.58, 32.78, "u"), (32.80, 33.02, "a")]                                             # W moim pokoju zabaw!
VOWEL = {"a": (24, 25), "e": (26, 17), "i": (27, 11), "o": (17, 21), "u": (12, 14)}


def mouth_at(t, still):
    for a, b, v in TALK:
        if a <= t < b:
            if v == "m":
                return "hmm"
            k = .55 + .45 * math.sin(math.pi * (t - a + .02) / (b - a + .04))
            return ("talk", VOWEL[v][0] * (.8 + .2 * k), VOWEL[v][1] * k)
    for (_, a, v), (b, _, _) in zip(TALK, TALK[1:]):           # between two syllables the lips stay half open: no flutter
        if a <= t < b and b - a < .12 and v != "m":
            return ("talk", VOWEL[v][0] * .92, VOWEL[v][1] * .58)
    return still


def sit(t, M):
    """He sits in bed; t runs through the three parts nase, frage, idee."""
    br = breath(t + WAKE_LEN) * .6
    near = tr(t, S_NEAR)
    body = Body((SEAT[0] + 6 * near, SEAT[1] + 26 * near), .64 * (1 + .20 * near), tr(t, S_LEAN), tr(t, S_SQ) - .004 * br)
    ac.blanket(M, LAP_TOP, LAP_FOLDS + [LAP_LAST])
    # face
    worry = tr(t, [(0, 0.0), (3.7, 0.0), (4.3, .75), (5.6, 1.0)])
    if t < 9.1:
        brows, still = ("calm", "worried", worry), ("smile", "worried", worry)
    elif t < 12.3:
        brows, still = "up", "oh"
    elif t < 18.4:
        brows, still = ("up", "worried", tr(t, [(12.3, 0.0), (12.8, .85)])), "worried"
    elif t < 24.0:
        brows, still = ("worried", "up", tr(t, [(18.4, 0.0), (19.2, .55)])), "worried"
    elif t < 33.0:
        k = tr(t, [(24.0, .55), (25.6, .25), (28.7, .25), (29.4, 1.0)])
        brows, still = ("worried", "up", k) if t < 25.6 else ("calm", "up", tr(t, [(25.6, .2), (28.7, .2), (29.4, .7)])), "hmm"
        if t < 25.6:
            still = "worried"
    else:
        brows, still = "up", "laugh"
    closed = shut(t, S_BLINK, .15)
    face = dict(eyes="shut" if closed else "open", gaze=tr(t, S_GAZE), wide=tr(t, S_WIDE), brows=brows, mouth=mouth_at(t, still))
    # arms: hands at the face lie over the scarf, spread arms come from behind the head
    left = dict(side="L", a=tr(t, ARM_L), where="mid", kind="rest", size=1.0)
    right = dict(side="R", a=tr(t, ARM_R), where="mid", kind="rest", size=1.0)
    up = .70 <= t < 17.2 or 18.75 <= t < 24.1
    if up and not 3.60 <= t < 9.10:
        left.update(kind="open", size=.92, where="front" if t < 9.05 else "mid")
    if up and t >= 1.30:
        right.update(kind="open", size=.92, where="front" if t < 9.05 else "mid", thumb=-1 if 3.4 <= t < 7.6 else 1)
    if 29.15 <= t < 33.15:
        right.update(kind="open", size=.88, where="front", thumb=-1)
    elif t >= 33.15:
        right.update(kind="open", size=.92, where="mid", thumb=1)
    beat = sum(.5 * math.sin(math.pi * (t - a) / (b - a)) for a, b, v in TALK if a <= t < b and v != "m")      # a little nod on every syllable
    h0, h1 = tr(t - .12, S_SHIFT), tr(t, S_SHIFT)
    lag = (h0[1] - h1[1]) * .004 + (tr(t - .12, S_HEAD) - tr(t, S_HEAD)) * .5
    ac.front(M, body, [left, right], tr(t, S_HEAD) + .006 * br, (h1[0], h1[1] - 1.5 * br + 5 * beat), face, swing=lag, seed=4, scarf=.3)
    # bubbles
    ac.bubble(M, "carrot", tr(t, [(10.95, 0.0), (11.3, 1.0, "pop"), (16.6, 1.0), (16.75, 1.06), (16.9, 0.0, "in")]), t)
    ac.bubble(M, "playroom", tr(t, [(29.65, 0.0), (30.0, 1.0, "pop"), (33.2, 1.0), (33.3, 1.04)]) if t < 33.3 else 0, t)          # his mitten bursts it
    if 33.3 <= t < 33.7:
        ac.burst(M, (1270, 262), 196, (t - 33.3) / .4)


def part_of_sit(start):
    return lambda t, M: sit(t + start, M)


# ================================================================== room view, first picture: he sleeps
ROOM_LEN = 8.0
GLIDE_IN = 62 / RATE                        # from here on the camera glides for five seconds
WIDE_TOP = [(598, 690), (622, 640), (664, 620), (704, 606), (738, 574), (766, 532), (806, 508), (862, 512), (922, 536), (980, 550), (1040, 562), (1110, 575), (1200, 590), (1130, 690), (1060, 815), (1035, 812), (990, 803), (930, 791), (860, 775), (770, 752), (668, 730)]
WIDE_HEM = [(592, 684), (612, 636), (656, 612), (700, 598), (728, 566), (754, 526), (778, 520), (790, 540), (766, 588), (732, 630), (686, 650), (648, 664), (626, 700), (610, 714), (594, 708)]
WIDE_FOLDS = [([(826, 548), (856, 596), (860, 650)], 3.0), ([(918, 566), (938, 614), (932, 660)], 2.8), ([(742, 678), (782, 660), (826, 664)], 2.6), ([(850, 716), (890, 700), (930, 706)], 2.6), ([(690, 700), (698, 722), (690, 736)], 2.4),
              ([(972, 580), (982, 616), (978, 652)], 0.0), ([(800, 722), (806, 746), (800, 762)], 0.0)]
G_TOP, G_HEM = Line(WIDE_TOP, SLEEP_TOP), Line(WIDE_HEM, SLEEP_HEM)
G_FOLDS = [(Line(a[0], b[0]), a[1], b[1]) for a, b in zip(WIDE_FOLDS, SLEEP_FOLDS)]
FACE_AT = (370, 355)                        # middle of his face in the drawing
G_FACE = Point((512 + .50 * 370, 306 + .50 * 355), (548 + .64 * 370, 306 + .64 * 355))


def look_in(t):
    return min(glide.LAST, max(0, round((t - GLIDE_IN) * RATE)))


def asleep(t, M):
    i = look_in(t)
    k = i / glide.LAST
    br = breath(t - ROOM_LEN)                   # arrives at the same point of the breath as the next part starts
    big = mix(.80, 1.0, k)
    lift = {4: 1.6, 5: 3.2, 6: 4.4, 7: 4.0, 8: 2.4}
    top = [(x, y - lift.get(n, 0) * br * big) for n, (x, y) in enumerate(G_TOP.at(i))]
    hem = [(x, y - (2.6 * br * big if 3 <= n <= 9 else 0)) for n, (x, y) in enumerate(G_HEM.at(i))]
    ac.blanket(M, top, [([(x, y - 1.6 * br) for x, y in ln.at(i)], mix(a, b, k)) for ln, a, b in G_FOLDS if mix(a, b, k) > .3], hem, w=mix(.86, 1.0, k))
    s, at = G_FACE.size(i, .50, .64), G_FACE.at(i)
    ac.sleeper(M, -.30 + .008 * br, -2.2 * br, dict(eyes="shut", brows="sleep", mouth="sleep", wide=.80, gaze=(0, 5)), s, (at[0] - FACE_AT[0] * s, at[1] - FACE_AT[1] * s))


# ================================================================== room view: blanket aside, hop, walk to the door
LAP_ROOM = [(640, 690), (645, 640), (670, 598), (716, 574), (764, 578), (802, 592), (846, 572), (900, 558), (950, 562), (990, 572), (1040, 584), (1110, 595), (1200, 610), (1130, 700), (1060, 815), (1035, 812), (990, 803), (920, 790), (850, 774), (760, 750), (672, 726)]
PILE = [(828, 588), (858, 560), (910, 568), (954, 550), (996, 578), (1002, 630), (998, 728), (970, 714), (936, 724), (904, 696), (870, 694), (836, 660)]
LAP_ROOM_FOLDS = [([(818, 594), (838, 640), (834, 684)], 2.8), ([(900, 578), (924, 622), (926, 668)], 3.0), ([(706, 688), (738, 676), (774, 682)], 2.6), ([(880, 726), (918, 712), (950, 718)], 2.6),
                  ([(660, 636), (684, 610), (720, 600)], 3.0), ([(972, 590), (984, 632), (976, 668)], 2.6), ([(750, 738), (756, 712), (746, 690)], 2.6)]
PILE_FOLDS = [([(866, 568), (876, 608), (866, 648)], 3.0), ([(922, 572), (932, 624), (920, 678)], 3.0), ([(966, 568), (974, 618), (966, 668)], 2.6)]
IN_BED, ON_EDGE, LAND = (752, 652), (786, 716), (985, 902)
G_LAP, G_SEAT = Line(LAP_ROOM, LAP_TOP), Point(IN_BED, SEAT)
G_LAP_FOLDS = [(Line(a[0], b[0]), a[1], b[1]) for a, b in zip(LAP_ROOM_FOLDS, LAP_FOLDS)]
TOP_EDGE, LOW_EDGE = LAP_ROOM[1:11], [LAP_ROOM[0]] + LAP_ROOM[20:14:-1]
PULL, SWING, HOP = (.95, 2.35), (2.75, 3.55), (4.4, 4.4 + 2 / 3)
LET_GO = 1.95                               # the mitten lets go, the edge falls over by itself
GO = 6.0833                                   # first step
STEP_T, STEP_M = .5, .32              # seconds and metres per step
TURN_AT = 5.0                               # at this step he turns to the door and we see his back

STAND_L, STAND_R = (120, 640, 60, 720, -.75, .66), (650, 610, 700, 690, .75, .66)
FLY_L, FLY_R = (88, 540, 0, 470, -.80, -.60), (676, 530, 768, 456, .82, -.57)

NEAR_SCALE = props.on_floor("room", *props.floor_at("room", 1154.5, 963))[2]        # there he is .66 tall, as in picture 09


def size_at(xy):
    return .66 * props.on_floor("room", *xy)[2] / NEAR_SCALE


def curve(points, n=40):
    p = [np.array(q, float) for q in points]
    p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]
    c = [.5 * (2 * b + (c_ - a) * t + (2 * a - 5 * b + 4 * c_ - d) * t * t + (3 * b - a - 3 * c_ + d) * t ** 3)
         for a, b, c_, d in zip(p, p[1:], p[2:], p[3:]) for t in np.linspace(0, 1, n, endpoint=False)]
    return np.array(c + [p[-2]])


# between the bricks to the door, in metres on the floor
WAY = curve([props.floor_at("room", LAND[0], LAND[1] + 12), props.floor_at("room", 1154.5, 963), (.75, .05), (1.48, 1.30), (2.40, 3.02)])
WAY_S = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(WAY, axis=0), axis=1))])
N_STEPS = round(WAY_S[-1] / STEP_M)
GLIDE_OUT = 6 / RATE                         # the camera glides back while he lowers his arm
BEGIN = 1.9                                  # then he turns to the blanket
OFF_LEN = BEGIN + GO + N_STEPS * STEP_T + .15


def way(q):
    s = min(1.0, max(0.0, q / N_STEPS)) * WAY_S[-1]
    return np.array([np.interp(s, WAY_S, WAY[:, 0]), np.interp(s, WAY_S, WAY[:, 1])])


def floor_px(xy):
    return np.array(props.on_floor("room", *xy)[:2])


def look_out(t):
    return glide.LAST - min(glide.LAST, max(0, round((t - GLIDE_OUT) * RATE) * 2))


def fold_over(M, p):
    """The blanket is folded towards the foot of the bed like a page of a book. p from 0 (on his lap) to 1 (a soft pile).

    Returns the point of the edge that his mitten holds.
    """
    w = ease((p - .55) / .45)                                  # how much of a pile it already is
    fold = 640 + 188 * p
    slant = 110 * (1 - w)
    far = np.array([fold + slant, np.interp(fold + slant, *zip(*TOP_EDGE))])
    near = np.array([fold, np.interp(fold, *zip(*LOW_EDGE))])
    if w < .98:
        # what still lies flat, from the fold to the foot of the bed
        left = [mix(near, far, k) + np.array([-bow * (1 - .5 * p), 0]) for k, bow in ((0, 0), (.30, 26), (.60, 34), (.85, 18), (1, 0))]
        edge = left + [q for q in TOP_EDGE if q[0] > far[0] + 14] + LAP_ROOM[11:16] + [q for q in LAP_ROOM[16:] if q[0] > near[0] + 14]
        low = lambda x: np.interp(x, [828, 870, 936, 998], [655, 690, 718, 722])
        edge = [(x, y - w * max(0.0, y - low(x))) for x, y in edge]
        folds = [(f, wd * min(1.0, max(0.0, (f[1][0] - far[0]) / 60)) * (1 - w)) for f, wd in LAP_ROOM_FOLDS] if p > 0 else LAP_ROOM_FOLDS
        ac.blanket(M, edge if p > 0 else LAP_ROOM, [(f, wd) for f, wd in folds if wd > .3], z=1.9)
    long = fold - 640
    dx, up = -long * math.cos(math.pi * p), long * .58 * math.sin(math.pi * p)
    hem_far, hem_near = far + (dx, -up), near + (dx, -up * .75)
    if p > .02:
        sag = 10 * math.sin(math.pi * p)
        flap = [far + (-4, 6)] + [mix(far, hem_far, k) + np.array([0, -b]) for k, b in ((.25, 9), (.55, 6 + sag), (.82, 3 + sag))] + [hem_far, mix(hem_far, hem_near, .45) + np.array([7, 0]), hem_near] \
            + [mix(hem_near, near, k) + np.array([0, b]) for k, b in ((.25, 4), (.55, 6), (.80, 5))] + [near, mix(near, far, .5) + np.array([-24, 0])]
        flap = [tuple(mix(tuple(q), r, w)) for q, r in zip(flap, PILE)]
        ac.blanket(M, flap, [(f, wd * w) for f, wd in PILE_FOLDS if wd * w > .3], z=2.0)
    return mix(tuple(hem_far), tuple(hem_near), .10)


def off(t, M):
    bpy.data.objects["front"].location.z = 5 if t < BEGIN + HOP[0] else -.7          # from now on he walks in front of the bed
    t -= BEGIN
    if t < GO:
        leave_bed(t, M)
    else:
        ac.blanket(M, PILE, PILE_FOLDS, z=-.9)
        walk(t, M)


def leave_bed(t, M):
    br = breath(t)
    pull = tr(t, [(PULL[0], 0.0), (PULL[1], 1.0)])
    sw = tr(t, [(SWING[0], 0.0), (SWING[1], 1.0)])
    fly = min(1.0, max(0.0, (t - HOP[0]) / (HOP[1] - HOP[0])))
    i = look_out(t + BEGIN)
    if i:
        k = i / glide.LAST
        ac.blanket(M, G_LAP.at(i), [(ln.at(i), mix(a, b, k)) for ln, a, b in G_LAP_FOLDS] + ([(LAP_LAST[0], LAP_LAST[1])] if i == glide.LAST else []))
        grip = (800, 570)
    else:
        grip = fold_over(M, pull)
    # body
    if fly <= 0:
        base = mix(IN_BED, ON_EDGE, sw)
        base = (base[0], base[1] - 26 * math.sin(math.pi * sw))
        s = mix(.50, .53, sw)
        if i:
            base, s = G_SEAT.at(i), G_SEAT.size(i, .50, .64)
    else:
        base = mix(ON_EDGE, LAND, fly)
        base = (base[0], base[1] - 540 * fly * (1 - fly) * (1 - .25 * fly))
        s = mix(.53, size_at(way(0)), fly)
    a, b = HOP
    sq = tr(t, [(a - .55, 0.0), (a - .12, .10), (a + .08, -.07, "out"), (b, -.04), (b + .17, .15, "out"), (b + .42, -.03), (b + .62, 0.0)]) - .004 * br
    lean = tr(t, [(0, 0.0), (.6, .05), (PULL[0], .05), (LET_GO, .13), (LET_GO + .55, .01), (SWING[0] + .3, -.09), (SWING[1], .0), (a - .5, .0), (a - .12, -.09), (a + .2, .10), (b, .02), (b + .3, 0.0)])
    body = Body(base, s, lean, sq)
    # arms
    left = dict(side="L", a=REST_L, where="mid", kind="rest", size=1.0)
    right = dict(side="R", a=REST_R, where="mid", kind="rest", size=1.0)
    if t < -.9:                                 # his arm is still up from the last part
        k = tr(t + BEGIN, [(.15, POINT_UP), (.55, SIDE_R, "in"), (.95, REST_R, "out")])
        raised = t + BEGIN < .55
        right.update(a=k, kind="open" if raised else "rest", size=.92 if raised else 1.0)
    elif t < LET_GO + .5:
        hold = body.held("R", (grip[0] - 4, grip[1] - 20), (.30, .95), -1, True)
        k = tr(t, [(.35, 0.0), (.85, 1.0), (LET_GO, 1.0), (LET_GO + .5, 0.0)])
        right.update(a=mix(REST_R, hold, k), where="over" if .60 <= t < LET_GO + .15 else "front")
    elif t < a:
        k = tr(t, [(LET_GO + .5, 0.0), (SWING[0] + .6, 1.0)])
        back = tr(t, [(a - .5, 0.0), (a - .12, 10.0)])
        left["a"] = mix(REST_L, body.held("L", (base[0] - 142 * s / .53, base[1] - 72 + back), (-.25, .97), 1), k)
        right["a"] = mix(REST_R, body.held("R", (base[0] + 150 * s / .53, base[1] - 66 + back), (.25, .97), -1), k)
    else:
        edge = Body(ON_EDGE, .53, -.09, .10)           # he pushes himself off the mattress
        k = tr(t, [(a, 0.0), (a + .34, 1.0), (b - .10, 1.0), (b + .25, 2.0)])
        left.update(a=three(edge.held("L", (ON_EDGE[0] - 142, ON_EDGE[1] - 62), (-.25, .97), 1), FLY_L, STAND_L, k), where="front" if t > a + .1 else "mid")
        right.update(a=three(edge.held("R", (ON_EDGE[0] + 150, ON_EDGE[1] - 56), (.25, .97), -1), FLY_R, STAND_R, k), where="mid0" if t > a + .1 else "mid", thumb=-1 if t > a + .1 else 1)
    # feet
    if fly > 0:
        f = math.sin(math.pi * fly)
        feet = ((mix(18, 20, fly), 26 * f, .12 * f), (-6, 34 * f, .18 * f))
    else:
        kick = 9 * math.sin((t - SWING[1]) * 6.5) if SWING[1] < t < a - .5 else 0
        feet = ((18, mix(-14, 22 + kick, sw), .10), (-20, mix(-8, 40 - kick, sw), .16), 1)
    face = dict(eyes="shut" if shut(t, (-1.55, .10, 2.55, 3.95, b + .05, 5.65), .13) else "open",
                gaze=tr(t, [(-1.9, (1, -3)), (-1.4, (1, -3)), (-1.2, (10, -4)), (-.3, (10, -4)), (.2, (8, 9)), (1.9, (11, 8)), (2.6, (2, 6)), (3.6, (4, 9)), (4.1, (4, 9)), (4.5, (9, 4)), (5.0, (4, 6)), (5.3, (0, -2)), (5.75, (0, -2)), (5.95, (9, -2))]),
                brows=("calm", "up", tr(t, [(-1.3, 1.0), (-.6, 0.0), (4.0, 0.0), (4.5, 1.0), (5.1, 1.0), (5.6, .8)])), mouth="laugh" if a + .05 <= t < b + .45 or t < -1.3 else "smile", wide=tr(t, [(-1.6, 1.03), (-1.2, 1.0)]))
    head = tr(t, [(-1.7, -.12), (-1.0, .03), (0, .03), (.6, .08), (1.9, .13), (2.6, .0), (3.1, -.05), (3.6, .07), (4.2, .05), (4.4, -.04), (4.7, .08), (5.0, .05), (5.15, .09), (5.5, .03), (6.0, .05)]) + .006 * br
    dip = tr(t, [(b, 0.0), (b + .25, 18.0, "out"), (b + .50, -4.0), (b + .68, 0.0)])
    dip += tr(t, [(-1.7, -4.0), (-1.0, 0.0)])
    if fly > .15:
        gx, gy = mix((ON_EDGE[0] + 20, 800), (LAND[0], LAND[1] + 12), fly)
        ac.ground(M, gx, gy, s, 1 - .45 * math.sin(math.pi * fly))
    ac.front(M, body, [left, right], head, (3 * sw + tr(t, [(-1.7, 6.0), (-1.0, 0.0)]), dip), face, feet, (0, 1, 2, 3), swing=tr(t, [(a, 0.0), (a + .2, .16), (b, -.10), (b + .2, .06), (b + .5, 0.0)]),
             z=.2 if t < SWING[0] else 2.15, seed=15, zover=3.2, scarf=mix(.3, .5, ease(sw)))


def feet_at(q, body, ahead=.40):
    """Shifts of both feet. A foot stands still while it carries him, then swings past the other one."""
    shifts = []
    for side in (0, 1):                      # left foot lands on even steps, right foot on odd ones
        k = math.floor((q + side) / 2) * 2 - side          # last landing of this foot
        x = q - k                            # 0..2 since then: stands for 1, swings for 1
        where, up = (k + ahead, 0.0) if x < 1 else (k + ahead + 2 * ease(x - 1), math.sin(math.pi * (x - 1)))
        x_, y_ = floor_px(way(min(N_STEPS, max(0.0, where))))
        here = body.local((x_, y_ - 12 * body.s / .66))
        shifts.append((here[0] - ac.BASE[0], here[1] - ac.BASE[1] - 38 * up, (-.22 if side else .16) * up - body.lean))        # flat on the floor, however he rolls
    return shifts


def walk(t, M):
    q = min((t - GO) / STEP_T, N_STEPS)
    at = way(max(0.0, q - .46 * math.sin(2 * math.pi * q) / (2 * math.pi)))        # he waits a little over each foot, then swings on
    s, px = size_at(at), floor_px(at)
    ph = q * math.pi
    start = ease(q)
    side = -math.sin(ph + .30) * start                 # left foot carries him: he rolls to the left, then to the right
    late = -math.sin(ph - .35) * start                 # head, scarf and bobble come after
    body = Body((px[0] + side * 17 * s, px[1] - 12 * s / .66 - abs(math.sin(ph)) * 15 * start * s), s, .115 * side, .026 * math.cos(2 * ph) * start)
    ac.ground(M, px[0], px[1], s)
    f = feet_at(q, body)
    if q < TURN_AT:
        turn = tr(q, [(TURN_AT - 1.3, 0.0), (TURN_AT, 1.25, "in")])
        l = mix(STAND_L, (112, 636, 34, 690, -.86, .50), .5 + .5 * late)
        r = mix(STAND_R, (664, 606, 738, 660, .86, .50), .5 - .5 * late)
        gaze = tr(q, [(0, (9, -2)), (1.0, (9, -2)), (1.4, (0, -2)), (2.6, (0, -2)), (3.0, (10, -3))])
        closed = 1.15 < q < 1.4 or TURN_AT - .75 < q < TURN_AT - .45
        hold = 1 - start
        ac.front(M, body, [dict(side="R", a=r, where="back", kind="rest", size=1.0, thumb=-1), dict(side="L", a=l, where="mid", kind="rest", size=1.0)], .05 + .13 * late + .04 * turn, (6 + 6 * turn + 7 * late, 0),
                 dict(eyes="shut" if closed else "open", gaze=gaze, brows="up", mouth="smile"),
                 ((20 + 20 * hold + max(-60, f[0][0]) * start, f[0][1] * start, f[0][2]), (min(48, 34 * hold + f[1][0] * start), min(30, -26 * hold + f[1][1] * start), -.32 * hold + f[1][2])), (0, 1, 2, 3),
                 swing=-.16 * late, seed=15, turn=turn)
    else:
        l = mix((112, 636, 40, 706, -.80, .60), (120, 646, 78, 742, -.45, .89), .5 - .5 * late)
        r = mix((656, 632, 716, 716, .78, .62), (650, 648, 676, 752, .40, .92), .5 + .5 * late)
        r = mix(r, (636, 652, 640, 758, .05, 1.0), ease((q - .6 * N_STEPS) / (.25 * N_STEPS)) * .85)        # closer to him at the edge of the picture
        k = tr(q, [(TURN_AT, 1.0), (TURN_AT + 1.2, 0.0)])
        ac.behind(M, body, [dict(side="R", a=r, where="back", kind="rest", size=1.0, thumb=1), dict(side="L", a=l, where="mid", kind="rest", size=1.0, thumb=1)], .05 + .13 * late - .08 * k, (12 - 20 * k + 7 * late, -2),
                  ((30 + f[0][0], f[0][1], 0), (-20 + f[1][0], f[1][1], 0)), seed=16, bob=-16 * late)


# ================================================================== stairs, seen from behind
# picture points and distance of the middle of each tread, and of the handrail above it (from set_bedroom.py)
TREAD = [(872, 1113, 2.84), (868, 986, 3.08), (888, 879, 3.30), (930, 786, 3.50), (986, 706, 3.67), (1054, 634, 3.79), (1130, 567, 3.84), (1210, 500, 3.82), (1291, 432, 3.75), (1370, 357, 3.62), (1444, 273, 3.43)]
RAIL = [(559, 851), (586, 726), (654, 631), (747, 556), (853, 494), (968, 438), (1089, 384), (1215, 326), (1345, 260), (1479, 180), (1600, 90)]
CLIMB_T, CLIMB_N = .72, 8.6            # seconds per step, number of steps
STAIRS_LEN = CLIMB_N * CLIMB_T + .8


def tread(i, table):
    i = min(max(i, 0.0), len(table) - 1.001)
    return mix(table[int(i)], table[int(i) + 1], i - int(i))


def hump(x, a, b):
    return math.sin(math.pi * min(1.0, max(0.0, (x - a) / (b - a))))


def climb(t, M):
    q = t / CLIMB_T
    bpy.data.objects["cover"].hide_render = q < 6.2            # past the post he is out of sight for good
    if q >= CLIMB_N:
        return
    k, x = int(q), q - int(q)
    first = k % 2                               # which foot goes first: they take turns
    b = tread(k + ease((x - .22) / .50), TREAD)            # the body follows the first foot
    s = 1.98 / b[2]
    sq = .035 * hump(x, 0, .24) - .03 * hump(x, .24, .64) + .045 * hump(x, .72, 1)
    side = (1 if first else -1) * hump(x, 0, .9)
    body = Body((b[0] + 9 * side, b[1] - 6), s, .085 * side + .03, sq)

    def foot_on(i, up):
        p = tread(i, TREAD)
        return (p[0] - body.base[0]) / s * .6, max(-120, min(46, (p[1] - body.base[1]) / s)) - up
    lead = foot_on(k + ease(x / .42), 46 * hump(x, 0, .45))
    trail = foot_on(k + ease((x - .48) / .38), 22 * hump(x, .48, .86))
    fl, fr = (trail, lead) if first else (lead, trail)
    ac.ground(M, b[0], b[1] + 6, s, .8)
    # the mitten holds the rail while he pulls himself up, then slides on
    h = tread(max(2.15, k + .10 + ease((x - .70) / .30)), RAIL)        # further down the door frame hides the rail
    free = max(1 - ease((q - 1.35) / .55), ease((q - 3.7) / .7))                 # soon behind the post: the arm comes down
    l = mix(body.held("L", (h[0] + 40 * s / .6, h[1] + 14), (-.93, -.36), -1, True), (120, 646, 78, 742, -.45, .89), free)
    r = mix((650, 650, 668, 756, .1, 1), (664, 636, 712, 730, .55, .84), .5 + .5 * math.sin(q * math.pi))
    r = mix(r, (590, 640, 520, 690, -.4, .9), ease((q - 4.2) / .5))           # behind the post: arm in front of him
    ac.behind(M, body, [dict(side="R", a=r, where="back", kind="rest", size=1.0, thumb=1), dict(side="L", a=l, where="mid", thumb=1)], .05 + .075 * side, (14, -2 + 180 * max(0, sq)),
              ((fl[0] + 40, fl[1] - 4, 0), (fr[0] - 40, min(30, fr[1]), -.08)), seed=16, bob=-12 * side)


# ================================================================== the parts
def at_bed(t):
    return glide.LAST


PARTS = {"zimmer": (look_in, ROOM_LEN, asleep), "aufwachen": (at_bed, WAKE_LEN, wake), "nase": (at_bed, S_SHOCK, part_of_sit(0)), "frage": (at_bed, S_IDEA - S_SHOCK, part_of_sit(S_SHOCK)),
         "idee": (at_bed, SIT_LEN - S_IDEA, part_of_sit(S_IDEA)), "aufbruch": (look_out, OFF_LEN, off), "treppe": (None, STAIRS_LEN, climb)}

G_WINDOW, G_CARROT = Point(ac.WINDOW["room"][:2], ac.WINDOW["bed"][:2]), Point((516, 560), (552, 683))


START, _t = {}, 0.0                          # when a part begins in the film, so that the snow falls on without a jump
for _name, (_, _length, _) in PARTS.items():
    START[_name], _t = _t, _t + _length


def picture(name, i):
    im = bpy.data.images.load(str(glide.PLATES / f"{i:03d}_{name}.png"))
    if name != "room":
        im.colorspace_settings.name = "Non-Color"
    return im


class Stage:
    """The room as seen by picture i of the gliding camera; rebuilt only when the camera has moved."""

    def __init__(self, M):
        self.M, self.i, self.things = M, None, []
        room = picture("room", 0)
        for name, z, mask in (("room", -1, "hole"), ("pillow", -.5, "pillow"), ("front", 5, "front")):
            ps.picture_plane(name, room, z, picture(mask, 0))

    def show(self, i):
        if i == self.i:
            return
        self.i = i
        for o in self.things:
            me = o.data
            bpy.data.objects.remove(o)
            bpy.data.meshes.remove(me)
        room = picture("room", i)
        for name, mask in (("room", "hole"), ("pillow", "pillow"), ("front", "front")):
            col, al = [n for n in bpy.data.materials[name].node_tree.nodes if n.type == "TEX_IMAGE"]
            col.image, al.image = room, picture(mask, i)
        for im in [im for im in bpy.data.images if not im.users]:
            bpy.data.images.remove(im)
        before = set(bpy.data.objects)
        props.VIEWS["now"] = glide.CAMS[i]
        k = ease(i / glide.LAST)
        (_, _, k0, h0), (_, _, k1, h1) = ac.WINDOW["room"], ac.WINDOW["bed"]
        ac.WINDOW["now"] = (*G_WINDOW.at(i), G_WINDOW.size(i, k0, k1), mix(h0, h1, k))
        ac.outside(self.M, "now")
        ac.hidden_carrot(self.M, G_CARROT.at(i), G_CARROT.size(i, .56, .71))

        def close(x, y):                    # these two bricks lie nearer to us than his way
            return x > .5 and y < 0
        props.toys(ac.page("toys", -.95, 30), self.M, "now", lambda x, y: not close(x, y))
        props.toys(ac.page("toysfront", 3.6, 30), self.M, "now", close)
        self.things = [o for o in bpy.data.objects if o not in before]


def stairwell(plates):
    im = ps.load(f"{plates}/stairs.png")
    ps.picture_plane("room", im, -1)
    ps.picture_plane("front", im, 5, ps.grown(f"{plates}/stairs_front.png", 2))
    c = np.zeros((1080, 1920, 4), np.float32)
    c[..., 3] = 1
    c[:, 1200:1460, :3] = 1
    ps.picture_plane("cover", im, 4.9, pk.np_image("cover", c))


def paper_rim(sc, target):
    """The paper border as its own see-through picture: it stays put while the camera moves over the drawing."""
    rim, rim_a = ps.page_frame()
    ps.picture_plane("rim", rim, 6, rim_a)
    ps.camera(sc)
    sc.render.film_transparent = True
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.filepath = os.path.join(target, "rim.png")
    bpy.ops.render.render(write_still=True)


def main():
    a = sys.argv[sys.argv.index("--") + 1:]
    plates, target, part, which = a[0], os.path.abspath(a[1]), a[2], a[3]
    if part == "laengen":
        print("LENGTHS", json.dumps({k: round(v[1] * RATE) for k, v in PARTS.items()}))
        return
    if part == "rim":
        bpy.ops.wm.read_factory_settings(use_empty=True)
        return paper_rim(bpy.context.scene, target)
    view, _, draw = PARTS[part]
    if "-" in which:
        first, last = map(int, which.split("-"))
        todo = range(first, last + 1)
    else:
        todo = [int(n) for n in which.split(",")]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(3)
    sc = bpy.context.scene
    M = ac.outside_mats(ps.mats())
    stage = Stage(M) if view else stairwell(plates)
    ps.camera(sc)
    sc.render.resolution_x, sc.render.resolution_y = 2400, 1350         # a little spare for camera moves
    sc.render.image_settings.compression = 5
    mine = []
    for n in todo:
        t = n / RATE
        for o in mine:
            me = o.data
            bpy.data.objects.remove(o)
            bpy.data.meshes.remove(me)
        if view:
            stage.show(view(t))
        before = set(bpy.data.objects)
        draw(t, M)
        if view:
            ac.snowfall(M, "now", t + START[part])
        mine = [o for o in bpy.data.objects if o not in before]
        sc.render.filepath = os.path.join(target, f"{part}_{n:04d}.png")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()
