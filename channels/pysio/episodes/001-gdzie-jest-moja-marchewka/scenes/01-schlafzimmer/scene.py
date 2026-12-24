"""Scene 01, the bedroom (script beats 02 to 05): he sleeps, wakes up, misses his nose, asks us, has an idea and goes upstairs.

Every part has one function draw(t, M); times inside a part start at 0. Moves he can do everywhere are in moves.py.
"""
import math

import numpy as np

import acting as ac
import glide
import poses as ps
import props
import speech
from acting import Body
from glide import Line, Point
from moves import (BEFORE_R, BEG_L, BEG_R, CHIN, NEAR_N, NOSE, RAIL, TREAD, OUT_L, OUT_R, POINT_UP, REST_L, REST_R, SHRUG_L, SHRUG_R, SIDE_L, SIDE_R, UP_L, UP_R,
                   Hop, Way, breath, climb, hump, mouth_at, nod, pats, shut, three, waddle)
from parts import FULL, RATE, Part
from timing import ease, mix, tr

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
W = 6.0                                     # he sleeps until here
WAKE_LEN = W + 8.4
STIR = W + .80                              # from here on he is drawn as the figure that gets up
UP = (W + 2.35, W + 4.00)                   # he just sits up, in one go; his arms stay beside him
RISE = [(UP[0] - .40, 0.0), (UP[0], -.05), (UP[1], 1.035), (UP[1] + .40, 1.0)]
SLIP = (UP[0] + .45, UP[1] + .45)           # the blanket stays on his belly at first, then it slides down into his lap by itself
TUCKED_L, TUCKED_R = (206, 700, 290, 790, .70, .71), (462, 716, 426, 800, -.50, .87)          # while he lies both mittens rest on his belly, all of it under the blanket
S0 = W + 5.15                               # the big stretch
YAWN = (S0 + .40, S0 + 1.85)
STRETCH = [(0, 0.0), (S0, 0.0), (S0 + .40, 1.0, "in"), (S0 + .95, 2.0, "out"), (S0 + 1.80, 2.0), (S0 + 2.25, 1.0, "in"), (S0 + 2.70, 0.0, "out")]

def belly_under(body, thin, edge, much):
    """The blanket lies over his belly: raises the points of its upper edge where the ball is higher. much: 0 .. 1."""
    Q = ac.page("x", 0)
    f = mix(.80, 1.0, thin)
    with body.on(Q):
        ball = [(Q.T @ (378 + 240 * f * math.cos(a), 940 - 120 * f + 172 * f * math.sin(a), 1.0))[:2] for a in np.linspace(0, 2 * math.pi, 73)]
    out = []
    for x, y in edge:
        ys = [p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]) for p, q in zip(ball, ball[1:]) if (p[0] - x) * (q[0] - x) < 0]
        out.append((x, y - much * max(0.0, y - min(ys) + 14) if ys else y))
    return out


