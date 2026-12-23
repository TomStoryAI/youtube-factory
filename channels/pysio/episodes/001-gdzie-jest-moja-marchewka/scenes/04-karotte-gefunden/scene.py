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
from glide import Point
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
PILE_MIDDLE = Point((915, 640), (1172, 806))


def pile(M, i, z=1.0):
    (x, y), k = PILE_MIDDLE.at(i), PILE_MIDDLE.size(i, 1.0, 1.5)
    move = lambda points: [(x + k * (a - 915), y + k * (b - 640)) for a, b in points]
    ac.blanket(M, move(PILE), [(move(f), w * k ** .5) for f, w in PILE_FOLDS], z=z)


# ================================================================== up the stairs from the bathroom
CLIMB_T, CLIMB_N = .50, 6.8                 # he is in a hurry
STAIRS_LEN = 3.5


def upstairs(t, M):
    climb(M, .15 + t / CLIMB_T, TREAD, RAIL, seed=74)


# ================================================================== he comes back
LAND, EDGE_ROOM, EDGE = (985, 902), (800, 716), (930, 856)
WAY = Way("room", [(2.40, 3.02), (1.48, 1.30), (.75, .05), props.floor_at("room", 1154.5, 963), props.floor_at("room", LAND[0], LAND[1] + 12)], .66, (1154.5, 963), .40, .36)
BACK_LEN = WAY.seconds + 1 / RATE


def come(t, M):
    pile(M, 0, -.9)
    waddle(M, WAY, t, None, 0.0, gaze=[(0, (-8, 3)), (6.0, (-8, 3)), (7.0, (-6, 0)), (9.5, (-6, -3)), (12, (-9, -6))], blinks=(3.2, 8.4), seed=75, mouth="hmm")


# ================================================================== up on the bed, the camera goes with him
JUMP = (.95, 1.72)
GLIDE = 2.30                                # the camera waits until he sits
UP_LEN = GLIDE + glide.LAST / RATE + .10
G_EDGE = Point(EDGE_ROOM, EDGE)
S_LAND, S_ROOM, S_BED = WAY.size(WAY.at(WAY.steps)), .53, .66
SIT_L, SIT_R = (112, 656, 92, 752, -.10, .99), (656, 654, 676, 750, .10, .99)          # hands on the edge of the bed


def up_view(t):
    return min(glide.LAST, max(0, round((t - GLIDE) * RATE)))


def sit_feet(t):
    kick = 7 * math.sin(t * 3.1)
    return (18, 24 + kick, .10), (-20, 40 - kick, .16), 1


def hop_up(t, M):
    i = up_view(t)
    pile(M, i, -.45)
    a, b = JUMP
    f = min(1.0, max(0.0, (t - a) / (b - a)))
    sq = tr(t, [(0, 0.0), (.35, 0.0), (a - .14, .13), (a + .07, -.08, "out"), (b, -.03), (b + .14, .13, "out"), (b + .38, -.03), (b + .60, 0.0)])
    if f < 1:
        x, y = mix(LAND, EDGE_ROOM, f)
        base, s = (x, y - 400 * f * (1 - f)), mix(S_LAND, S_ROOM, f)
        ac.ground(M, *mix((LAND[0], LAND[1] + 12), (EDGE_ROOM[0] + 40, 830), f), s, 1 - .5 * math.sin(math.pi * f) - .4 * f)
    else:
        base, s = G_EDGE.at(i), G_EDGE.size(i, S_ROOM, S_BED)
    k = tr(t, [(.20, 0.0), (a - .10, .6), (a + .34, 1.0), (b - .10, 1.0), (b + .32, 2.0)])
    down_l, down_r = (118, 656, 70, 742, -.45, .89), (652, 648, 702, 734, .45, .89)
    l = tr(k, [(0, STAND_L), (.6, down_l), (1.0, FLY_L), (2.0, SIT_L)])
    r = tr(k, [(0, STAND_R), (.6, down_r), (1.0, FLY_R), (2.0, SIT_R)])
    lean = tr(t, [(0, .0), (.35, 0.0), (a - .1, .10), (a + .2, -.08), (b, -.05), (b + .30, .03), (b + .7, 0.0)])
    head = tr(t, [(0, .05), (.35, -.04), (a - .1, .10), (a + .2, -.08), (b + .1, .10), (b + .5, .02), (UP_LEN, .04)])
    side = tr(t, [(0, 0.0), (.32, -.55), (a - .20, -.45), (a + .15, 0.0)])                 # he looks where he wants to go
    ft = tuple(mix((18, 0, 0), sit_feet(t)[0], ease((f - .25) * 1.6))), tuple(mix((-6, 0, 0), sit_feet(t)[1], ease((f - .25) * 1.6)))
    if f > .5:
        ft = (*ft, max(.01, 2 * f - 1))
    face = dict(eyes="shut" if shut(t, (a - .22, b + .06, 3.4), .13) else "open", gaze=tr(t, [(0, (0, -2)), (.30, (-8, -2)), (a - .3, (-8, -2)), (a, (0, 5)), (b + .4, (0, 6)), (3.0, (0, 6)), (3.4, (3, 8))]),
                brows=("calm", "up", tr(t, [(0, .8), (a, 1.0), (b + .5, .3)])), mouth="oh" if a < t < b + .2 else "hmm")
    ac.front(M, Body(base, s, lean, sq), [dict(side="L", a=l, where="mid0"), dict(side="R", a=r, where="mid0")], head, (0, 10 * hump(t, b + .02, b + .5)), face, ft, EVERY, z=2.15, seed=76, swing=.10 * hump(t, a, b), turn=side)


