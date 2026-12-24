"""Scene 04, back in the bedroom (script beats 10 and 11): he comes up the stairs, hops on his bed, lifts the pillow, finds the carrot, puts it on, waves.

Every part has one function draw(t, M); times inside a part start at 0. Moves he can do everywhere are in moves.py.
"""
import math

import bpy
import numpy as np

import acting as ac
import glide
import inkdraw as d
import poses as ps
import props
import rooms
import speech
from acting import Body
from glide import Point, Spot
from inkdraw import patch
from moves import BEFORE_R, FLY_L, FLY_R, OUT_L, OUT_R, NOSE, RAIL, SIDE_L, SIDE_R, STAND_L, STAND_R, TREAD, Way, breath, climb, hump, mouth_at, nod, shut, waddle
from parts import FULL, RATE, Part
from timing import ease, mix, tr

EVERY = (0, 1, 2, 3)


def mats(M):
    M["sunglow"] = d.blob("sunglow", "#FFE48A", .62, .85)
    M["gold"] = d.wash("gold", "#FFD75A", [(5, "#F2B233", .7)], .04, "#FFF0B0")
    return M


# ================================================================== the bed as he left it (from scene 01), in both views
LAP_ROOM = [(640, 690), (645, 640), (670, 598), (716, 574), (764, 578), (802, 592), (846, 572), (900, 558), (950, 562), (990, 572), (1040, 584), (1110, 595), (1200, 610), (1130, 700), (1060, 815), (1035, 812), (990, 803), (920, 790), (850, 774), (760, 750), (672, 726)]
LAP_BED = [(676, 800), (680, 742), (716, 700), (776, 676), (836, 690), (884, 712), (940, 684), (1010, 664), (1086, 678), (1180, 692), (1262, 706)]
PILE = [(828, 588), (858, 560), (910, 568), (954, 550), (996, 578), (1002, 630), (998, 728), (970, 714), (936, 724), (904, 696), (870, 694), (836, 660)]
PILE_FOLDS = [([(866, 568), (876, 608), (866, 648)], 3.0), ([(922, 572), (932, 624), (920, 678)], 3.0), ([(966, 568), (974, 618), (966, 668)], 2.6)]
# The pushed-back blanket is one soft heap: while the camera glides it grows as a whole and never changes its shape.
PILE_FOOT = Spot(-1.2357, -.0373, .40)      # there it lies on the mattress; in the wide view that is (915, 700)


def pile(M, i, z=1.0):
    (x, y), k = PILE_FOOT.at(i), PILE_FOOT.scale(i) / PILE_FOOT.scale(0)
    move = lambda points: [(x + k * (a - 915), y + k * (b - 700)) for a, b in points]
    ac.blanket(M, move(PILE), [(move(f), w * k ** .5) for f, w in PILE_FOLDS], z=z)


# ================================================================== up the stairs from the bathroom
CLIMB_T, CLIMB_N = .50, 6.8                 # he is in a hurry
STAIRS_LEN = 3.5


def upstairs(t, M):
    climb(M, .15 + t / CLIMB_T, TREAD, RAIL, seed=74)


# ================================================================== he comes back
LAND = (878, 922)                           # he stands with his back to the bed
SEAT = Spot(-1.50, .20, .40)                # he sits on the edge of the mattress, his feet hang down before the bed
HAND_L, HAND_R = Spot(-1.94, .20, .63), Spot(-1.06, .20, .63)          # his wrists while the mittens lean on the mattress beside him
EDGE = SEAT.at(glide.LAST)
WAY = Way("room", [(2.40, 3.02), (1.48, 1.30), (.75, .05), props.floor_at("room", 1154.5, 963), props.floor_at("room", LAND[0], LAND[1] + 12)], .66, (1154.5, 963), .40, .36)
BACK_LEN = WAY.seconds + 1 / RATE


def come(t, M):
    pile(M, 0, -.9)
    waddle(M, WAY, t, None, 0.0, gaze=[(0, (-8, 3)), (6.0, (-8, 3)), (7.0, (-6, 0)), (9.5, (-6, -3)), (12, (-9, -6))], blinks=(3.2, 8.4), seed=75, mouth="hmm")


