"""Scene 03, the bathroom (script beat 08): he hurries in, calls, lifts the striped mat, finds the duck, remembers his bed.

Every part has one function draw(t, M); times inside a part start at 0. Moves he can do everywhere are in moves.py.
"""
import math

import numpy as np

import acting as ac
import poses as ps
import props
import props_bathroom as pb
import props_bubbles as dreams
import props_playroom as pp
import speech
from acting import Body
from inkdraw import patch, wash
from moves import BEFORE_R, POINT_UP, SIDE_L, SIDE_R, STAND_L, STAND_R, THINK, WIDE_L, WIDE_R, Way, breath, hump, linger, mouth_at, nod, shut, waddle
from parts import FULL, RATE, Part
from timing import ease, later, mix, tr



def mats(M):
    pb.mats(M)
    M["fir_"] = wash("fir_", "#5E9A72", [(6, "#3F7655", .7)], .06, "#8FBF97")
    return M


SIZE = .00166
EVERY = (0, 1, 2, 3)
HERE = (-.72, .24)                          # where he stands, metres
CLOSE_L, CLOSE_R = (126, 676, 134, 762, .10, .99), (644, 672, 636, 762, -.10, .99)
CALL_L, CALL_R = (126, 632, 236, 500, .62, -.78), (650, 626, 590, 484, -.52, -.85)
SHRUG_L, SHRUG_R = (92, 660, 26, 584, -.62, -.78), (690, 660, 756, 582, .62, -.78)
pp.CAMS["now"] = props.VIEWS["now"] = pp.CAMS["bath"]


def way(points, step, time):
    w = Way("now", points, .3, (960, 900), step, time)
    w.k = SIZE
    return w


def drip(t, M):
    """The tap drips: slowly it swells, then it falls. One drop in 2.6 seconds."""
    x = t % 2.6
    if x < 2.35:
        pb.dripping(M, "now", x / 1.9 if x < 1.9 else 1 + (x - 1.9) / .45)


# ================================================================== he hurries in from the hallway (behind us)
COME = way([(-2.25, -1.12), (-1.75, -.72), (-1.20, -.26), HERE], .37, .40)
TURN = 1.90, 2.36, .52                      # he turns to us without haste
COME_LEN = COME.seconds + TURN[2] + 1 / RATE
STEPS = COME.landings(0.0, lambda t: linger(t, *TURN))
speech.effect("fx-step-1", "herein", *STEPS[::2])
speech.effect("fx-tup-1", "herein", *STEPS[1::2])


def come(t, M):
    drip(t, M)
    pb.bath_mat(ac.page("mat", -.4), M, "now")
    waddle(M, COME, linger(t, *TURN), None, 0.0, gaze=[(0, (9, -3)), (3.0, (9, -3)), (3.6, (-4, -6)), (4.6, (-4, -6)), (5.4, (9, -4))], blinks=(2.2, 5.0))


