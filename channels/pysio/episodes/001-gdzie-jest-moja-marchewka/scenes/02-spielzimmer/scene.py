"""Scene 02, the playroom (script beats 06 and 07): he comes up, calls, looks under the fire engine, thinks, and hurries to the bathroom.

Every part has one function draw(t, M); times inside a part start at 0. Moves he can do everywhere are in moves.py.
"""
import math

import numpy as np

import acting as ac
import poses as ps
import glide_playroom as gp
import props
import props_bubbles as pb
import props_playroom as pp
import speech
from acting import Body
from inkdraw import patch
from moves import BEFORE_R, SIDE_L, SIDE_R, STAND_L, STAND_R, THINK, WIDE_L, WIDE_R, Way, breath, hump, linger, mouth_at, nod, shut, waddle
from parts import FULL, RATE, Part
from timing import ease, mix, push, tr

mats = pp.mats
SIZE = .00166                               # his size: units of the drawing per pixel-per-metre, as in the bedroom
ENGINE, UNIT = (.36, .12), .00252           # where the middle of the fire engine stands; metres per unit
EVERY = (0, 1, 2, 3)
DINO = .345, .10                           # on the line of its wheels, in the middle between them (user: "besser alignen"); not before the engine
P1, P2, SEAT = (-1.18, .30), (-1.10, .10), (-1.0, .02)          # where he calls, where he lifts, where he sits (metres)

CLOSE_L, CLOSE_R = (126, 676, 134, 762, .10, .99), (644, 672, 636, 762, -.10, .99)          # close to the body; where="mid0"
CALL_L, CALL_R = (126, 632, 236, 500, .62, -.78), (650, 626, 590, 484, -.52, -.85)            # mittens round his mouth
KNEE_L, KNEE_R = (104, 668, 112, 772, .92, .39), (656, 660, 640, 778, -.30, .95)            # sitting; his right hand lies on his leg, thumb below
SLAP, RAISE_L = (716, 446, 652, 268, -.93, -.37), (96, 640, 52, 540, -.45, -.89)
TELL_L, TELL_R = (96, 664, 30, 590, -.66, -.75), (686, 664, 752, 588, .66, -.75)


def look(i):
    """The camera stands at picture i of its path."""
    pp.CAMS["now"] = props.VIEWS["now"] = gp.CAMS[i]


def run(t, start, a, b):
    """The camera glides from stop a to stop b, one picture of the path per picture of the film."""
    n = len(gp.RUN[a, b]) - 1
    return gp.along(a, b, round((t - start) * RATE) / n)


# ------------------------------------------------------------------ things he walks behind or lifts
def engine(M, lift=0.0, z=.10):
    x, y, k = pp.place("now", *ENGINE)
    with (S := ac.page("engineshadow", -.02)).move((0, 0), (x, y), scale=UNIT * k):
        f = 1 - min(.5, lift)
        patch(S, 90 * lift, -4, 350 * f, 34, M["ground"])
        patch(S, 120 * lift, -2, 300 * f, 20, M["ground"])
    P = ac.page("engine", z)
    with P.move((0, 0), (x, y), scale=UNIT * k):
        pp.fire_engine(P, M, lift, shadow=False)


def cube(M, z=.06):
    """The green block behind the engine."""
    pp.floor_toys(ac.page("cube", z), M, "now", lambda x, y: (x, y) == (1.52, 1.30))


def on_engine(at, lift=0.0):
    """Picture point of a spot on the engine, raised with it."""
    c, s = math.cos(lift), math.sin(lift)
    u, v = at[0] - pp.FRONT_WHEEL[0], at[1] - pp.FRONT_WHEEL[1]
    x, y, k = pp.place("now", *ENGINE)
    return x + (pp.FRONT_WHEEL[0] + u * c - v * s) * UNIT * k, y + (pp.FRONT_WHEEL[1] + u * s + v * c) * UNIT * k