def wake(t, M):
    u = tr(t, RISE)
    br = breath(t) * mix(1.0, .6, ease((t - W - 1.6) / .5))
    k = min(1.0, max(0.0, u))
    st = tr(t, STRETCH)
    kb = tr(t, [(SLIP[0], 0.0), (SLIP[1], 1.0)])          # how far the blanket is down
    # blanket: breathes with him, then slides from his chest because he sits up
    top = [mix(a, b, kb) for a, b in zip(SLEEP_TOP, LAP_TOP)]
    bulge = {4: 1.6, 5: 3.2, 6: 4.4, 7: 4.0, 8: 2.4}
    top = [(x, y - bulge.get(i, 0) * br * (1 - .8 * k)) for i, (x, y) in enumerate(top)]
    hem = [mix(a, b, kb) for a, b in zip(SLEEP_HEM, LAP_HEM)]
    hem = [(x, y - (2.6 * br * (1 - k) if 3 <= i <= 9 else 0)) for i, (x, y) in enumerate(hem)]
    folds = [([(x, y - 1.6 * br * (1 - k)) for x, y in mix(a[0], b[0], kb)], mix(a[1], b[1], kb)) for a, b in zip(SLEEP_FOLDS, LAP_FOLDS)]
    # the way up is a bow, not a straight line: hips slide back first, then the back straightens
    base = mix(LYING, SEAT, ease(k * 1.15))
    lean = mix(-1.12, 0.0, u) + tr(t, [(S0, 0.0), (S0 + .35, .03), (S0 + .9, -.02), (S0 + 1.8, -.02), (S0 + 2.5, 0.0)])
    sq = tr(t, [(UP[0] - .40, 0.0), (UP[0], .03), (UP[0] + .70, -.02), (UP[1] - .1, 0.0), (UP[1] + .2, .025), (UP[1] + .55, 0.0), (S0 - .05, 0.0), (S0 + .35, .035), (S0 + .85, -.035, "out"), (S0 + 1.8, -.03), (S0 + 2.25, .02), (S0 + 2.65, 0.0)]) - .004 * br * k
    body, thin = Body(base, .64, lean, sq), ease(k * 1.7)
    # while he comes up it still lies over his belly, then it slips into his lap
    much = tr(t, [(W + .30, 0.0), (STIR, 1.0), (UP[0] + .90, 1.0), (SLIP[1], 0.0)])
    if much > 0:
        new = belly_under(body, thin, top[:11], much)
        lift = lambda x: float(np.interp(x, [p[0] for p in top[:11]], [a[1] - b[1] for a, b in zip(new, top)]))
        hem = [(x, y + lift(x)) for x, y in hem]
        top = new + top[11:]
    if k > .6 and much < .5:
        folds.append((LAP_LAST[0], LAP_LAST[1] * (k - .6) / .4 * (1 - 2 * much)))
    ac.blanket(M, top, folds, hem if k < .97 else None)
    # face
    asleep = t < W + .55
    closed = asleep or shut(t, (W + .85, W + 1.45, W + 2.45, W + 4.6, S0 + 2.55), .16) or YAWN[0] - .1 < t < YAWN[1] + .15
    wide = tr(t, [(W + .5, .80), (W + 1.5, .90), (W + 3.6, 1.0)])
    gaze = tr(t, [(0, (0, 5)), (W + 1.0, (0, 5)), (W + 1.5, (6, 5)), (W + 2.4, (6, 4)), (W + 4.0, (5, 0)), (W + 4.4, (0, -2)), (S0 + 2.3, (0, -2)), (S0 + 2.8, (3, -3))])
    brows = "sleep" if asleep else ("sleep", "calm", tr(t, [(W + .5, 0.0), (W + 1.6, 1.0)]))
    if t > YAWN[0] - .1:
        brows = ("calm", "up", tr(t, [(YAWN[0] - .1, 0.0), (YAWN[0] + .2, 1.0), (YAWN[1], 1.0), (YAWN[1] + .3, 0.0)]))
    face = dict(eyes="shut" if closed else "open", wide=wide, gaze=gaze, brows=brows, mouth="yawn" if YAWN[0] <= t < YAWN[1] else "sleep" if k < .5 else "smile")
    head = tr(t, [(0, -.30), (UP[0] - .1, -.30), (UP[0] + .9, -.06), (UP[1], .06), (UP[1] + .4, .02), (S0 - .1, .03), (S0 + .9, -.10), (S0 + 1.8, -.10), (S0 + 2.6, .02)]) + .008 * br
    shift = tr(t, [(0, (0, 10)), (UP[0], (0, 10)), (UP[1], (0, 0)), (S0, (0, 4)), (S0 + .9, (-4, 4)), (S0 + 1.8, (-4, 4)), (S0 + 2.6, (0, 0))])
    if t < STIR:
        ac.sleeper(M, head, -2.2 * br, face)          # the approved sleeping picture
    else:
        sh = .012 * math.sin(t * 40) * ease((st - 1.9) / .1)          # the stretch trembles a little
        l, r = three(REST_L, OUT_L, UP_L, st), three(REST_R, OUT_R, UP_R, st)
        l, r = (*l[:4], l[4] + sh, l[5]), (*r[:4], r[4] - sh, r[5])
        # his mittens lie on his belly under the blanket; it slides off them while he comes up
        free = ease((u - .25) / .70)
        l, r = mix(TUCKED_L, l, free), mix(TUCKED_R, r, free)
        ac.front(M, body, [dict(side="L", a=l, where="mid0"), dict(side="R", a=r, where="mid0")], head, shift, face, thin=thin, scarf=mix(1.0, .3, k), seed=4, tuck=1 - ease(u / .45))