# ================================================================== calls, lifts the mat, "Kwa!", new idea
LEN = 17.35
WIGGLE = (4.35, 5.05)                       # something moves under the mat
GRIP, OFF = (5.55, 6.15), (12.05, 12.50)
LIFT = [(6.00, 0.0), (6.35, 0.0), (7.45, 1.0, "out"), (11.00, 1.0), (11.90, 0.0, "in"), (12.20, 0.0)]
KWA = (7.85, 8.30)
speech.effect("fx-squeak-1", "matte", KWA[0])
speech.effect("fx-pop-1", "matte", 14.30 + 5.40)
speech.effect("fx-fwip-1", "matte", GRIP[1])
speech.effect("fx-wiggle-1", "matte", WIGGLE[0])
speech.effect("fx-burst-1", "matte", 16.95 + 5.40)
R_ARM = [(0, STAND_R), (.45, CLOSE_R), (.84, WIDE_R, "in"), (1.08, SIDE_R, "lin"), (1.52, CALL_R, "out"), (3.65, CALL_R), (4.00, SIDE_R, "in"), (4.26, WIDE_R, "lin"), (4.72, CLOSE_R, "out"), (12.50, CLOSE_R), (12.82, BEFORE_R, "in"), (13.20, THINK, "out"), (15.30, THINK), (15.52, (690, 640, 640, 560, -.10, -.99), "in"), (15.80, POINT_UP, "pop"), (16.95, POINT_UP), (17.35, STAND_R)]
L_ARM = [(0, STAND_L), (.45, CLOSE_L), (.84, WIDE_L, "in"), (1.08, SIDE_L, "lin"), (1.52, CALL_L, "out"), (3.65, CALL_L), (4.00, SIDE_L, "in"), (4.26, WIDE_L, "lin"), (4.72, CLOSE_L, "out"), (9.48, CLOSE_L), (9.86, SIDE_L, "in"), (10.22, SHRUG_L, "out"), (10.60, SHRUG_L), (11.00, CLOSE_L), (16.9, CLOSE_L), (17.35, STAND_L)]
LEAN = [(0, .03), (.4, 0.0), (1.05, -.04), (1.45, .09), (3.6, .09), (4.1, 0.0), (4.5, -.04), (5.2, .03), (6.1, .40), (6.35, .40), (7.4, .12), (9.6, .11), (10.05, .07), (10.7, .10), (11.9, .40), (12.6, 0.0), (17.35, 0.0)]
SQ = [(0, 0.0), (4.35, 0.0), (4.5, -.03, "out"), (4.8, 0.0), (5.3, 0.0), (6.1, .13), (7.4, .05), (9.6, .05), (10.0, .0), (10.8, .05), (11.9, .13), (12.55, -.01), (12.8, 0.0), (15.3, 0.0), (15.5, .04), (15.75, -.035, "out"), (16.0, .01), (16.2, 0.0)]
HEAD = [(0, .05), (.6, -.03), (1.05, -.05), (1.45, .03), (2.2, -.03), (2.9, .05), (3.6, .03), (4.2, .10), (4.5, -.02, "out"), (5.2, .12), (6.1, .34), (7.4, .30), (7.85, .33), (8.0, .24, "out"), (8.6, .30), (9.1, .22), (9.9, .20), (10.1, .06), (10.7, .14), (11.8, .32), (12.6, .02), (13.1, .07), (14.4, .03), (15.4, .08), (15.8, -.10, "pop"), (17.35, .02)]
SHIFT = [(0, (0, 0)), (1.05, (-4, -4)), (1.45, (12, 4)), (3.6, (12, 4)), (4.2, (4, 4)), (4.5, (-2, -8), "out"), (5.2, (6, 2)), (6.1, (24, 12)), (7.4, (20, 6)), (11.8, (24, 12)), (12.6, (0, 0)), (15.35, (2, 0)), (15.5, (2, 8)), (15.75, (6, -10), "out"), (16.1, (4, -3)), (17.35, (0, 0))]
GAZE = [(0, (-6, -6)), (.45, (-6, -6)), (.65, (9, -6)), (1.0, (9, -6)), (1.4, (5, -8)), (2.4, (-8, -5)), (2.7, (-8, -5)), (2.9, (9, -5)), (3.6, (9, -5)), (4.0, (8, 9)), (6.1, (9, 11)), (7.4, (9, 11)), (8.35, (9, 11)), (8.6, (1, -1)), (9.4, (1, -1)), (9.55, (8, 10)), (9.95, (8, 10)), (10.15, (0, -2)), (10.7, (0, -2)), (11.0, (9, 11)),
        (12.2, (8, 10)), (12.7, (1, -2)), (13.0, (9, -13)), (14.6, (9, -13)), (14.8, (0, -2)), (15.3, (0, -2)), (15.5, (9, -12)), (15.9, (2, -3)), (16.9, (2, -3)), (17.2, (10, 0))]