def dino(M, blink=False, gaze=(3, 0), duck=1.0, z=.095):
    """He lives under the fire engine and is always there. duck: 1 he lies on his belly and looks out between the wheels, 0 he sits."""
    x, y, k = pp.place("now", *DINO)
    P = ac.page("dino", z)
    P.step = .00004                             # his whole drawing stays under the engine
    with P.move((116, 224), (x, y), scale=.00164 * k, flip=True):
        pp.dino(P, M, blink, gaze, duck)


# ================================================================== he arrives
look(0)


def way(points, step, time):
    w = Way("now", points, .3, (960, 900), step, time)
    w.k = SIZE
    return w


COME = way([(2.40, 3.00), (2.05, 2.40), (1.15, 1.80), (.10, 1.34), (-.80, .98), P1], .37, .43)
COME_LEN = COME.seconds + 1 / RATE
speech.effect("fx-step-1", "ankunft", *COME.landings()[::2])
speech.effect("fx-tup-1", "ankunft", *COME.landings()[1::2])


def come_view(t):
    return run(t, 1.0, "wide", "medium")


def come(t, M):
    look(come_view(t))
    engine(M, z=1.32)
    dino(M, shut(t, (4.4, 7.7), .17), z=1.315)
    cube(M, 1.25)
    waddle(M, COME, t, None, 0.0, gaze=[(0, (-9, 0)), (2.0, (-9, 0)), (2.5, (-2, -2)), (4.0, (-2, -2)), (4.6, (-8, 2)), (7.5, (-6, 3)), (9.0, (9, 5))], blinks=(1.6, 5.2, 8.6))


# ================================================================== he calls, lifts the engine, meets the dinosaur
STEP = (5.85, 6.95)                         # little steps to the engine
GRIP, OFF = (6.70, 7.50), (16.34, 17.00)    # his open hand goes under the rear end and comes back
CLOSER = .15                                # metres that he steps under it while he lifts
LIFT = [(7.70, 0.0), (9.10, .40), (9.75, .40), (10.95, .52), (14.80, .52), (16.10, .0, "in"), (16.18, .025, "out"), (16.30, 0.0, "in")]
DOWN = 14.75                                # the camera goes back up
LOOK_LEN = 21.6

R_ARM = [(0, STAND_R), (.45, CLOSE_R), (1.75, CLOSE_R), (2.20, WIDE_R, "in"), (2.44, SIDE_R, "lin"), (2.90, CALL_R, "out"), (5.00, CALL_R), (5.36, SIDE_R, "in"), (5.62, WIDE_R, "lin"), (6.10, CLOSE_R, "out")]
L_ARM = [(0, STAND_L), (.45, CLOSE_L), (1.75, CLOSE_L), (2.20, WIDE_L, "in"), (2.44, SIDE_L, "lin"), (2.90, CALL_L, "out"), (5.00, CALL_L), (5.36, SIDE_L, "in"), (5.62, WIDE_L, "lin"), (6.10, CLOSE_L, "out")]
LEAN = [(0, .03), (.4, 0.0), (2.4, 0.0), (2.6, -.04), (2.95, .10), (5.0, .10), (5.6, 0.0), (6.6, 0.0), (7.45, .34), (7.75, .34), (9.1, .12), (10.9, .10), (14.8, .10), (16.15, .34), (16.4, .34), (17.1, 0.0), (17.6, 0.0)]
SQ = [(0, 0.0), (2.35, 0.0), (2.6, .02), (2.9, -.015), (3.3, 0.0), (6.8, 0.0), (7.45, .13), (7.75, .13), (9.1, .0), (14.8, .01), (16.1, .13), (16.4, .13), (16.95, .0), (17.3, .04), (18.0, .04), (18.6, 0.0)]
HEAD = [(0, .06), (.8, .03), (1.3, .08), (2.3, .06), (2.6, -.05), (2.95, .03), (3.7, -.02), (4.3, .05), (5.0, .03), (5.5, .08), (6.8, .07), (7.45, .36), (9.0, .22), (11.0, .24), (12.6, .20), (12.9, .12), (13.6, .20), (14.2, .10), (14.7, .20), (15.9, .36), (16.4, .34), (16.95, .06),
        (17.10, -.10), (17.38, .08), (17.66, -.09), (17.94, .06), (18.3, -.04), (18.9, .06), (20.8, .09), (21.6, .08)]