# ================================================================== bed view: cheeks, empty nose spot, the question, the idea
# one timeline for three parts; it starts where he has just stretched
S_SHOCK, S_IDEA = 8.75, 28.75
SIT_LEN = 35.0


ARM_L = [(0, REST_L), (8.75, REST_L), (8.92, (128, 662, 140, 752, .30, .95)), (9.21, SIDE_L, "in"), (9.45, SHRUG_L, "out"), (13.0, SHRUG_L), (13.3, (84, 640, 30, 508, -.50, -.86)), (14.9, SHRUG_L), (16.85, SHRUG_L), (17.2, SIDE_L, "in"), (17.6, REST_L, "out"), (18.5, REST_L), (18.75, SIDE_L, "in"), (19.1, BEG_L, "out"), (23.6, BEG_L),
       (24.1, SIDE_L, "in"), (24.6, REST_L, "out")]
ARM_R = [(0, REST_R), (2.00, REST_R), (2.45, BEFORE_R, "in"), (3.00, NEAR_N, "out")] + pats([3.45], NOSE, NEAR_N, .20, .45) + pats([4.75], NOSE, NEAR_N, .16, .40) \
    + pats([6.15, 6.70], NOSE, NEAR_N, .18, .16) + [(7.15, NEAR_N), (7.62, BEFORE_R, "in"), (8.15, REST_R, "out"), (8.75, REST_R), (8.92, (634, 662, 622, 752, -.30, .95)), (9.21, SIDE_R, "in"), (9.45, SHRUG_R, "out"), (13.0, SHRUG_R), (13.3, (690, 640, 742, 508, .52, -.86)), (14.9, SHRUG_R), (16.85, SHRUG_R), (17.2, SIDE_R, "in"), (17.6, REST_R, "out"), (18.5, REST_R), (18.75, SIDE_R, "in"), (19.1, BEG_R, "out"), (23.6, BEG_R),
       (24.1, SIDE_R, "in"), (24.6, REST_R, "out"), (28.9, REST_R), (29.25, BEFORE_R, "in"), (29.65, CHIN, "out"), (32.95, CHIN), (33.15, (690, 640, 640, 560, -.10, -.99), "in"), (33.45, POINT_UP, "pop"), (36, POINT_UP)]
S_HEAD = [(0, .02), (.55, .02), (.85, -.05, "out"), (1.5, .09), (2.3, .09), (2.9, .01), (3.45, .06), (4.2, .03), (4.75, .07), (5.6, .06), (5.8, .10), (6.1, .05), (7.1, .06), (7.6, .10), (8.6, .10), (8.75, .10), (9.0, .11), (9.22, -.05, "pop"), (9.9, -.05),
          (10.1, -.10), (10.5, -.10), (10.75, .06), (11.2, .06), (11.5, -.02), (12.8, .05), (13.9, -.05), (15.0, .02), (16.9, .02), (17.6, .08), (18.3, .08), (18.6, .05), (19.1, -.07), (20.4, -.08), (21.4, .08), (22.6, .06), (23.8, -.02), (24.8, .05), (28.7, .03), (29.3, .05), (30.4, .06), (31.6, .02), (32.9, .07), (33.45, -.12, "pop"), (36, -.12)]
S_SHIFT = [(0, (0, 0)), (.55, (0, 0)), (.80, (0, -9), "out"), (1.4, (3, 3)), (2.3, (3, 3)), (3.0, (0, 0)), (7.1, (0, 0)), (7.6, (0, 10)), (8.6, (0, 10)), (8.72, (0, 8)), (9.0, (0, 20)), (9.2, (0, -20), "out"), (9.45, (0, -11)), (15.5, (0, -10)), (16.8, (0, -10)), (17.6, (0, 11)), (18.3, (0, 11)), (18.6, (0, 6)), (19.1, (0, 4)), (23.6, (0, 4)), (24.6, (0, 0)), (25.6, (0, 0)), (25.85, (0, 9)), (26.15, (0, 0)), (26.4, (0, 7)), (26.7, (0, 0)),
           (29.4, (2, 0)), (32.95, (2, 0)), (33.15, (2, 8)), (33.4, (6, -10), "out"), (33.7, (6, -4)), (36, (6, -4))]