# ================================================================== up on the bed, the camera goes with him
JUMP = (1.10, 1.62)
GLIDE = 2.30                                # the camera waits until he sits
UP_LEN = GLIDE + glide.LAST / RATE + .10
S_LAND, S_BED = WAY.size(WAY.at(WAY.steps)), WAY.k * SEAT.scale(glide.LAST)          # as big as everywhere in this room
SIT_L = Body(EDGE, S_BED).held("L", HAND_L.at(glide.LAST), (-.16, .99), 1, True)          # hands on the edge of the bed
SIT_R = Body(EDGE, S_BED).held("R", HAND_R.at(glide.LAST), (.16, .99), -1, True)


def up_view(t):
    return min(glide.LAST, max(0, round((t - GLIDE) * RATE)))


def sit_feet(t, lean=0.0):
    kick = 7 * math.sin(t * 3.1)
    return (18, 34 + kick + 150 * lean, .10 - .6 * lean), (-20, 42 - kick - 150 * lean, .16 - .6 * lean), 1          # they hang down, also when he leans over


def hop_up(t, M):
    """With his back to the bed he leans his hands on the mattress, hops up backwards, lands on his bottom and bobs a little."""
    i = up_view(t)
    pile(M, i, -.46)
    a, b = JUMP
    f = min(1.0, max(0.0, (t - a) / (b - a)))
    seat, s_seat = SEAT.at(i), WAY.k * SEAT.scale(i)
    sq = tr(t, [(0, 0.0), (.50, 0.0), (a - .12, .15), (a + .10, -.08, "out"), (b, -.05), (b + .15, .13, "out"), (b + .34, -.05), (b + .50, .06), (b + .70, -.01), (b + .85, 0.0)])
    if f < 1:
        x, y = mix(LAND, seat, f)
        base, s = (x, y - 250 * f * (1 - f)), mix(S_LAND, s_seat, f)
        ac.ground(M, LAND[0] - 30 * f, LAND[1] + 12, s, 1 - .75 * f)
    else:                                       # the mattress swings after him
        base, s = (seat[0], seat[1] + 9 * hump(t, b, b + .22) - 20 * hump(t, b + .18, b + .46)), s_seat
        ac.dent(M, *seat, s, ease((t - b) / .1))
    lean = tr(t, [(0, .0), (.35, 0.0), (a - .12, .13), (a + .14, .02), (b, -.10), (b + .16, .05), (b + .45, -.02), (b + .8, 0.0)])
    body = Body(base, s, lean, sq)
    # the mittens lean on the mattress from before the hop until he sits: he pushes himself up on them
    k = tr(t, [(.30, 0.0), (.78, 1.0)])
    l = mix(STAND_L, body.held("L", HAND_L.at(i), (-.16, .99), 1, True), k)
    r = mix(STAND_R, body.held("R", HAND_R.at(i), (.16, .99), -1, True), k)
    where = "back" if t < b else "mid0"
    head = tr(t, [(0, .05), (.40, -.06), (a - .1, .12), (a + .2, -.06), (b + .18, .12), (b + .40, -.04), (b + .8, .03), (UP_LEN, .04)])
    side = tr(t, [(0, 0.0), (.34, -.55), (a - .25, -.45), (a + .05, 0.0)])                 # he looks round where the bed is
    # the feet: they leave the floor, swing up when he lands and hang down
    fl, fr, _ = sit_feet(t)
    up = tr(t, [(a, 0.0), (b, 30.0), (b + .16, 74.0, "out"), (b + .50, -8.0), (b + .75, 0.0)])
    go = ease(f * 1.5)
    ft = [tuple(mix(q, p, go)) for q, p in (((18, 0, 0), fl), ((-6, 0, 0), fr))]
    ft = [(x, y - up * w, r_ + .10 * up / 74) for (x, y, r_), w in zip(ft, (1.0, .85))]
    if f > .3:
        ft = (*ft, min(1.0, max(.01, (f - .3) / .6)))
    face = dict(eyes="shut" if shut(t, (a - .22, b + .06, 3.4), .13) else "open", gaze=tr(t, [(0, (0, -2)), (.30, (-8, 2)), (a - .3, (-8, 4)), (a, (0, 5)), (b + .4, (0, 6)), (3.0, (0, 6)), (3.4, (3, 8))]),
                brows=("calm", "up", tr(t, [(0, .8), (a, 1.0), (b + .5, .3)])), mouth="oh" if a < t < b + .2 else "hmm")
    ac.front(M, body, [dict(side="L", a=l, where=where), dict(side="R", a=r, where=where)], head, (0, 10 * hump(t, b + .02, b + .4)), face, tuple(ft), EVERY, z=2.15, seed=76, swing=.10 * hump(t, a, b + .3), turn=side)