SHIFT = [(0, (0, 0)), (2.6, (-4, -4)), (2.95, (14, 4)), (5.0, (14, 4)), (5.6, (0, 0)), (6.8, (2, 0)), (7.4, (14, 6)), (9.1, (10, 4)), (14.8, (10, 4)), (16.2, (14, 6)), (16.9, (0, 6)), (17.3, (-6, 15)), (18.2, (-6, 15)), (18.9, (2, 0)), (21.6, (2, 0))]
GAZE = [(0, (9, 5)), (.7, (9, 5)), (.85, (0, -2)), (1.2, (0, -2)), (1.35, (10, 5)), (2.3, (10, 5)), (2.6, (4, -7)), (3.6, (-8, -4)), (4.0, (-8, -4)), (4.2, (9, -5)), (5.0, (9, -5)), (5.4, (10, 6)), (7.4, (10, 9)), (9.0, (10, 11)), (12.4, (10, 11)), (12.65, (1, -1)), (13.4, (1, -1)), (13.7, (10, 10)), (14.1, (10, 10)), (14.3, (0, -1)),
        (14.7, (0, -1)), (15.0, (10, 9)), (16.6, (6, 9)), (18.2, (0, 8)), (18.7, (1, -2)), (21.6, (1, -2))]
WIDE = [(0, 1.04), (5.0, 1.0), (8.6, 1.0), (9.0, 1.14, "out"), (9.6, 1.08), (10.9, 1.14), (12.4, 1.06), (14.5, 1.0), (18.6, 1.04), (21.6, 1.02)]
BLINK = (.72, 2.42, 5.30, 6.75, 8.35, 12.05, 13.55, 15.40, 18.55, 20.10, 21.25)

TALK = []
TALK += speech.line(__file__, "06-2", 3.00, "suche")
TALK += speech.line(__file__, "06-4", 12.60, "suche")
speech.narrator("06-1", "ankunft", .70)
speech.narrator("06-3", "suche", 4.70)          # grandma sends him there
speech.narrator("07-1", "suche", 18.60)
speech.effect("fx-horn-1", "suche", 8.20)
speech.effect("fx-dino-1", "suche", 11.95)
speech.effect("fx-thud-1", "suche", 16.12)


def look_view(t):
    if t < 9.6:
        return run(t, 7.35, "medium", "low")
    if t < DOWN:
        return run(t, 9.60, "low", "under")
    return run(t, DOWN, "under", "medium")


def two_steps(t):
    """Small steps from P1 to P2: right foot, left foot, right foot. Returns floor point, places of the feet, how high they are, roll."""
    a, b = STEP
    x = min(1.0, max(0.0, (t - a) / (b - a)))
    at = mix(P1, P2, ease((x - .04) / .90))
    r = mix(P1, P2, tr(x, [(0, 0.0), (.32, .45), (.68, .45), (1.0, 1.0)]))
    l = mix(P1, P2, tr(x, [(.32, 0.0), (.68, 1.0)]))
    return at, l, r, hump(x, .32, .68), max(hump(x, 0.0, .32), hump(x, .68, 1.0)), hump(x, 0, .33) - hump(x, .33, .67) + hump(x, .67, 1)