S_SQ = [(0, 0.0), (8.70, 0.0), (9.0, .055), (9.17, -.05, "out"), (9.4, .012), (9.6, 0.0), (16.8, 0.0), (17.0, -.015), (17.7, .03), (18.3, .03), (18.6, .035), (19.1, 0.0), (32.9, 0.0), (33.15, .04), (33.38, -.035, "out"), (33.6, .01), (33.8, 0.0)]
S_LEAN = [(0, 0.0), (9.9, 0.0), (18.5, 0.0), (19.1, .02), (20.4, -.035), (21.4, .035), (22.8, .02), (23.8, 0.0), (36, 0.0)]
S_GAZE = [(0, (3, -3)), (.55, (3, -3)), (.75, (0, -2)), (1.15, (0, -2)), (1.35, (6, 11)), (2.2, (6, 11)), (2.5, (10, 5)), (3.2, (8, 6)), (4.6, (7, 6)), (4.8, (5, 8)), (5.5, (5, 8)), (5.7, (-8, 0)), (6.0, (-8, 0)), (6.15, (3, 6)), (7.1, (3, 6)),
          (7.5, (1, 11)), (8.7, (1, 11)), (9.0, (2, 7)), (9.2, (2, -4)), (9.9, (2, -4)), (10.05, (-10, -1)), (10.5, (-10, -1)), (10.7, (11, -1)), (11.2, (11, -1)), (11.4, (8, -6)), (12.3, (8, -6)), (12.5, (1, -2)), (15.0, (1, -2)), (15.3, (8, -6)), (16.9, (8, -6)),
          (17.5, (2, 11)), (18.2, (2, 11)), (18.45, (0, -1)), (24.2, (0, -1)), (26.9, (0, -1)), (27.1, (-7, 0)), (27.8, (-7, 0)), (28.7, (4, -6)), (29.3, (9, -13)), (30.9, (9, -13)), (31.1, (0, -2)), (31.8, (0, -2)), (32.0, (9, -12)), (33.0, (9, -12)), (33.5, (6, -14)), (34.3, (6, -14)), (34.5, (1, -3)), (36, (1, -3))]
S_WIDE = [(0, 1.0), (.55, 1.0), (.78, 1.16, "out"), (1.6, 1.08), (3.0, 1.02), (3.5, 1.10, "out"), (4.4, 1.0), (5.6, 1.0), (5.8, 1.05), (7.2, 1.0), (9.0, .96), (9.2, 1.20, "out"), (9.6, 1.14), (15.4, 1.12), (16.5, 1.04), (18.6, 1.04), (19.1, 1.10), (23.6, 1.08), (24.4, 1.0), (33.1, 1.0), (33.4, 1.06), (36, 1.03)]
S_BLINK = (.32, 1.24, 2.42, 4.30, 5.05, 7.25, 8.05, 8.92, 10.58, 12.42, 14.95, 17.1, 18.6, 21.0, 23.7, 25.2, 26.95, 28.3, 30.95, 31.9, 33.08, 34.42)
# What he says and when it starts. The mouth follows the recording; without one, the syllables below (script.md, Polish).
TALK = []
speech.narrator("02-1", "schlaf", 1.0)
speech.narrator("03-1", "aufwachen", W + 1.2)
speech.narrator("04-2", "nase", 26.0)
speech.narrator("05-1", "aufbruch", .8)
TALK += speech.line(__file__, "03-2", 11.30, [(0.00, 0.32, "m"), (1.10, 1.38, "e"), (1.40, 1.65, "e"), (1.68, 1.95, "o"), (1.97, 2.20, "a"), (2.24, 2.56, "a"), (2.60, 2.88, "e"), (2.90, 3.32, "a")])
TALK += speech.line(__file__, "04-1", 19.50, [(0.00, 0.24, "i"), (0.28, 0.52, "i"), (0.58, 0.80, "i"), (0.82, 1.04, "e"), (1.06, 1.28, "i"), (1.30, 1.52, "e"), (1.54, 1.76, "i"), (1.82, 2.04, "o"), (2.06, 2.28, "e"), (2.34, 2.60, "a"), (2.62, 2.84, "e"), (2.86, 3.30, "o")])
TALK += speech.line(__file__, "04-3", 30.00, [(0.00, 0.50, "m"), (0.72, 0.92, "o"), (0.94, 1.14, "e"), (1.18, 1.36, "e"), (1.38, 1.56, "a"), (1.58, 1.86, "u"), (2.02, 2.18, "o"), (2.20, 2.36, "i"), (2.38, 2.56, "o"), (2.58, 2.78, "u"), (2.80, 3.02, "a")])