# ================================================================== "it must be here!", the pillow, the carrot, boop!
LEN = 20.4
TAKE, LET, SEEN = (5.80, 6.45), 6.78, 7.75          # the palm goes under the edge of the pillow, knocks it up from below, he sees the carrot
LANDS = LET + .78                           # it flies behind him to the foot of the bed
GRAB, HOLD, HUG, PUT, SHOW, BOOP = 11.10, 11.95, 12.50, 14.35, 14.95, 15.75
CARROT_AT, CARROT_S = (552, 683), .71
PLOP, TUFT_DOWN, TUFT_AT = PUT + .04, PUT + .80, (610, 690)          # he pops the green off, it lands on the bed: only the bare carrot goes into his face
BIG = .84                                   # nearer to us in his mittens

# The pillow is the painted one of the room picture, cut out: a real pillow that he takes with both hands and carries about.
EDGE_L, EDGE_R = np.array((700.0, 700.0)), np.array((860.0, 620.0))          # on its long side near to us: there his hands go under it
MIDDLE, INTO = (EDGE_L + EDGE_R) / 2, np.array((-.447, -.894))               # between them; from there into the pillow
FLAT = -math.atan2(80, 160)                 # how this side runs while the pillow lies there
_x, _y = np.meshgrid(np.linspace(500, 916, 27), np.linspace(478, 732, 17))
CELLS = np.stack([_x.ravel(), _y.ravel()], -1), [(r * 27 + c, r * 27 + c + 1, (r + 1) * 27 + c + 1, (r + 1) * 27 + c) for r in range(16) for c in range(26)]


def cushion_at(t, body):
    """Where the pillow is: middle of the side he holds, how much it is turned, how thick it is (1: as it lies there), how far its other side lags behind."""
    P = ac.page("x", 0)
    with body.on(P):
        lap = (P.T @ (384, 742, 1.0))[:2]                   # before his belly
        away = (P.T @ (560, 650, 1.0))[:2]
    lies, home = tuple(MIDDLE), (1350, 726)
    turn = -FLAT
    up = tr(t, [(TAKE[1], 0.0), (LET, 1.0, "in")])
    if t < LET:                                 # its near edge goes up on his palm
        at, rot = (lies[0] + 6 * up, lies[1] - 64 * up), -.30 * up
        thick, lag = 1 + .05 * up, -.04 * up
    else:                                       # it turns over once in the air, behind his back, and plumps down on the blanket
        k = (t - LET) / (LANDS - LET)
        x, y = mix((lies[0] + 6, lies[1] - 64), home, min(1.0, k))
        at = (x, y - 1500 * k * (1 - k) if k < 1 else y)
        rot = tr(t, [(LET, -.30), (LANDS, turn - .10 + 2 * math.pi, "lin"), (LANDS + .25, turn - .16 + 2 * math.pi)])
        thick = tr(t, [(LET, 1.05), (LANDS, 1.04), (LANDS + .10, .74, "out"), (LANDS + .30, .98), (LANDS + .45, .90), (LANDS + .60, .92)])
        lag = tr(t, [(LET, -.04), (LANDS, .10), (LANDS + .2, 0.0)])
    return at, rot, thick, lag


def under_cushion(at, rot, thick, lag):
    """Both places where his hands hold it, and the way into it."""
    c, s = math.cos(rot), math.sin(rot)
    go = lambda v: np.array((v[0] * c - v[1] * s, v[0] * s + v[1] * c))
    return [tuple(np.array(at) + go(e - MIDDLE)) for e in (EDGE_L, EDGE_R)], tuple(go(INTO))