WIDE = [(0, 1.04), (4.35, 1.0), (4.5, 1.16, "out"), (5.2, 1.06), (7.0, 1.04), (7.4, 1.14), (8.4, 1.08), (9.2, 1.0), (15.5, 1.0), (15.8, 1.10), (17.35, 1.03)]
BLINK = (.52, 2.62, 3.95, 5.35, 6.75, 8.45, 9.45, 10.75, 12.60, 13.85, 14.70, 16.65)

# While grandma gives him the hint he stands there thinking and looks at us; all that follows comes later.
HINT, WAIT = 13.22, 5.40
R_ARM, L_ARM, LEAN, SQ, HEAD, SHIFT, GAZE, WIDE, BLINK = [later(q, HINT, WAIT) for q in (R_ARM, L_ARM, LEAN, SQ, HEAD, SHIFT, GAZE, WIDE, BLINK)]
GAZE = sorted(GAZE + [(13.50, (0, -2)), (18.30, (0, -2)), (18.55, (9, -13))])
HEAD = sorted(HEAD + [(14.0, .02), (14.9, .09), (15.8, .03), (16.9, .10), (17.9, .04)])
BLINK = (*BLINK, 14.60, 17.10)
LEN += WAIT

TALK = []
speech.narrator("08-2", "matte", 3.60)          # it moves under the mat
TALK += speech.line(__file__, "08-1", 1.55, "matte")
TALK += speech.line(__file__, "08-3", 8.65, "matte")
speech.narrator("08-4", "matte", 12.75)
TALK += speech.line(__file__, "08-5", 16.35, "matte")


def lift_of(t):
    return tr(t, LIFT)


def mat_and_duck(t, M):
    h = lift_of(t)
    x = 0.0
    if WIGGLE[0] < t < WIGGLE[1]:
        x = math.sin((t - WIGGLE[0]) * 22) * hump(t, *WIGGLE)
    pb.bath_mat(ac.page("mat", -.4), M, "now", h, 1 + .28 * x, ac.page("mat over", -.1))
    if h > .03:                                 # it sits there all the time, the mat covers it
        px, py, k = pp.place("now", *pb.mat_point(pb.DUCK_AT, .26, 0, 0)[:2])
        say = hump(t, *KWA)
        hop = 14 * abs(math.sin((t - KWA[0]) * 14)) * say
        P = ac.page("duck", -.2)
        patch(P, px, py, 92 * .0017 * k, 15 * .0017 * k, M["ground"])
        with P.move((0, 0), (px, py - hop), scale=.0017 * k):
            pb.duck(P, M, shut(t, (7.62, 8.95, 10.35), .13), say, (-2 if t > 7.5 else 0, -4), -.10 + .16 * say)