def sit(t, M):
    """He sits in bed; t runs through the three parts nase, frage, idee."""
    br = breath(t + WAKE_LEN) * .6
    body = Body(SEAT, .64, tr(t, S_LEAN), tr(t, S_SQ) + .022 * (hump(t, 25.55, 26.15) + hump(t, 26.15, 26.70)) - .004 * br)
    ac.blanket(M, LAP_TOP, LAP_FOLDS + [LAP_LAST])
    # face
    # first he only feels that something is wrong, then he touches the empty spot
    worry = tr(t, [(0, 0.0), (3.5, 0.0), (4.3, .75), (5.6, 1.0)])
    if t < 3.45:
        brows, still = ("calm", "up", tr(t, [(.55, 0.0), (.80, 1.0)])), "smile" if t < .62 else "oh" if t < 1.25 else "hmm"
    elif t < 9.1:
        brows, still = ("up", "worried", worry), "oh" if t < 4.0 else ("hmm", "worried", worry)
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
    face = dict(eyes="shut" if closed else "open", gaze=tr(t, S_GAZE), wide=tr(t, S_WIDE), brows=brows, mouth=mouth_at(t, TALK, still))
    # arms: hands at the face lie over the scarf, spread arms come from behind the head
    left = dict(side="L", a=tr(t, ARM_L), where="mid0")
    right = dict(side="R", a=tr(t, ARM_R), where="front" if 2.02 <= t < 8.10 or 28.92 <= t < 33.15 else "mid0")
    beat = nod(t, TALK)
    h0, h1 = tr(t - .12, S_SHIFT), tr(t, S_SHIFT)
    lag = (h0[1] - h1[1]) * .004 + (tr(t - .12, S_HEAD) - tr(t, S_HEAD)) * .5
    dx, dy = h1[0], h1[1] - 1.5 * br + 5 * beat
    ac.front(M, body, [left, right], tr(t, S_HEAD) + .006 * br, (.45 * dx, .45 * dy), face, swing=lag, seed=4, scarf=.3, chest=(.55 * dx, .55 * dy))
    # bubbles
    ac.bubble(M, "carrot", tr(t, [(10.95, 0.0), (11.3, 1.0, "pop"), (16.6, 1.0), (16.75, 1.06), (16.9, 0.0, "in")]), t)
    ac.bubble(M, "playroom", tr(t, [(29.65, 0.0), (30.0, 1.0, "pop"), (33.2, 1.0), (33.3, 1.04)]) if t < 33.3 else 0, t)          # his mitten bursts it
    if 33.3 <= t < 33.7:
        ac.burst(M, (1270, 262), 196, (t - 33.3) / .4)


def part_of_sit(start):
    return lambda t, M: sit(t + start, M)


# ================================================================== first pictures: he sleeps, the camera stands still
SLEEP_LEN = 4.0


def asleep(t, M):
    wake(t - SLEEP_LEN, M)