def search(t, M):
    look(look_view(t))
    lift = tr(t, LIFT)
    engine(M, lift, z=2.35)                     # it stands before him, so his fingers are behind it
    cube(M)
    duck = tr(t, [(LIFT[0][0] + .55, 1.0), (LIFT[1][0] + .25, 0.0), (14.9, 0.0), (15.7, 1.0)])
    dino(M, shut(t, (2.1, 5.9, 11.55, 14.35, 19.3), .17), (3, -4 + 4 * duck), duck)
    br = breath(t)
    at, left_at, right_at, up_l, up_r, roll = two_steps(t)
    if t > STEP[1]:                             # two small steps under the engine, later two back
        gone = lambda *steps: CLOSER * .5 * sum(way_ * ease((t - a) / .30) for a, way_ in steps)
        at = (at[0] + CLOSER * tr(t, [(7.85, 0.0), (9.10, 1.0), (14.90, 1.0), (16.15, 0.0)]), at[1])
        r_steps, l_steps = ((8.12, 1), (8.66, 1), (14.98, -1), (15.50, -1)), ((8.40, 1), (8.92, 1), (15.24, -1), (15.76, -1))
        right_at, left_at = (right_at[0] + gone(*r_steps), right_at[1]), (left_at[0] + gone(*l_steps), left_at[1])
        up_r, up_l = [.7 * sum(hump(t, a, a + .30) for a, _ in st) for st in (r_steps, l_steps)]
    px, py, k = pp.place("now", *at)
    s = SIZE * k
    ac.ground(M, px, py, s)
    body = Body((px - 6 * s * roll, py - 18 * s), s, tr(t, LEAN) - .045 * roll, tr(t, SQ) - .004 * br)
    feet = []
    for (fx, fy), up, home in ((left_at, up_l, 18), (right_at, up_r, -6)):
        x, y, _ = pp.place("now", fx, fy)
        feet.append((home + (x - px) / s + 60 * body.lean * (body.lean > .05), (y - py) / s - 26 * up + (28 if home > 0 else -30) * max(0.0, body.lean) / .20, -body.lean))
    # arms
    left = dict(side="L", a=tr(t, L_ARM), where="mid0")
    right = dict(side="R", a=tr(t, R_ARM), where="mid0")
    if 2.44 <= t < 5.36:
        right.update(where="front")
        left.update(where="front")
    hold = tr(t, [(GRIP[0], 0.0), (GRIP[1], 1.0), (OFF[0], 1.0), (OFF[1], 0.0)])
    if hold:
        # he bends down and slides his open hand under the rear wheel; it stands on his palm like on a tray while he lifts it, the elbow hangs down.
        # Under the black wheel one sees the red mitten; before the red engine it would disappear
        up = min(1.0, lift / .40)
        x, y = on_engine(mix((-304, -4), (-266, 16), ease(min(1.0, up * 4))), lift)
        tilt = .30 * lift
        # the hand comes down in line with his arm; the elbow is bent to the same side all the time, else the arm folds through while he lifts
        flat, way = np.array((math.cos(tilt), math.sin(tilt))), mix((.88, .47), (math.cos(tilt), math.sin(tilt)), ease(up))
        x, y = np.array((x, y)) + 146 * s * (flat - way)
        there = body.held("R", (x, y), way, mix(.30, 1.0, ease(up)), True)
        right.update(a=mix(CLOSE_R, there, hold), tuck=ease(hold * 2))
    # face
    if t < 2.4:
        brows, still = ("calm", "up", tr(t, [(0, .9), (.8, .6), (1.3, .7)])), "smile" if t < 1.1 else "hmm"
    elif t < 5.3:
        brows, still = "up", "hmm"
    elif t < 8.75:
        brows, still = "calm", "hmm"
    elif t < 12.6:
        brows, still = "up", "hmm" if t < 11.2 else "smile"          # user: with an open mouth he looks "als würde er was sagen wollen"
    elif t < 16.7:
        brows, still = ("up", "worried", tr(t, [(12.6, .2), (14.2, .8)])), "hmm" if t < 14.4 else "worried"
    elif t < 18.6:
        brows, still = "worried", "worried"
    else:
        brows, still = ("worried", "up", tr(t, [(18.6, 0.0), (19.1, 1.0)])), "hmm"
    closed = shut(t, BLINK, .14) or 17.0 < t < 18.2
    beat = nod(t, TALK)
    dx, dy = tr(t, SHIFT)
    dy += 5 * beat - 1.5 * br
    face = dict(eyes="shut" if closed else "open", gaze=tr(t, GAZE), wide=tr(t, WIDE), brows=brows, mouth=mouth_at(t, TALK, still))
    lag = (tr(t - .12, HEAD) - tr(t, HEAD)) * .8
    ac.front(M, body, [left, right], tr(t, HEAD) + .006 * br, (.6 * dx, .6 * dy), face, tuple(feet), EVERY, z=1.2, seed=55, swing=lag + .6 * body.lean, scarf=.45, chest=(.4 * dx, .4 * dy))