# ================================================================== "it must be here!", the pillow, the carrot, boop!
LEN = 20.4
TAKE, SEEN, LET = (5.70, 6.35), 7.75, (9.05, 9.40)          # the mitten beside it takes the pillow, he sees the carrot, he lets the pillow go
RAISE = [(6.60, 0.0), (6.98, .10), (8.45, 1.0), (LET[0], 1.0), (LET[0] + .18, .95, "out"), (LET[0] + .40, 1.03), (LET[0] + .62, 1.0)]
GRAB, HOLD, HUG, PUT, SHOW, BOOP = 11.10, 11.95, 12.50, 14.35, 14.95, 15.75
CARROT_AT, CARROT_S = (552, 683), .71
BIG = .84                                   # nearer to us in his mittens

# the pillow: its edge at the head of the bed stays where it is, the other one goes up like a lid
HEAD_EDGE = np.array([(530, 590), (760, 503)], float)
FLAT = np.array([(135, 120), (137, 97)], float)            # from there to the free edge, lying
UPRIGHT, OPEN = np.array([-4.0, -192.0]), math.radians(74)


def lid(u, v, k):
    """Point of the pillow: u along the head of the bed, v from there (0) to the free edge (1); k 0 lies .. 1 leans on the head of the bed."""
    u, v = np.asarray(u, float)[..., None], np.asarray(v, float)[..., None]
    a = OPEN * k * (.55 + .50 * v)          # it is soft: the free edge is always ahead
    return HEAD_EDGE[0] + u * (HEAD_EDGE[1] - HEAD_EDGE[0]) + v * (np.cos(a) * (FLAT[0] + u * (FLAT[1] - FLAT[0])) + np.sin(a) * UPRIGHT)


def _grid():
    x, y = np.meshgrid(np.linspace(500, 916, 33), np.linspace(478, 732, 23))
    p = np.stack([x.ravel(), y.ravel()], -1)
    q = np.full(p.shape, .5)
    for _ in range(12):                     # which u, v lies there
        u, v = q[:, 0], q[:, 1]
        miss = p - lid(u, v, 0)
        du = (HEAD_EDGE[1] - HEAD_EDGE[0]) + v[:, None] * (FLAT[1] - FLAT[0])
        dv = FLAT[0] + u[:, None] * (FLAT[1] - FLAT[0])
        det = du[:, 0] * dv[:, 1] - du[:, 1] * dv[:, 0]
        q = q + np.stack([(miss[:, 0] * dv[:, 1] - miss[:, 1] * dv[:, 0]) / det, (du[:, 0] * miss[:, 1] - du[:, 1] * miss[:, 0]) / det], -1)
    f = [(r * 33 + c, r * 33 + c + 1, (r + 1) * 33 + c + 1, (r + 1) * 33 + c) for r in range(22) for c in range(32)]
    return p, q, f