def pillow(M, at, rot, thick, lag, z):
    room, pil = rooms.SETS / f"schlafzimmer/glide/{glide.LAST:03d}_room.png", rooms.SETS / f"schlafzimmer/glide/{glide.LAST:03d}_pillow.png"
    if d.FINGER.h:
        d.FINGER.h.update(repr(("cushion", *(round(float(v), 4) for v in (*at, rot, thick, lag, z)), room.stat().st_mtime_ns)).encode())
        return
    mat = bpy.data.materials.get("pillowsprite")
    if mat is None:
        ps.picture_plane("pillowsprite", rooms.load(room), 0, rooms.load(pil, True))
        ob = bpy.context.object
        mat = ob.data.materials[0]
        mat.use_fake_user = True
        bpy.data.objects.remove(ob)
    p, f = CELLS
    q = p - MIDDLE
    deep, along = q @ INTO, q @ np.array((-INTO[1], INTO[0]))          # into it, and along the side he holds
    deep, along = deep * thick, along * (1 + .30 * (1 - thick)) + lag * deep * (.4 + .6 * np.clip(deep / 190, 0, 1))
    v = deep[:, None] * INTO + along[:, None] * np.array((-INTO[1], INTO[0]))
    c, s = math.cos(rot), math.sin(rot)
    to = np.array(at) + np.stack([v[:, 0] * c - v[:, 1] * s, v[:, 0] * s + v[:, 1] * c], -1)
    me = bpy.data.meshes.new("pillow")
    me.from_pydata(np.stack([to[:, 0] / 100, -to[:, 1] / 100, np.zeros(len(to))], -1), [], f)
    uv = me.uv_layers.new(name="UVMap")
    corner = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", corner)
    uv.data.foreach_set("uv", (np.stack([p[:, 0] / 1920, 1 - p[:, 1] / 1080], -1)[corner]).astype(np.float32).ravel())
    me.materials.append(mat)
    ob = bpy.data.objects.new("pillow", me)
    ob.location.z = z                           # see-through paint (cheeks, stripes) is sorted by the place of the object
    bpy.context.scene.collection.objects.link(ob)


def sparkle(P, M, x, y, r):
    if r < 1:
        return
    q = [(x, y - r), (x + r * .2, y - r * .2), (x + r * .8, y), (x + r * .2, y + r * .2), (x, y + r), (x - r * .2, y + r * .2), (x - r * .8, y), (x - r * .2, y - r * .2)]
    P.fill(np.array(q), M["gold"], grid=5)
    P.stroke(q + [q[0]], 2.6, "#B87A1E", raw=True, ends=(1, 1), rough=.1)


def shine(M, x, y, k, t, big=1.0, z=-.62):
    """Golden light with a few little stars around the find."""
    if k <= .02:
        return
    P = ac.page("shine", z, 77)
    patch(P, x, y, 220 * k * big, 130 * k * big, M["sunglow"])
    S = ac.page("stars", z + .5, 78)
    for i in range(7):
        a = i * 2 * math.pi / 7 + .3
        r = (15 + 8 * (i % 3)) * k * (.55 + .45 * math.sin(t * 5.0 + i * 1.7)) * big
        sparkle(S, M, x + 178 * big * math.cos(a) * (.9 + .1 * math.sin(t + i)), y + 96 * big * math.sin(a), r)


UPL, UPR = (84, 560, 24, 430, -.35, -.94), (676, 556, 738, 424, .35, -.94)              # hooray
MOUTH_R = (706, 622, 574, 474, -.74, -.67)              # mitten at his open mouth
WAVE = (704, 588, 762, 460, .25, -.97)
R_ARM = [(0, SIT_R), (1.45, SIT_R), (1.80, SIDE_R, "in"), (2.12, OUT_R, "out"), (3.05, OUT_R), (3.38, SIDE_R, "in"), (3.72, SIT_R, "out"), (SEEN + .05, SIT_R), (SEEN + .40, OUT_R, "out"), (9.15, OUT_R), (9.70, UPR, "out"), (10.60, UPR), (11.02, SIDE_R, "in"), (11.52, (668, 652, 640, 700, -.55, .83), "out"),
         (15.95, NOSE), (16.40, SIDE_R, "in"), (16.75, WAVE, "out"), (LEN, WAVE)]