# ================================================================== room view: blanket aside, hop, walk to the door
LAP_ROOM = [(640, 690), (645, 640), (670, 598), (716, 574), (764, 578), (802, 592), (846, 572), (900, 558), (950, 562), (990, 572), (1040, 584), (1110, 595), (1200, 610), (1130, 700), (1060, 815), (1035, 812), (990, 803), (920, 790), (850, 774), (760, 750), (672, 726)]
PILE = [(828, 588), (858, 560), (910, 568), (954, 550), (996, 578), (1002, 630), (998, 728), (970, 714), (936, 724), (904, 696), (870, 694), (836, 660)]
LAP_ROOM_FOLDS = [([(818, 594), (838, 640), (834, 684)], 2.8), ([(900, 578), (924, 622), (926, 668)], 3.0), ([(706, 688), (738, 676), (774, 682)], 2.6), ([(880, 726), (918, 712), (950, 718)], 2.6),
                  ([(660, 636), (684, 610), (720, 600)], 3.0), ([(972, 590), (984, 632), (976, 668)], 2.6), ([(750, 738), (756, 712), (746, 690)], 2.6)]
PILE_FOLDS = [([(866, 568), (876, 608), (866, 648)], 3.0), ([(922, 572), (932, 624), (920, 678)], 3.0), ([(966, 568), (974, 618), (966, 668)], 2.6)]
IN_BED, LAND = (752, 652), (985, 902)
SEAT_EDGE = glide.Spot(-1.62, .21, .40)     # he sits on the mattress, his feet hang down before the bed
ON_EDGE = SEAT_EDGE.at(0)
G_LAP, G_SEAT = Line(LAP_ROOM, LAP_TOP), Point(IN_BED, SEAT)
G_LAP_FOLDS = [(Line(a[0], b[0]), a[1], b[1]) for a, b in zip(LAP_ROOM_FOLDS, LAP_FOLDS)]
PULL, SWING, HOP = (1.18, 2.36), (2.75, 3.55), (4.4, 4.4 + 2 / 3)
LET_GO = 2.40                               # the mitten lets go of the heap
GO = 6.0833                                   # first step

# between the bricks to the door, in metres on the floor
WAY = Way("room", [props.floor_at("room", LAND[0], LAND[1] + 12), props.floor_at("room", 1154.5, 963), (.75, .05), (1.48, 1.30), (2.40, 3.02)], .66, (1154.5, 963))
GLIDE_OUT = .25                         # the camera glides back while he lowers his arm
BEGIN = 1.9                                  # then he turns to the blanket
OFF_LEN = BEGIN + GO + WAY.seconds + .15
S_EDGE = WAY.k * SEAT_EDGE.scale(0)         # as big as everywhere in this room
JUMP = Hop(ON_EDGE, LAND, *HOP, S_EDGE, WAY.size(WAY.at(0)), 500)


def look_out(t):
    return glide.LAST - min(glide.LAST, max(0, round((t - GLIDE_OUT) * RATE)))


# the heap again with as many points as the blanket in his lap, so that the one turns into the other
HEAP = [(836, 660), (829, 622), (828, 588), (840, 571), (858, 560), (884, 565), (910, 568), (932, 557), (954, 550), (978, 561), (996, 578), (1001, 604), (1002, 630), (1002, 680), (998, 728), (984, 723), (970, 714), (936, 724), (920, 712), (904, 696), (870, 694)]
HEAP_FOLDS = [([(852, 580), (862, 622), (854, 668)], 2.6), PILE_FOLDS[0], ([(892, 600), (900, 640), (896, 676)], 2.4), PILE_FOLDS[1], ([(842, 612), (848, 640), (846, 662)], 2.4), PILE_FOLDS[2], ([(944, 600), (952, 650), (946, 694)], 2.4)]


def push_aside(M, p):
    """The blanket is pushed together to the foot of the bed. p from 0 (on his lap) to 1 (a soft heap). Returns the point of its upper edge where the palm lies."""
    if p <= 0:
        ac.blanket(M, LAP_ROOM, LAP_ROOM_FOLDS, z=1.9)
        shape = LAP_ROOM
    else:
        shape = []
        for n, (a, b) in enumerate(zip(LAP_ROOM, HEAP)):
            q = ease((p - .55) / .45) if 10 <= n <= 14 else p          # what lies behind the foot of the bed comes last
            x, y = mix(a, b, q)
            if 2 <= n <= 6:
                y -= 26 * math.sin(math.pi * p) * (1 - abs(n - 4) / 4)          # it piles up before his palm
            shape.append((x, y))
        ac.blanket(M, shape, [mix(a, b, p) for a, b in zip([(list(f), w) for f, w in LAP_ROOM_FOLDS], [(list(f), w) for f, w in HEAP_FOLDS])], z=1.9)
    return mix(shape[3], shape[4], .5)