# ================================================================== he sits down and thinks
SIT, UP = (.20, .62), (15.12, 15.68)         # UP: he springs to his feet, from push-off to landing (user: it was too sudden)
THINK_LEN = 16.40
POP, AHA = 9.45, 9.80
DUCK_L, DUCK_R = (106, 654, 62, 738, -.34, .94), (670, 652, 710, 736, .34, .94)          # he pushes off beside him
HOP_L, HOP_R = (90, 612, 0, 600, -.96, -.28), (694, 604, 780, 590, .96, -.28)            # in the air

SR = [(0, CLOSE_R), (.15, CLOSE_R), (.40, (690, 610, 742, 640, .75, .20)), (.90, KNEE_R), (1.25, KNEE_R), (1.55, BEFORE_R, "in"), (1.92, THINK, "out")]
TAPS = [2.15, 2.45, 2.75, 5.5, 5.8, 7.9]
SL = [(0, CLOSE_L), (.15, CLOSE_L), (.40, (92, 610, 34, 640, -.75, .20)), (.90, KNEE_L), (9.30, KNEE_L), (9.78, (98, 652, 88, 632, .10, -1)), (10.10, RAISE_L, "out"), (10.75, RAISE_L), (11.1, TELL_L), (14.35, TELL_L), (UP[0] - .14, DUCK_L), (UP[0] + .26, HOP_L, "out"), (UP[1] - .12, HOP_L), (UP[1] + .34, CLOSE_L), (THINK_LEN, CLOSE_L)]
SR2 = [(9.45, THINK), (9.65, (716, 520, 716, 372, -.40, -.92)), (9.86, SLAP, "in"), (10.65, SLAP), (11.05, TELL_R), (14.35, TELL_R), (UP[0] - .14, DUCK_R), (UP[0] + .26, HOP_R, "out"), (UP[1] - .12, HOP_R), (UP[1] + .34, CLOSE_R), (THINK_LEN, CLOSE_R)]
TALK2 = []
speech.narrator("07-2", "denkt", 4.25)
HUM = 1.15                                  # "Was hast du gestern gemacht?" "Hmmm... hm?"
TALK2 += speech.line(__file__, "07-5", HUM, "denkt")
speech.effect("fx-spring-1", "denkt", UP[0])
speech.effect("fx-hop-1", "denkt", UP[1])
speech.narrator("07-4", "denkt", UP[1] + .06)         # grandma agrees, he sets off
speech.effect("fx-dino-2", "suche", 16.75)       # the engine is down on it again, it grumbles
speech.effect("fx-sit-1", "denkt", SIT[1])
speech.effect("fx-pop-1", "denkt", 4.45)
speech.effect("fx-pop-2", "denkt", 6.90)
speech.effect("fx-slurp-1", "denkt", 6.15)
speech.effect("fx-burst-1", "denkt", POP)
speech.effect("fx-pop-3", "denkt", 10.65)
TALK2 += speech.line(__file__, "07-3", 10.00, "denkt")


def think_view(t):
    return run(t, 0.0, "medium", "think") if t < 5 else run(t, 14.70, "think", "medium")