def search(t, M):
    drip(t + COME_LEN, M)
    mat_and_duck(t, M)
    h = lift_of(t)
    br = breath(t)
    px, py, k = pp.place("now", *HERE)
    s = SIZE * k
    ac.ground(M, px, py, s)
    lean = tr(t, LEAN)
    body = Body((px + 30 * s * lean, py - 18 * s), s, lean, tr(t, SQ) - .004 * br)
    feet = ((18 + 34 * lean, 28 * max(0, lean) / .20, -lean), (-6 + 10 * lean, -30 * max(0, lean) / .20, -lean))
    left = dict(side="L", a=tr(t, L_ARM), where="mid0")
    right = dict(side="R", a=tr(t, R_ARM), where="mid0")
    if 1.08 <= t < 4.00:
        left.update(where="front")
        right.update(where="front")
    if 12.52 <= t < 15.52 + WAIT:
        right.update(where="front", tuck=tr(t, [(12.52, 0.0), (12.82, 1.0), (15.30 + WAIT, 1.0), (15.50 + WAIT, 0.0)]))
    hold = tr(t, [(GRIP[0], 0.0), (GRIP[1], 1.0), (OFF[0], 1.0), (OFF[1], 0.0)])
    if hold:
        # his open hand slides under the edge and turns the mat up; it leans on his palm
        x, y, _ = pp.place("now", *pb.mat_point(.05, .40, h, 0))
        way_ = mix((.80, .60), (.76, -.65), ease(h))
        there = body.held("R", (x - 146 * s * way_[0], y - 146 * s * way_[1]), way_, mix(.30, 1.0, ease(h * 1.3)), True)
        right.update(a=mix(CLOSE_R, there, hold), where="front" if t > GRIP[0] + .2 and t < OFF[1] - .15 else "mid0", tuck=ease(hold * 2))
    # face
    if t < 4.35:
        brows, still = "up", "smile" if t < 1.1 else "hmm"
    elif t < 7.2:
        brows, still = ("up", "calm", tr(t, [(5.2, 0.0), (5.9, .7)])), "hmm"
    elif t < 8.6:
        brows, still = "up", "smile"
    elif t < 12.4:
        brows, still = ("up", "calm", .4), "smile"
    elif t < 15.4 + WAIT:
        brows, still = ("calm", "up", .7), "hmm"
    else:
        brows, still = "up", "smile"
    beat = nod(t, TALK)
    dx, dy = tr(t, SHIFT)
    dy += 5 * beat - 1.5 * br
    face = dict(eyes="shut" if shut(t, BLINK, .14) else "open", gaze=tr(t, GAZE), wide=tr(t, WIDE), brows=brows, mouth=mouth_at(t, TALK, still))
    lag = (tr(t - .12, HEAD) - tr(t, HEAD)) * .8
    ac.front(M, body, [left, right], tr(t, HEAD) + .006 * br, (.6 * dx, .6 * dy), face, feet, EVERY, z=1.2, seed=65, swing=lag + .6 * lean, scarf=.45, chest=(.4 * dx, .4 * dy))
    pop = 16.95 + WAIT
    dreams.cloud(M, tr(t, [(14.30 + WAIT, 0.0), (14.70 + WAIT, 1.0, "pop"), (pop - .1, 1.0), (pop, 1.05)]) if t < pop else 0, t, 322, 246, bedroom, CLOUD, (900, 420))
    if pop <= t < pop + .4:
        ac.burst(M, CLOUD, 240, (t - pop) / .4)


CLOUD = (1330, 300)


def bedroom(P, M, t):
    dreams.bedroom(P, M, (CLOUD[0], CLOUD[1] + 2), 1.56)


# ================================================================== and off to his bed
GO = way([HERE, (-.10, -.38), (.90, -.78), (1.90, -1.12), (2.75, -1.45)], .37, .32)
GO_LEN = GO.seconds
speech.effect("fx-step-2", "los", *GO.landings()[::2])
speech.effect("fx-tup-2", "los", *GO.landings()[1::2])


def leave(t, M):
    drip(t + COME_LEN + LEN, M)
    pb.bath_mat(ac.page("mat", -.4), M, "now")
    waddle(M, GO, t, seed=67, gaze=[(0, (10, 0)), (3, (10, -2))], blinks=(3.2,), mouth="smile")


# ================================================================== the tap, very quiet: every drop that falls, see drip()
def falls(begin, long):
    """When a drop falls in the part that begins at second `begin`."""
    return [round(x - begin, 3) for x in (2.35 + 2.6 * k for k in range(20)) if begin <= x < begin + long]


speech.effect("fx-drip-1", "herein", *falls(0, COME_LEN))
speech.effect("fx-drip-2", "matte", *falls(COME_LEN, LEN))
speech.effect("fx-drip-3", "los", *falls(COME_LEN + LEN, GO_LEN))


# ================================================================== the parts
def bath(t):
    return "badezimmer"


NEAR = (850, 700, 1.32)
PARTS = {
    "herein": Part(COME_LEN, come, bath),
    "matte": Part(LEN, search, bath, [(0, FULL), (5.9, FULL), (7.5, NEAR), (10.7, NEAR), (12.6, FULL)]),
    "los": Part(GO_LEN, leave, bath),
}