L_ARM = [(0, SIT_L), (1.45, SIT_L), (1.80, SIDE_L, "in"), (2.12, OUT_L, "out"), (3.05, OUT_L), (3.38, SIDE_L, "in"), (3.72, SIT_L, "out"), (LET, SIT_L), (LET + .01, OUT_L), (LET + .42, OUT_L), (LET + .90, SIT_L), (SEEN + .10, SIT_L), (SEEN + .45, OUT_L, "out"), (9.15, OUT_L), (9.70, UPL, "out"), (10.40, UPL), (10.75, SIDE_L, "in"), (PUT, SIDE_L), (PUT + .01, SIT_L), (LEN, SIT_L)]
LEAN = [(0, 0.0), (1.6, 0.0), (2.1, .03), (2.9, -.03), (3.6, 0.0), (5.2, 0.0), (6.1, -.36), (6.55, -.37), (7.45, .02), (8.7, .0), (9.2, -.04), (9.7, 0.0), (10.45, 0.0), (GRAB, -.40), (GRAB + .15, -.40), (HOLD, .0), (12.6, .05), (13.4, -.04), (14.3, .03), (15.2, -.03), (15.75, .02, "out"), (16.2, 0.0), (17.4, .03), (18.4, -.02), (LEN, .02)]
HEAD = [(0, .04), (.7, .10), (1.4, .08), (1.7, -.02), (2.4, .05), (3.0, -.04), (3.5, .05), (4.7, .02), (5.3, -.06), (6.3, -.15), (7.5, -.17), (SEEN + .05, -.17), (SEEN + .25, -.07, "out"), (8.5, -.13), (9.0, -.05), (9.6, -.04), (10.4, .03), (GRAB, -.26), (HOLD, .02), (HUG, -.13), (13.3, -.05), (13.9, -.13), (PUT, -.08), (SHOW, .06), (15.62, .09), (15.80, -.09, "pop"), (16.4, .04), (17.2, .08), (18.2, -.03), (19.2, .06), (LEN, .03)]
SHIFT = [(0, (0, 6)), (.7, (0, 13)), (1.4, (0, 11)), (1.75, (0, -3)), (3.6, (0, 0)), (5.2, (-2, 0)), (6.3, (-10, 6)), (SEEN, (-10, 6)), (SEEN + .18, (-8, -12), "out"), (8.3, (-8, -4)), (9.4, (0, -4)), (10.4, (0, 0)), (GRAB, (-12, 8)), (HOLD, (0, 0)), (HUG, (-2, 6)), (PUT, (-2, 6)), (SHOW, (0, 0)), (15.60, (0, 8)), (15.80, (0, -10), "out"), (16.3, (0, 0)), (LEN, (0, 0))]
TURN = [(0, 0.0), (4.9, 0.0), (5.35, -.55), (8.9, -.50), (9.35, 0.0), (10.45, 0.0), (10.85, -.55), (GRAB + .2, -.50), (HOLD + .1, 0.0), (LEN, 0.0)]          # he turns to the pillow
GAZE = [(0, (0, 9)), (1.3, (0, 9)), (1.6, (1, -3)), (2.6, (1, -3)), (2.8, (9, 0)), (3.2, (9, 0)), (3.4, (0, -2)), (4.7, (0, -2)), (4.95, (-9, 3)), (5.6, (-6, 9)), (9.0, (-6, 10)), (9.3, (0, -3)), (10.3, (0, -3)), (10.6, (-6, 10)), (11.4, (-5, 10)), (HOLD, (0, 11)), (12.3, (0, 11)), (HUG, (0, -2)), (13.0, (0, -2)), (PUT, (2, 9)), (SHOW, (8, 7)), (15.7, (3, 8)), (16.0, (3, 6)), (16.5, (0, -2)), (LEN, (0, -2))]
WIDE = [(0, 1.0), (SEEN - .10, 1.0), (SEEN + .15, 1.22, "out"), (8.9, 1.14), (10.5, 1.05), (15.6, 1.0), (15.85, 1.14, "out"), (16.6, 1.04), (LEN, 1.02)]
BOUNCE = [(9.55, 9.95), (10.00, 10.40), (17.10, 17.45)]
BLINK = (.45, 1.50, 3.30, 4.92, 6.50, 10.55, 12.15, 14.62, 16.30, 18.05, 19.45)

TALK = []
speech.narrator("10-2", "kissen", 6.00)
TALK += speech.line(__file__, "10-1", 1.50, [(0.00, 0.18, "u"), (0.20, 0.36, "i"), (0.38, 0.54, "u"), (0.56, 0.86, "e"), (1.16, 1.32, "e"), (1.34, 1.48, "e"), (1.50, 1.66, "u"), (1.68, 1.82, "i"), (1.84, 1.98, "u"), (2.00, 2.26, "e"),
                                           (2.56, 2.72, "e"), (2.75, 2.92, "e"), (2.95, 3.12, "o"), (3.14, 3.30, "a"), (3.33, 3.50, "a"), (3.52, 3.68, "e"), (3.70, 4.02, "a")], "kissen")