def think(t, M):
    look(think_view(t))
    engine(M)
    dino(M, shut(t, (3.1, 8.6, 13.2), .17))
    cube(M)
    br = breath(t)
    k = tr(t, [(SIT[0], 0.0), (SIT[1], 1.0, "in"), (UP[0] - .02, 1.0), (UP[0] + .40, 0.0)])
    sq = tr(t, [(0, 0.0), (.18, -.03), (SIT[1], -.02), (SIT[1] + .14, .09, "out"), (SIT[1] + .36, -.02), (SIT[1] + .55, 0.0), (9.5, 0.0), (9.72, .05), (9.92, -.05, "out"), (10.2, .015), (10.4, 0.0), (14.45, 0.0), (UP[0] - .10, .13), (UP[0] + .10, -.08, "out"), (UP[1], -.04), (UP[1] + .15, .12, "out"), (UP[1] + .38, -.03), (UP[1] + .58, 0.0)])
    at = tr(t, [(.05, P2), (SIT[1], SEAT)])
    px, py, kk = pp.place("now", *at)
    s = SIZE * kk
    f = push((t - UP[0]) / (UP[1] - UP[0]))
    down, hop = 26 * s * hump(t, .05, SIT[1]), 4 * 105 * s * f * (1 - f)
    # arms
    if t < POP:
        a = tr(t, SR)
        tap = max((hump(t, b - .10, b + .12) for b in TAPS), default=0.0)
        a = (a[0], a[1], a[2] + 12 * tap, a[3] + 5 * tap, a[4], a[5])
    else:
        a = tr(t, SR2)
    right = dict(side="R", a=a, where="mid0")
    if 1.27 <= t < 9.60:
        right.update(where="front", tuck=tr(t, [(1.27, 0.0), (1.55, 1.0), (POP, 1.0), (9.60, 0.0)]))
    elif 9.60 <= t < 10.85:
        right.update(where="front")
    elif 10.85 <= t < 14.50:
        right.update(where="mid0")
    left = dict(side="L", a=tr(t, SL), where="mid" if .5 < t < 9.7 else "mid0")
    # face
    if t < 1.5:
        brows, still = "calm", "hmm"
    elif t < POP:
        brows, still = ("calm", "up", tr(t, [(1.5, 0.0), (2.0, .7)])), "hmm" if t < 4.6 else "smile"
    else:
        brows, still = "up", "hmm" if t < AHA - .05 else "oh" if t < 10.6 else "smile"
    closed = shut(t, (.30, 1.62, 3.55, 6.52, 9.52, 11.85, 13.70, UP[1] + .02), .14)
    gaze = tr(t, [(0, (1, 4)), (1.2, (1, 4)), (1.7, (0, -3)), (2.1, (9, -13)), (3.6, (9, -13)), (3.8, (-6, -12)), (4.2, (-6, -12)), (4.5, (9, -13)), (9.4, (9, -13)), (9.8, (3, -5)), (11.4, (1, -2)), (11.7, (9, -11)), (12.7, (9, -11)), (13.0, (1, -2)), (14.5, (1, -2)), (15.0, (8, -2))])
    head = tr(t, [(0, .08), (.4, -.03), (.75, .10), (1.3, .04), (2.0, .10), (2.7, -.01), (3.3, .11), (3.9, .03), (4.4, .07), (5.6, .04), (6.6, .08), (8.4, .03), (9.4, .06), (9.65, .10), (9.86, -.10, "pop"), (10.7, -.05), (11.4, .06), (12.4, .02), (13.4, .07), (14.4, .03), (UP[0] - .08, .11), (UP[0] + .20, -.06), (UP[1], -.03), (UP[1] + .18, .11), (UP[1] + .45, .03), (THINK_LEN, .06)]) + .006 * br
    shift = tr(t, [(0, (0, 0)), (.60, (0, -4)), (.76, (0, 12), "out"), (1.05, (2, 0)), (9.4, (2, 0)), (9.68, (2, 9)), (9.86, (2, -12), "out"), (10.3, (2, -5)), (UP[0] - .30, (0, 0)), (UP[0] - .08, (0, 9)), (UP[0] + .20, (0, -8)), (UP[1], (0, -4)), (UP[1] + .17, (0, 13), "out"), (UP[1] + .48, (0, 0)), (THINK_LEN, (0, 0))])
    beat = nod(t, TALK2)
    dx, dy = shift[0], shift[1] - 1.5 * br + 5 * beat
    face = dict(eyes="shut" if closed else "open", gaze=gaze, wide=tr(t, [(0, 1.0), (9.7, 1.0), (9.86, 1.18, "out"), (10.6, 1.10), (12.0, 1.03)]), brows=brows, mouth=mouth_at(t, TALK2, still))
    lean = tr(t, [(0, 0.0), (.3, .05), (.7, -.03), (1.1, 0.0), (14.5, 0.0), (UP[0] - .10, .07), (UP[0] + .18, -.03), (UP[1], 0.0), (UP[1] + .18, .04), (UP[1] + .50, 0.0)]) + .012 * math.sin(t * .9) * ease((t - 1.5) / 1) * ease((14 - t) / 1)
    pb.seated(M, px, py - down, s, k, [left, right], head, (.55 * dx, .55 * dy), face, (.45 * dx, .45 * dy), lean, sq, tr(t - .1, [(0, 0.0), (.4, .10), (.8, -.06), (1.2, 0.0), (9.7, 0.0), (9.9, .12), (10.3, -.04), (10.6, 0.0), (UP[0], 0.0), (UP[0] + .22, .14), (UP[1] + .02, -.08), (UP[1] + .26, .06), (UP[1] + .55, 0.0)]), hop=hop)
    # what he thinks of
    pb.cloud(M, tr(t, [(2.60, 0.0), (2.95, 1.0, "pop"), (4.35, 1.0), (4.47, 0.0, "in")]), t, 132, 96, None, (1100, 236), (905, 372))
    pb.cloud(M, tr(t, [(4.45, 0.0), (4.85, 1.0, "pop"), (6.75, 1.0), (6.90, 0.0, "in")]) if t < 6.9 else 0, t, 330, 262, pb.juice)
    pb.cloud(M, tr(t, [(6.88, 0.0), (7.25, 1.0, "pop"), (POP - .12, 1.0), (POP, 1.05)]) if t < POP else 0, t, 330, 262, pb.potty)
    if POP <= t < POP + .4:
        ac.burst(M, pb.BUBBLE, 262, (t - POP) / .4)
    pb.cloud(M, tr(t, [(10.65, 0.0), (11.0, 1.0, "pop"), (14.35, 1.0), (14.55, 0.0, "in")]), t, 330, 262, pb.bath)