GRID = _grid()


def pillow(M, k):
    """The painted pillow of the room picture, bent as he lifts it."""
    room, pil = rooms.SETS / f"schlafzimmer/glide/{glide.LAST:03d}_room.png", rooms.SETS / f"schlafzimmer/glide/{glide.LAST:03d}_pillow.png"
    if d.FINGER.h:
        d.FINGER.h.update(repr(("pillow lid", round(k, 4), room.stat().st_mtime_ns)).encode())
        return
    mat = bpy.data.materials.get("pillowsprite")
    if mat is None:
        ps.picture_plane("pillowsprite", rooms.load(room), 0, rooms.load(pil, True))
        ob = bpy.context.object
        mat = ob.data.materials[0]
        mat.use_fake_user = True
        bpy.data.objects.remove(ob)
    p, q, f = GRID
    to = p + lid(q[:, 0], q[:, 1], k) - lid(q[:, 0], q[:, 1], 0)
    me = bpy.data.meshes.new("pillow")
    me.from_pydata(np.stack([to[:, 0] / 100, -to[:, 1] / 100, np.full(len(to), -.50)], -1), [], f)
    uv = me.uv_layers.new(name="UVMap")
    corner = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", corner)
    uv.data.foreach_set("uv", (np.stack([p[:, 0] / 1920, 1 - p[:, 1] / 1080], -1)[corner]).astype(np.float32).ravel())
    me.materials.append(mat)
    bpy.context.scene.collection.objects.link(bpy.data.objects.new("pillow", me))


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
R_ARM = [(0, SIT_R), (1.45, SIT_R), (1.80, SIDE_R, "in"), (2.12, OUT_R, "out"), (3.05, OUT_R), (3.38, SIDE_R, "in"), (3.72, SIT_R, "out"), (SEEN + .05, SIT_R), (SEEN + .32, BEFORE_R, "in"), (SEEN + .62, MOUTH_R, "out"), (9.05, MOUTH_R), (9.32, SIDE_R, "in"), (9.62, UPR, "out"), (10.60, UPR), (11.05, SIDE_R, "in"), (11.40, (668, 652, 640, 700, -.55, .83), "out"),
         (15.95, NOSE), (16.40, SIDE_R, "in"), (16.75, WAVE, "out"), (LEN, WAVE)]
L_ARM = [(0, SIT_L), (1.45, SIT_L), (1.80, SIDE_L, "in"), (2.12, OUT_L, "out"), (3.05, OUT_L), (3.38, SIDE_L, "in"), (3.72, SIT_L, "out"), (LET[0], SIT_L), (LET[0] + .01, SIDE_L), (LET[1], SIDE_L), (9.70, UPL, "out"), (10.40, UPL), (10.75, SIDE_L, "in"), (PUT, SIDE_L), (PUT + .01, SIT_L), (LEN, SIT_L)]
LEAN = [(0, 0.0), (1.6, 0.0), (2.1, .03), (2.9, -.03), (3.6, 0.0), (5.3, 0.0), (6.3, -.20), (6.8, -.21), (7.4, -.19), (8.45, -.17), (9.0, -.16), (9.5, 0.0), (10.45, 0.0), (GRAB, -.30), (GRAB + .15, -.30), (HOLD, .0), (12.6, .05), (13.4, -.04), (14.3, .03), (15.2, -.03), (15.75, .02, "out"), (16.2, 0.0), (17.4, .03), (18.4, -.02), (LEN, .02)]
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
    return "schlafzimmer/leer" if t >= RAISE[0][0] else f"schlafzimmer/{glide.LAST:03d}"