def off(t, M):
    t -= BEGIN
    if t < GO:
        leave_bed(t, M)
    else:
        ac.blanket(M, PILE, PILE_FOLDS, z=-.9)
        waddle(M, WAY, t - GO, begin=0.0)


def leave_bed(t, M):
    br = breath(t)
    pull = tr(t, [(PULL[0], 0.0), (PULL[1], 1.0)])
    sw = tr(t, [(SWING[0], 0.0), (SWING[1], 1.0)])
    fly = JUMP.fly(t)
    i = look_out(t + BEGIN)
    edge = None                                 # the camera is still on its way
    if i:
        k = i / glide.LAST
        ac.blanket(M, G_LAP.at(i), [(ln.at(i), mix(a, b, k)) for ln, a, b in G_LAP_FOLDS] + ([(LAP_LAST[0], LAP_LAST[1])] if i == glide.LAST else []))
    else:
        edge = push_aside(M, pull)
    # body
    if fly <= 0:
        base = mix(IN_BED, ON_EDGE, sw)
        base = (base[0], base[1] - 26 * math.sin(math.pi * sw))
        s = mix(.50, S_EDGE, sw)
        if i:
            base, s = G_SEAT.at(i), G_SEAT.size(i, .50, .64)
    else:
        base, s = JUMP.base(t), JUMP.size(t)
    a, b = HOP
    sq = JUMP.squash(t) - .004 * br
    lean = tr(t, [(0, 0.0), (.6, .05), (PULL[0], .05), (LET_GO, .13), (LET_GO + .55, .01), (SWING[0] + .3, -.09), (SWING[1], .0), (a - .5, .0), (a - .12, -.09), (a + .2, .10), (b, .02), (b + .3, 0.0)])
    body = Body(base, s, lean, sq)
    # arms
    left = dict(side="L", a=REST_L, where="mid0")
    right = dict(side="R", a=REST_R, where="mid0")
    if t < -.4:                                 # his arm is still up from the last part
        right["a"] = tr(t + BEGIN, [(.15, POINT_UP), (.75, SIDE_R, "in"), (1.30, REST_R, "out")])
    elif t < a:
        # he raises the mitten over the edge, lays the open palm on the blanket and pushes it away from him to the foot of the bed
        raised = body.held("R", (base[0] + 264 * s, base[1] - 348 * s), (.62, .78), -1, True)
        way = mix((.66, .75), (.86, .51), pull)
        push = body.held("R", (edge[0] + 4, edge[1] - 10), way, -1, True) if edge else raised
        back = tr(t, [(a - .5, 0.0), (a - .12, 10.0)])
        beside_l = body.held("L", (base[0] - 142 * s / .53, base[1] - 72 + back), (-.25, .97), 1)
        beside_r = body.held("R", (base[0] + 150 * s / .53, base[1] - 66 + back), (.25, .97), -1)
        left["a"] = tr(t, [(LET_GO + .3, REST_L), (SWING[0] + .6, beside_l)])          # he leans on it
        flat = tr(t, [(.60, 0.0), (1.10, 1.0), (LET_GO, 1.0), (LET_GO + .40, 0.0)])          # the back of the hand looks at us, the thumb is on top
        right["roll"] = mix(ps.natural("R", right["a"][4:]), 1.0, flat)
        right["a"] = tr(t, [(.36, REST_R), (.86, raised), (1.14, push), (LET_GO, push), (SWING[0] + .45, beside_r)])
        if .82 <= t < SWING[0]:             # above the blanket; later all of him is before it
            right["where"] = "over"
    else:
        left, right = JUMP.arms(t)
    # feet
    kick = 9 * math.sin((t - SWING[1]) * 6.5) * hump(t, SWING[1], a - .45)
    if fly > 0:                                 # the hanging feet come under him
        feet = JUMP.feet(t)
        feet = (*mix(((18, 34, .10), (-20, 42, .16)), feet[:2], ease(fly * 2.6)), feet[2])
    else:
        feet = ((18, mix(-30, 34 + kick, sw), .10), (-20, mix(-24, 42 - kick, sw), .16), 1)          # both lie there already before the blanket goes
    face = dict(eyes="shut" if shut(t, (-1.55, .10, 2.55, 3.95, b + .05, 5.65), .13) else "open",
                gaze=tr(t, [(-1.9, (1, -3)), (-1.4, (1, -3)), (-1.2, (10, -4)), (-.3, (10, -4)), (.2, (8, 9)), (1.9, (11, 8)), (2.6, (2, 6)), (3.6, (4, 9)), (4.1, (4, 9)), (4.5, (9, 4)), (5.0, (4, 6)), (5.3, (0, -2)), (5.75, (0, -2)), (5.95, (9, -2))]),
                brows=("calm", "up", tr(t, [(-1.3, 1.0), (-.6, 0.0), (4.0, 0.0), (4.5, 1.0), (5.1, 1.0), (5.6, .8)])), mouth="laugh" if a + .05 <= t < b + .45 or t < -1.3 else "smile", wide=tr(t, [(-1.6, 1.03), (-1.2, 1.0)]))
    head = tr(t, [(-1.7, -.12), (-1.0, .03), (0, .03), (.6, .08), (1.9, .13), (2.6, .0), (3.1, -.05), (3.6, .07), (4.2, .05), (4.4, -.04), (4.7, .08), (5.0, .05), (5.15, .09), (5.5, .03), (6.0, .05)]) + .006 * br
    dip = JUMP.dip(t) + tr(t, [(-1.7, -4.0), (-1.0, 0.0)])
    if sw > 0:
        ac.dent(M, *base, s, sw * max(0.0, 1 - 6 * fly))
    if fly > .15:
        gx, gy = mix((ON_EDGE[0] + 20, 800), (LAND[0], LAND[1] + 12), fly)
        ac.ground(M, gx, gy, s, 1 - .45 * math.sin(math.pi * fly))
    ac.front(M, body, [left, right], head, (3 * sw + tr(t, [(-1.7, 6.0), (-1.0, 0.0)]), dip), face, feet, (0, 1, 2, 3), swing=JUMP.swing(t),
             z=.2 if t < SWING[0] else 2.15, seed=15, zover=3.2, scarf=mix(.3, .5, ease(sw)))