# ================================================================== off to the bathroom
look(gp.STOP["medium"])
GO = way([SEAT, (-.86, .62), (-.10, 1.30), (1.05, 1.78), (2.05, 2.42), (2.44, 3.06)], .39, .32)
TURN = 0.0, .32, .46                        # he turns away from us without haste
GO_LEN = GO.seconds + TURN[2]
AWAY = GO.landings(0.0, lambda t: linger(t, *TURN))
speech.effect("fx-step-2", "los", *AWAY[::2])
speech.effect("fx-tup-2", "los", *AWAY[1::2])


def leave(t, M):
    look(gp.STOP["medium"])
    engine(M, z=1.32)
    dino(M, z=1.315)
    cube(M, 1.25)
    waddle(M, GO, linger(t, *TURN), seed=17, gaze=[(0, (8, -2)), (3, (10, -3))], blinks=())


# ================================================================== the parts
def spiel(f):
    return lambda t: f"spielzimmer/{f(t):03d}"


PARTS = {
    "ankunft": Part(COME_LEN, come, spiel(come_view)),
    "suche": Part(LOOK_LEN, search, spiel(look_view)),
    "denkt": Part(THINK_LEN, think, spiel(think_view)),
    "los": Part(GO_LEN, leave, spiel(lambda t: gp.STOP["medium"])),
}