def find(t, M):
    br = breath(t) * .7
    up = tr(t, RAISE)
    pile(M, glide.LAST, -.45)
    bounce = sum(hump(t, a, b) for a, b in BOUNCE)
    crouch = min(1.0, sum(hump(t, a - .16, a + .05) + hump(t, b - .04, b + .18) for a, b in BOUNCE))          # landing and next push-off are one movement
    base = (EDGE[0], EDGE[1] - 34 * bounce)
    s = S_BED
    body = Body(base, s, tr(t, LEAN), .055 * crouch - .035 * bounce + tr(t, [(5.6, 0.0), (6.3, .04), (7.4, .02), (7.7, -.03, "out"), (8.1, 0.0), (15.5, 0.0), (15.7, .04), (15.88, -.04, "out"), (16.2, 0.0)]) - .004 * br)
    # the find: it lies there until he takes it
    if t >= RAISE[0][0]:
        pillow(M, up)
        shine(M, 632, 676, tr(t, [(SEEN - .15, 0.0), (SEEN + .25, 1.0, "pop"), (GRAB - .1, 1.0), (GRAB + .5, 0.0)]), t)
    left, right = dict(side="L", a=tr(t, L_ARM), where="mid0"), dict(side="R", a=tr(t, R_ARM), where="mid0")

    def hold(side, wrist, way, k, roll=None, bend=None):
        """The mitten goes to a point of the picture; k: how far it is there."""
        a = body.held(side, wrist, way, bend or (1 if side == "L" else -1), True)
        arm = left if side == "L" else right
        arm.update(a=mix(arm["a"], a, k), where="over" if k > .30 else "mid0")
        if roll is not None:
            arm["roll"] = mix(ps.natural(side, arm["a"][4:]), roll, ease((k - .3) / .5))

    # his mitten at the free edge of the pillow; the other one flies to his mouth when he sees what is there
    if TAKE[0] < t < LET[1]:
        x, y = lid(.16, .96, up)
        hold("L", (x + 34, y + mix(-14, 16, up)), mix((-.72, .69), (-.86, -.51), up), tr(t, [(TAKE[0], 0.0), (TAKE[1], 1.0), (LET[0], 1.0), (LET[1], 0.0)]))
    if SEEN + .07 <= t < 9.32:
        right["where"] = "over"
    # the carrot: where it is, how it is turned, how big
    if RAISE[0][0] <= t < BOOP:
        P = ac.page("x", 0)
        with body.on(P):
            before, hug, show, nose = [tuple((P.T @ (x, y, 1.0))[:2]) for x, y in ((262, 676), (262, 584), (452, 520), (390, 402))]          # its crown: before his chest, at his cheek, held out, in his face
        lie = CARROT_AT
        at = tr(t, [(GRAB, lie), (GRAB + .22, (lie[0] + 26, lie[1] - 46)), (HOLD, before), (HOLD + .1, before), (HUG, hug), (PUT, hug), (SHOW, show), (SHOW + .28, show), (BOOP, nose, "in")])
        rot = tr(t, [(GRAB, -.09), (GRAB + .3, -.30), (HOLD, -.12), (HUG, -.34), (PUT, -.34), (SHOW, -.24), (BOOP, -.24)])
        size = tr(t, [(GRAB, CARROT_S), (HOLD, BIG), (SHOW + .28, BIG), (BOOP, .52)])
        rock = .05 * math.sin((t - HUG) * 5.2) * hump(t, HUG, PUT)          # he rocks it like a baby
        rot += rock
        in_hand = t >= GRAB
        C = ac.page("carrot", 3.62 if up > .45 else -.60, 44)          # as soon as the pillow is off, nothing lies on it but his thumbs
        C.step = .0008
        if not in_hand:
            patch(C, lie[0] + 78, lie[1] + 30, 92, 12, M["underneath"])
        with C.move((0, 0), at, rot, size):
            ac.carrot(C, M)

        def grip(along, way):
            """Wrist of a mitten whose palm lies behind the carrot, `along` units from its crown."""
            n = 74 * S_BED * 1.037
            return at[0] + along * size * math.cos(rot) - n * way[0], at[1] + along * size * math.sin(rot) - n * way[1]
        thumbs = []
        if 10.60 < t < PUT + .45:
            way = tr(t, [(GRAB, (-.34, .94)), (HOLD, (.42, -.91)), (PUT, (.42, -.91))]) if t < GRAB else None
            if way is None:                 # from above he takes it, before his chest the fingers look up: they turn on the outer side
                v = mix((0, 0, 0, 0, -.34, .94), (0, 0, 0, 0, .42, -.91), ease((t - GRAB - .10) / (HOLD - GRAB - .10)))
                way = v[4:]
            hold("L", grip(tr(t, [(GRAB, 86), (HOLD, 48)]), way), way, tr(t, [(10.60, 0.0), (GRAB - .06, 1.0), (PUT, 1.0), (PUT + .45, 0.0)]), 0.0)
            thumbs.append(("L", left))
        if 11.40 < t:
            way = tr(t, [(HOLD, (-.42, -.91)), (PUT, (-.42, -.91)), (SHOW, (-.86, -.51))])
            hold("R", grip(tr(t, [(HOLD, 140), (PUT, 140), (SHOW, 132)]), way), way, tr(t, [(11.40, 0.0), (HOLD + .05, 1.0)]), 0.0)
            thumbs.append(("R", right))
        if in_hand:
            for side, arm in thumbs:
                T = ac.page("thumb", 3.9 if side == "L" else 3.95, 45)
                with body.on(T), T.move((0, 0), (.45 * tr(t, SHIFT)[0], .45 * tr(t, SHIFT)[1])):
                    if arm["where"] == "over" and (side == "L" and t < PUT + .12 or side == "R" and t > HOLD - .05):
                        ps.mitten(T, M, arm["a"][2:4], arm["a"][4:], .96 * 1.08, arm.get("roll", 0.0), True, side, "thumb")
    elif BOOP <= t < 16.75:                 # one more push, then the mitten goes back and one sees the nose
        P = ac.page("x", 0)
        with body.on(P):
            x, y = (P.T @ (500, 384, 1.0))[:2]
        far = ease((t - BOOP - .16) / .40)
        way = (-.86, -.51)
        n = 74 * S_BED * 1.037
        hold("R", (x - n * way[0] + 70 * far, y - n * way[1] + 26 * far), way, tr(t, [(BOOP + .20, 1.0), (BOOP + .60, 0.0)]), mix(0.0, -1.0, far))
    if t >= 16.75:
        w = .16 * math.sin((t - 16.75) * 9.5) * ease((t - 16.75) / .3) * ease((LEN - .2 - t) / .5)
        a = right["a"]
        c, sn = math.cos(1.5 * w), math.sin(1.5 * w)
        right["a"] = (a[0], a[1], a[2] + 130 * w, a[3] + 14 * abs(w), a[4] * c - a[5] * sn, a[4] * sn + a[5] * c)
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
    ac.front(M, body, [left, right], tr(t, HEAD) + .006 * br, (.55 * dx, .55 * dy), face, sit_feet(t + UP_LEN), EVERY, z=2.15, seed=76, swing=lag, zover=3.2, scarf=.4, chest=(.45 * dx, .45 * dy), turn=tr(t, TURN))
    # boop: little stars, and the green leaves fly off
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
        for i, (vx, vy) in enumerate(((-120, -200), (-60, -250), (-170, -130))):
            x, y = c[0] - 20 + vx * k, c[1] - 20 + vy * k + 260 * k * k
            with B.move((0, 0), (x, y), 3 * k + i, 1 - .4 * k):
                leaf = [(0, -20), (9, -4), (0, 16), (-9, -4)]
                B.fill(d.smooth(leaf, True, 2), M["leaf"], (-.4, .9), 3)
                B.stroke(leaf, 3.4, closed=True, rough=.12)


# ================================================================== the parts
NEAR, CLOSE = (790, 560, 1.16), (900, 520, 1.24)
PARTS = {
    "treppe": Part(STAIRS_LEN, upstairs, lambda t: "treppe" if .15 + t / CLIMB_T < 4.3 else "treppe_zu"),
    "zurueck": Part(BACK_LEN, come, lambda t: "schlafzimmer/000", under=lambda t: True),          # he passes in front of the bed
    "hinauf": Part(UP_LEN, hop_up, lambda t: f"schlafzimmer/{up_view(t):03d}", under=lambda t: t < JUMP[1]),
    "kissen": Part(LEN, find, fund_view, [(0, FULL), (4.8, FULL), (6.8, NEAR), (10.9, NEAR), (12.3, CLOSE), (16.6, CLOSE), (18.2, FULL)]),
}