# ================================================================== stairs, seen from behind
CLIMB_T, CLIMB_N = .72, 8.6            # seconds per step, number of steps
STAIRS_LEN = 5.6                       # he is gone behind the post by then


# ================================================================== the parts
def upstairs(t, M):
    if t / CLIMB_T < CLIMB_N:
        climb(M, t / CLIMB_T, TREAD, RAIL)


# ================================================================== the parts
def bed(t):
    return f"schlafzimmer/{glide.LAST:03d}"


CLOSER = (900, 440, 1.08)
# while the narrator asks what is peeping out there, we go and look; then back to him
PEEP = [(0, FULL), (1.6, FULL), (4.2, (690, 610, 1.55)), (6.6, (690, 610, 1.55)), (9.2, FULL)]
PARTS = {
    "schlaf": Part(SLEEP_LEN, asleep, bed, PEEP),
    "aufwachen": Part(WAKE_LEN, wake, bed, PEEP, SLEEP_LEN),
    "nase": Part(S_SHOCK, part_of_sit(0), bed, [(0, FULL), (2.6, FULL), (5.0, CLOSER), (8.75, CLOSER)]),
    "frage": Part(S_IDEA - S_SHOCK, part_of_sit(S_SHOCK), bed, [(0, CLOSER), (.4, CLOSER), (2.0, FULL)]),
    "idee": Part(SIT_LEN - S_IDEA, part_of_sit(S_IDEA), bed),
    "aufbruch": Part(OFF_LEN, off, lambda t: f"schlafzimmer/{look_out(t):03d}", under=lambda t: t >= BEGIN + HOP[0]),
    "treppe": Part(STAIRS_LEN, upstairs, lambda t: "treppe" if t / CLIMB_T < 4.3 else "treppe_zu"),
}