TALK += speech.line(__file__, "10-3", 11.75, [(0.00, 0.18, "o"), (0.20, 0.38, "a"), (0.42, 0.60, "a"), (0.62, 0.80, "e"), (0.82, 1.16, "a"), (1.46, 1.60, "y"), (1.62, 1.78, "a"), (1.80, 1.96, "u"), (1.98, 2.12, "a"), (2.16, 2.34, "a"), (2.38, 2.76, "a")], "kissen")
TALK += speech.line(__file__, "11-1", 17.00, [(0.00, 0.16, "e"), (0.18, 0.36, "u"), (0.38, 0.70, "e"), (1.00, 1.22, "a"), (1.36, 1.70, "a")], "kissen")
TALK[:] = [(a, b, "i" if v == "y" else v) for a, b, v in TALK]


def fund_view(t):
    return "schlafzimmer/leer" if t >= TAKE[0] else f"schlafzimmer/{glide.LAST:03d}"


def find(t, M):
    br = breath(t) * .7
    pile(M, glide.LAST, -.46)
    ac.dent(M, *EDGE, S_BED)
    bounce = sum(hump(t, a, b) for a, b in BOUNCE)
    crouch = min(1.0, sum(hump(t, a - .16, a + .05) + hump(t, b - .04, b + .18) for a, b in BOUNCE))          # landing and next push-off are one movement
    base = (EDGE[0], EDGE[1] - 34 * bounce)
    s = S_BED
    body = Body(base, s, tr(t, LEAN), .055 * crouch - .035 * bounce + tr(t, [(5.6, 0.0), (6.3, .06), (6.6, .06), (7.2, -.02), (7.7, -.03, "out"), (8.1, 0.0), (15.5, 0.0), (15.7, .04), (15.88, -.04, "out"), (16.2, 0.0)]) - .004 * br)
    # the find: it lies there until he takes it
    if t >= TAKE[0]:
        cushion = cushion_at(t, body)
        pillow(M, *cushion, z=-.42 if t >= LET else -.50)
        shine(M, 632, 676, tr(t, [(SEEN - .15, 0.0), (SEEN + .25, 1.0, "pop"), (GRAB - .1, 1.0), (GRAB + .5, 0.0)]), t)
    left, right = dict(side="L", a=tr(t, L_ARM), where="mid0"), dict(side="R", a=tr(t, R_ARM), where="mid0")

    def hold(side, wrist, way, k, roll=None, bend=None, grip=0.0, before=None):
        """The mitten goes to a point of the picture; k: how far it is there.

        before: layer of a second drawing of the mitten alone. So the thing lies before his arm, and only the mitten closes round it."""
        a = body.held(side, wrist, way, bend or (1 if side == "L" else -1), True)
        arm = left if side == "L" else right
        arm.update(a=mix(arm["a"], a, k), where="over" if k > .30 and before is None else "mid0", grip=grip)
        if roll is not None:
            arm["roll"] = mix(ps.natural(side, arm["a"][4:]), roll, ease((k - .3) / .5))
        if before is not None and k > .30:
            H = ac.page("mitten" + side, before, 45)
            dx, dy = tr(t, SHIFT)
            with body.on(H), H.move((0, 0), (.45 * dx, .45 * (dy + 5 * nod(t, TALK) - 1.5 * br))):
                ps.mitten(H, M, arm["a"][2:4], arm["a"][4:], .96 * 1.08, arm["roll"], True, side, grip=grip)

    # one palm goes under the near edge of the pillow and knocks it up
    knocks = tr(t, [(TAKE[0], 0.0), (TAKE[1], 1.0), (LET, 1.0), (LET + .34, 0.0)])
    if knocks:
        (l_at, r_at), way = under_cushion(*cushion_at(min(t, LET), body))
        x, y = mix(l_at, r_at, .22)
        hold("L", (x - 74 * way[0], y - 74 * way[1]), way, knocks, 1.0)
    # the carrot: where it is, how it is turned, how big
    if TAKE[0] <= t < BOOP:
        P = ac.page("x", 0)
        with body.on(P):
            before, hug, show, nose = [tuple((P.T @ (x, y, 1.0))[:2]) for x, y in ((296, 676), (296, 590), (452, 520), (390, 402))]          # its crown: before his chest, at his cheek, held out, in his face
        lie = CARROT_AT
        at = tr(t, [(GRAB, lie), (GRAB + .22, (lie[0] + 26, lie[1] - 46)), (HOLD, before), (HOLD + .1, before), (HUG, hug), (PUT, hug), (SHOW, show), (SHOW + .28, show), (BOOP, nose, "in")])
        rot = tr(t, [(GRAB, -.09), (GRAB + .3, -.30), (HOLD, -.12), (HUG, -.34), (PUT, -.34), (SHOW, -.24), (BOOP, -.24)])
        size = tr(t, [(GRAB, CARROT_S), (HOLD, BIG), (SHOW + .28, BIG), (BOOP, .52)])
        rock = .05 * math.sin((t - HUG) * 5.2) * hump(t, HUG, PUT)          # he rocks it like a baby
        rot += rock
        in_hand = t >= GRAB
        C = ac.page("carrot", 3.10 if in_hand else -.60, 44)          # before his body, but his mittens close round it: they are before it
        C.step = .0008
        if not in_hand:
            patch(C, lie[0] + 78, lie[1] + 30, 92, 12, M["underneath"])
        with C.move((0, 0), at, rot, size):
            ac.carrot(C, M, "all" if t < PLOP else "root")

        def grip(along, way):
            """Wrist of a mitten that holds the carrot, `along` units from its crown."""
            n = 74 * S_BED * 1.037
            return at[0] + along * size * math.cos(rot) - n * way[0], at[1] + along * size * math.sin(rot) - n * way[1]
        if 10.60 < t < PUT + .45:
            # from above he takes it, before his chest the fingers look up: they turn on the outer side
            v = mix((0, 0, 0, 0, -.34, .94), (0, 0, 0, 0, .42, -.91), ease((t - GRAB - .10) / (HOLD - GRAB - .10)))
            way = v[4:]
            hold("L", grip(tr(t, [(GRAB, 86), (HOLD, 74), (PUT - .45, 74), (PUT - .08, 16)]), way), way, tr(t, [(10.60, 0.0), (GRAB - .06, 1.0), (PUT, 1.0), (PUT + .45, 0.0)]), 0.0,
                 grip=tr(t, [(GRAB - .14, 0.0), (GRAB + .02, 1.0), (PUT, 1.0), (PUT + .16, 0.0)]), before=3.20)
        if 11.40 < t:
            way = tr(t, [(HOLD, (-.80, -.60)), (PUT, (-.80, -.60)), (SHOW, (-.86, -.51))])
            hold("R", grip(tr(t, [(HOLD, 168), (PUT, 168), (SHOW, 140)]), way), way, tr(t, [(11.40, 0.0), (HOLD + .05, 1.0)]), 0.0,
                 grip=tr(t, [(HOLD - .10, 0.0), (HOLD + .05, 1.0)]), before=3.30)
            out = tr(t, [(11.40, 0.0), (HOLD, 1.0), (PUT, 1.0), (SHOW, .6), (BOOP, .6)])          # so near to his shoulder the elbow points outwards, the arm never folds up
            right["a"] = (*mix(right["a"][:2], (650, 672), out), *right["a"][2:])
    elif BOOP <= t < 16.75:                 # one more push, then the mitten goes back and one sees the nose
        P = ac.page("x", 0)
        with body.on(P):
            x, y = (P.T @ (500, 384, 1.0))[:2]
        far = ease((t - BOOP - .16) / .40)
        way = (-.86, -.51)
        n = 74 * S_BED * 1.037
        hold("R", (x - n * way[0] + 70 * far, y - n * way[1] + 26 * far), way, tr(t, [(BOOP + .20, 1.0), (BOOP + .60, 0.0)]), mix(0.0, -1.0, far), grip=1 - far)
    if t >= 16.75:
        w = .16 * math.sin((t - 16.75) * 9.5) * ease((t - 16.75) / .3) * ease((LEN - .2 - t) / .5)
        a = right["a"]
        c, sn = math.cos(1.5 * w), math.sin(1.5 * w)
        right["a"] = (a[0], a[1], a[2] + 130 * w, a[3] + 14 * abs(w), a[4] * c - a[5] * sn, a[4] * sn + a[5] * c)
    if t >= PLOP:                               # the green: up out of his mitten, over his arm, down on the bed; there it stays
        P = ac.page("x", 0)
        with Body(EDGE, s).on(P):
            start = (P.T @ (296, 590, 1.0))[:2]
        k = min(1.0, (t - PLOP) / (TUFT_DOWN - PLOP))
        x, y = mix(tuple(start), TUFT_AT, k)
        G = ac.page("tuft", 3.10 if k < 1 else -.60, 46)
        G.step = .0008
        if k == 1:
            patch(G, x - 30, y + 14, 40, 8, M["underneath"])
        with G.move((0, 0), (x, y - 620 * k * (1 - k)), mix(-.34, -.09 - 2 * math.pi, k), mix(BIG, CARROT_S, k)):
            ac.carrot(G, M, "tuft")
    nose_on = t >= BOOP
    # face
    if t < 1.45:
        brows, still = "worried", "worried"
    elif t < 5.0:
        brows, still = ("worried", "up", tr(t, [(1.4, 0.0), (1.9, .5), (4.4, .3)])), "worried"
    elif t < SEEN:
        brows, still = ("calm", "up", tr(t, [(5.0, .3), (7.0, .8)])), "hmm"
    elif t < 8.75:
        brows, still = "up", "oh"
    elif t < HUG or 13.6 < t < PUT:
        brows, still = "up", "laugh"
    elif t < 13.6:
        brows, still = "up", "smile"
    elif t < BOOP:
        brows, still = "calm", "smile"
    else:
        brows, still = "up", "oh" if t < BOOP + .22 else "laugh" if t < 16.4 or t > 18.9 else "smile"
    eyes = "shut" if shut(t, BLINK, .14) else "happy" if 12.55 < t < 14.3 or BOOP - .22 < t < BOOP + .10 or t > 19.2 else "open"
    face = dict(eyes=eyes, gaze=tr(t, GAZE), wide=tr(t, WIDE), brows=brows, mouth=mouth_at(t, TALK, still))
    if nose_on:
        x = t - BOOP
        face["nose"] = .30 * math.sin(x * 21) * math.exp(-x * 3.4) + .10 * math.sin((t - 16.35) * 16) * hump(t, 16.35, 16.95)
    beat = nod(t, TALK)
    dx, dy = tr(t, SHIFT)
    dy += 5 * beat - 1.5 * br
    lag = (tr(t - .12, HEAD) - tr(t, HEAD)) * .7 + .10 * bounce
    ac.front(M, body, [left, right], tr(t, HEAD) + .006 * br, (.55 * dx, .55 * dy), face, sit_feet(t + UP_LEN, body.lean), EVERY, z=2.15, seed=76, swing=lag, zover=3.22, scarf=.4, chest=(.45 * dx, .45 * dy), turn=tr(t, TURN))
    # boop: little stars
    if nose_on and t < BOOP + .55:
        P = ac.page("x", 0)
        with body.on(P):
            c = P.T @ (420, 372, 1.0)
        k = (t - BOOP) / .55
        B = ac.page("boop", 3.6, 79)
        for i in range(8):
            a = i * math.pi / 4 + .2
            r = 64 + 92 * (1 - (1 - k) ** 2)
            sparkle(B, M, c[0] + r * math.cos(a), c[1] + r * math.sin(a), 24 * (1 - k))


# ================================================================== the parts
NEAR, CLOSE = (790, 560, 1.16), (900, 520, 1.24)
PARTS = {
    "treppe": Part(STAIRS_LEN, upstairs, lambda t: "treppe" if .15 + t / CLIMB_T < 4.3 else "treppe_zu"),
    "zurueck": Part(BACK_LEN, come, lambda t: "schlafzimmer/000", under=lambda t: True),          # he passes in front of the bed
    "hinauf": Part(UP_LEN, hop_up, lambda t: f"schlafzimmer/{up_view(t):03d}", under=lambda t: t < JUMP[1]),
    "kissen": Part(LEN, find, fund_view, [(0, FULL), (4.8, FULL), (6.8, NEAR), (10.9, NEAR), (12.3, CLOSE), (16.6, CLOSE), (18.2, FULL)]),
}
