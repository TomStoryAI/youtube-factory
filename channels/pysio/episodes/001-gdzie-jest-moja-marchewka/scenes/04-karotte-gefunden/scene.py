"""Scene 04, back in the bedroom (script beats 10 and 11): he comes up the stairs, hops on his bed, slaps the pillow away, finds the carrot and cheers: the bed bounces it into his face. The camera goes back and to the window, outside scene 05 goes on.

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
from moves import OUT_L, OUT_R, RAIL, STAND_L, STAND_R, TREAD, Way, breath, climb, hump, mouth_at, nod, shut, waddle
from parts import FULL, RATE, Part
from timing import ease, later, mix, push, tr

EVERY = (0, 1, 2, 3)


def mats(M):
    M["sunglow"] = d.blob("sunglow", "#FFE48A", .62, .85)
    M["gold"] = d.wash("gold", "#FFD75A", [(5, "#F2B233", .7)], .04, "#FFF0B0")
    return M


# ================================================================== the bed as he left it (from scene 01), in both views
# The pushed-back blanket is one soft heap: while the camera glides it grows as a whole and never changes its shape.
PILE_FOOT = Spot(-1.2357, -.0373, .40)      # there it lies on the mattress; in the wide view that is (915, 700)


POST = Point((1012, 700), (1182, 760)), Point((1008, 880), (1168, 1070))          # left side of the bed post, above and below, in both views


def pile(M, i, z=1.0):
    """It ends exactly at the bed post in every view. So his hand may pass before the post or behind it, and nothing changes at the blanket."""
    (x, y), k = PILE_FOOT.at(i), PILE_FOOT.scale(i) / PILE_FOOT.scale(0)
    (x0, y0), (x1, y1) = POST[0].at(i), POST[1].at(i)
    edge = lambda v: x0 + (x1 - x0) * (v - y0) / (y1 - y0)
    post = 915 + (edge(y) - x) / k
    shape, folds = props.bed_pile(post)
    move = lambda points: [(edge(y + k * (b - 700)) if a == post else x + k * (a - 915), y + k * (b - 700)) for a, b in points]
    ac.blanket(M, move(shape), [(move(f), w * k ** .5) for f, w in folds], z=z)


# ================================================================== up the stairs from the bathroom
CLIMB_T, CLIMB_N = .50, 6.8                 # he is in a hurry
STAIRS_LEN = 3.5


def upstairs(t, M):
    climb(M, .15 + t / CLIMB_T, TREAD, RAIL, grab=2.45, take=1.30, seed=74)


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

DUCK_L, DUCK_R = (106, 654, 62, 738, -.34, .94), (670, 652, 710, 736, .34, .94)          # before the hop
HOP_L, HOP_R = (90, 612, 0, 600, -.96, -.28), (694, 604, 780, 590, .96, -.28)            # in the air


def up_view(t):
    return min(glide.LAST, max(0, round((t - GLIDE) * RATE)))


def sit_feet(t, lean=0.0):
    kick = 7 * math.sin(t * 3.1)
    return (18, 34 + kick + 150 * lean, .10 - .6 * lean), (-20, 42 - kick - 150 * lean, .16 - .6 * lean), 1          # they hang down, also when he leans over


def hop_up(t, M):
    """With his back to the bed he crouches, hops up backwards with his arms out, lands on his bottom and bobs a little. Both hands stay in sight."""
    i = up_view(t)
    pile(M, i, -.46)
    a, b = JUMP
    f = push((t - a) / (b - a))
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
    # the arms swing out for the hop, both hands come down on the mattress beside him
    l = tr(t, [(.40, STAND_L), (a - .10, DUCK_L), (a + .24, HOP_L, "out"), (b - .20, HOP_L), (b + .12, body.held("L", HAND_L.at(i), (-.16, .99), 1, True))])
    r = tr(t, [(.40, STAND_R), (a - .10, DUCK_R), (a + .24, HOP_R, "out"), (b - .20, HOP_R), (b + .12, body.held("R", HAND_R.at(i), (.16, .99), -1, True))])
    where = "mid0"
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


# ================================================================== "it must be here!", the pillow, the carrot, hooray!
ASK, WAIT = 4.65, 8.60                      # grandma asks the children where the carrot sleeps, he listens; all that follows comes later
LEN = 17.60 + WAIT
JUMPS, BOOP = 10.86 + WAIT, 11.70 + WAIT                  # the bed bounces, the carrot jumps up and lands in his face
SWING, LET, SEEN = (6.38 + WAIT, 6.71 + WAIT), 6.78 + WAIT, 7.75 + WAIT         # the back of his right hand swings at the pillow and slaps it away, he sees the carrot
LANDS = LET + .78                           # it flies behind him to the foot of the bed
CARROT_AT, CARROT_S = (512, 687), .71
HIT = (712, 694)                            # there he hits the pillow

# The pillow is the painted one of the room picture, cut out: a real pillow that flies as a whole.
EDGE_L, EDGE_R = np.array((700.0, 700.0)), np.array((860.0, 620.0))          # its long side near to us: there his hand hits it
MIDDLE, INTO = (EDGE_L + EDGE_R) / 2, np.array((-.447, -.894))               # between them; from there into the pillow
FLAT = -math.atan2(80, 160)                 # how this side runs while the pillow lies there
_x, _y = np.meshgrid(np.linspace(500, 916, 27), np.linspace(478, 732, 17))
CELLS = np.stack([_x.ravel(), _y.ravel()], -1), [(r * 27 + c, r * 27 + c + 1, (r + 1) * 27 + c + 1, (r + 1) * 27 + c) for r in range(16) for c in range(26)]


def cushion_at(t):
    """Where the pillow is: middle of its near side, how much it is turned, how thick it is (1: as it lies there), how far its other side lags behind."""
    lies, home = tuple(MIDDLE), (1350, 726)
    turn = -FLAT
    up = tr(t, [(SWING[1], 0.0), (LET, 1.0, "in")])
    if t < LET:                                 # his hand hits it, the near edge goes up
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
    """A few little golden stars around the find. No glow: on the dark wood it is a dirty cloud."""
    if k <= .02:
        return
    S = ac.page("stars", z + .5, 78)
    for i in range(7):
        a = i * 2 * math.pi / 7 + .3
        r = (15 + 8 * (i % 3)) * k * (.55 + .45 * math.sin(t * 3.0 + i * 1.7)) * big
        sparkle(S, M, x + 178 * big * math.cos(a) * (.9 + .1 * math.sin(t + i)), y + 96 * big * math.sin(a), r)


UPL, UPR = (84, 560, 24, 430, -.35, -.94), (676, 556, 738, 424, .35, -.94)              # hooray
WIND, THROUGH = (120, 684, 206, 716, .62, .78), (76, 560, -8, 482, -.70, -.71)          # his right hand before his belly; after the slap
# his hands go up and down in one bow above the bed post: that stands before him and would cut his hand off
R_ARM = [(0, SIT_R), (1.45, SIT_R), (2.05, OUT_R), (3.05, OUT_R), (3.75, SIT_R), (SEEN + .05, SIT_R), (SEEN + .40, OUT_R, "out"), (17.75, OUT_R), (18.30, UPR, "out"), (19.60, UPR), (20.05, OUT_R), (20.45, OUT_R), (20.85, UPR, "out"), (LEN, UPR)]
L_ARM = [(0, SIT_L), (1.45, SIT_L), (2.05, OUT_L), (3.05, OUT_L), (3.75, SIT_L), (14.25, SIT_L), (14.80, WIND), (SWING[0], WIND)]          # up to the slap
L_AFTER = [(SEEN - .10, OUT_L), (17.75, OUT_L), (18.30, UPL, "out"), (19.60, UPL), (20.05, OUT_L), (20.45, OUT_L), (20.85, UPL, "out"), (LEN, UPL)]
LEAN = [(0, 0.0), (1.6, 0.0), (2.1, .03), (2.9, -.03), (3.6, 0.0), (13.80, 0.0), (SWING[0], -.10), (SWING[1], -.20, "in"), (LET + .15, -.20), (16.15, .02), (17.30, .0), (17.80, -.04), (18.30, 0.0), (LEN, 0.0)]
HEAD = [(0, .04), (.7, .10), (1.4, .08), (1.7, -.02), (2.4, .05), (3.0, -.04), (3.5, .05), (13.30, .02), (13.90, -.06), (14.90, -.15), (16.10, -.17), (SEEN + .05, -.17), (SEEN + .25, -.07, "out"), (17.10, -.13), (17.60, -.05), (18.20, -.04), (19.00, .03), (JUMPS, -.02), (BOOP - .15, -.10), (BOOP + .08, .07, "out"), (20.80, -.04), (21.40, .05), (22.00, -.05), (22.60, .05), (23.20, -.05), (23.80, .05), (24.40, -.05), (LEN, .03)]
SHIFT = [(0, (0, 6)), (.7, (0, 13)), (1.4, (0, 11)), (1.75, (0, -3)), (3.6, (0, 0)), (13.05, (0, 0)), (13.27, (-1, -13), "out"), (13.95, (-2, -4)), (14.90, (-10, 6)), (SEEN, (-10, 6)), (SEEN + .18, (-8, -12), "out"), (16.90, (-8, -4)), (18.00, (0, -4)), (19.00, (0, 0)), (LEN, (0, 0))]
TURN = [(0, 0.0), (13.50, 0.0), (13.95, -.55), (17.50, -.50), (17.95, 0.0), (LEN, 0.0)]          # he turns to the pillow
GAZE = [(0, (0, 9)), (1.3, (0, 9)), (1.6, (1, -3)), (2.6, (1, -3)), (2.8, (9, 0)), (3.2, (9, 0)), (3.4, (0, -2)), (13.30, (0, -2)), (13.55, (-9, 3)), (14.20, (-6, 9)), (17.60, (-6, 10)), (17.90, (0, -3)), (JUMPS - .05, (0, -3)), (JUMPS + .12, (-8, 4)), (JUMPS + .45, (-5, -12)), (BOOP - .05, (4, -2)), (BOOP + .30, (3, 6)), (BOOP + .75, (0, -2)), (LEN, (0, -2))]
WIDE = [(0, 1.0), (13.05, 1.0), (13.27, 1.28, "out"), (14.50, 1.20), (15.00, 1.0), (SEEN - .10, 1.0), (SEEN + .15, 1.22, "out"), (17.50, 1.14), (19.10, 1.05), (LEN, 1.05)]
BOUNCE = [(18.15, 18.55), (18.60, 19.00), (19.05, 19.45), (20.75, 21.15), (21.22, 21.62), (21.69, 22.09), (22.16, 22.56), (22.63, 23.03), (23.10, 23.50), (23.57, 23.97), (24.04, 24.44), (24.51, 24.91), (24.98, 25.38), (25.45, 25.85)]
GASP = 13.05                               # "Unter dem Kissen?!": he is really surprised (user) and has said it before the slap
BLINK = (.45, 1.50, 3.30, 5.60, 8.10, 10.20, 4.92 + WAIT, 6.50 + WAIT, 9.98 + WAIT, 13.05 + WAIT)
# he listens: looks at us, does not know it, looks around, looks at us again
GAZE = sorted(GAZE + [(6.70, (0, -2)), (6.95, (9, -5)), (7.70, (9, -5)), (8.00, (0, -2)), (13.30, (0, -2))])
HEAD = sorted(HEAD + [(5.6, -.04), (6.6, .05), (7.6, -.05), (8.6, .06), (9.8, -.02), (10.8, .04)])
R_ARM = sorted(R_ARM + [(6.30, SIT_R), (6.90, OUT_R), (7.90, OUT_R), (8.60, SIT_R)], key=lambda q: q[0])
L_ARM = sorted(L_ARM + [(6.30, SIT_L), (6.90, OUT_L), (7.90, OUT_L), (8.60, SIT_L)], key=lambda q: q[0])

def wait(table):
    """Tables with a time of their own after ASK; those that hang on SWING, SEEN, JUMPS or BOOP are late already."""
    return later(table, ASK, WAIT)


QUICK = {("kissen", "elbow L")}             # for test_moves.py: the slap opens the arm quickly, on purpose
TALK = []
speech.narrator("10-1", "treppe", .60)
speech.narrator("10-2", "zurueck", 4.00)          # the children count with her, he hops on "hopp"
speech.narrator("10-4", "kissen", 5.00)
speech.narrator("10-6", "kissen", SEEN - .10)
speech.narrator("10-8", "kissen", BOOP + 2.45)
speech.effect("fx-spring-2", "hinauf", JUMP[0])          # a soft boing whenever he jumps (user)
speech.effect("fx-sit-1", "hinauf", JUMP[1])
speech.effect("fx-stair-1", "treppe", *[(k + .27) * CLIMB_T for k in range(7)])
speech.effect("fx-step-2", "zurueck", *WAY.landings()[::2])
speech.effect("fx-tup-2", "zurueck", *WAY.landings()[1::2])
speech.effect("fx-hop-1", "kissen", *[b for _, b in BOUNCE])
speech.effect("fx-bounce-1", "kissen", *[a for a, _ in BOUNCE])
speech.effect("fx-whoosh-1", "kissen", SWING[1] - .10)
speech.effect("fx-plump-2", "kissen", LANDS)
speech.effect("fx-gliss-1", "kissen", SEEN)
speech.effect("fx-spring-1", "kissen", JUMPS)
speech.effect("fx-boop-1", "kissen", BOOP)
TALK += speech.line(__file__, "10-3", 1.50, "kissen")
TALK += speech.line(__file__, "10-5", GASP, "kissen")
GIGGLE = BOOP + .28, BOOP + 2.46            # he has his nose back and giggles like a child (user): the whole face laughs, no speaking mouth
speech.line(__file__, "10-7", GIGGLE[0], "kissen")


def fund_view(t):
    return "schlafzimmer/leer" if t >= SWING[0] else f"schlafzimmer/{glide.LAST:03d}"


def find(t, M):
    br = breath(t) * .7
    pile(M, glide.LAST, -.46)
    ac.dent(M, *EDGE, S_BED)
    bounce = sum(hump(t, a, b) for a, b in BOUNCE)
    crouch = min(1.0, sum(hump(t, a - .16, a + .05) + hump(t, b - .04, b + .18) for a, b in BOUNCE))          # landing and next push-off are one movement
    base = (EDGE[0], EDGE[1] - 34 * bounce)
    s = S_BED
    body = Body(base, s, tr(t, LEAN), .055 * crouch - .035 * bounce + tr(t, wait([(5.6, 0.0), (6.3, .04), (6.71, .0), (7.2, -.02), (7.7, -.03, "out"), (8.1, 0.0)])) - .004 * br)
    # the find: it lies under the pillow
    if t >= SWING[0]:
        pillow(M, *cushion_at(t), z=-.42 if t >= LET else -.50)
        shine(M, 592, 680, tr(t, [(SEEN - .15, 0.0), (SEEN + .25, 1.0, "pop"), (JUMPS, 1.0), (JUMPS + .4, 0.0)]), t)
        C = ac.page("carrot", -.60, 44)
        C.step = .0008
        gone = tr(t, [(JUMPS, 1.0), (JUMPS + .22, 0.0)])          # its shadow goes with it
        if gone > .02:
            patch(C, CARROT_AT[0] + 78, CARROT_AT[1] + 30, 92 * gone, 12 * gone, M["underneath"])
        hop = sum(26 * hump(t, b - .04, b + .24) for _, b in BOUNCE[:2])          # every time he lands it hops a little, too
        if t < JUMPS:
            with C.move((0, 0), (CARROT_AT[0], CARROT_AT[1] - hop), -.09, CARROT_S):
                ac.carrot(C, M)
    if JUMPS <= t < BOOP:                       # up in a bow, once round, into his face
        P = ac.page("x", 0)
        with body.on(P):
            nose = (P.T @ (390, 402, 1.0))[:2]
        k = (t - JUMPS) / (BOOP - JUMPS)
        x, y = mix(CARROT_AT, tuple(nose), k)
        F = ac.page("flying carrot", 3.40, 44)
        F.step = .0008
        with F.move((0, 0), (x, y - 1250 * k * (1 - k)), mix(-.09, -.24 + 2 * math.pi, k), mix(CARROT_S, .52, k)):
            ac.carrot(F, M)
    # the slap: his right hand swings out from before his belly, its back hits the near edge of the pillow, and it swings on
    slap = body.held("L", (HIT[0] + 128 * s, HIT[1] - 30 * s), (-.96, .28), 1, True)
    left = dict(side="L", a=tr(t, L_ARM) if t < SWING[0] else tr(t, [(SWING[0], WIND), (SWING[1], slap, "in"), (LET + .22, THROUGH, "out"), (LET + .50, THROUGH)] + L_AFTER), where="mid0")
    right = dict(side="R", a=tr(t, R_ARM), where="mid0")
    # face
    if t < 1.45:
        brows, still = "worried", "worried"
    elif GASP <= t < SWING[0]:
        brows, still = "up", "oh"
    elif t < 5.0 + WAIT:
        brows, still = ("worried", "up", tr(t, [(1.4, 0.0), (1.9, .5), (4.4, .3)])), "worried"
    elif t < SEEN:
        brows, still = ("calm", "up", tr(t, wait([(5.0, .3), (7.0, .8)]))), "hmm"
    elif t < 8.75 + WAIT:
        brows, still = "up", "smile"
    else:
        brows, still = "up", "oh" if JUMPS + .1 < t < BOOP + .15 else "laugh"
    eyes = "shut" if shut(t, BLINK, .14) else "happy" if BOOP - .06 < t < BOOP + .14 or GIGGLE[0] - .05 < t < GIGGLE[1] or t > 13.6 + WAIT else "open"
    face = dict(eyes=eyes, gaze=tr(t, GAZE), wide=tr(t, WIDE), brows=brows, mouth=mouth_at(t, TALK, still))
    if t >= BOOP:
        q = t - BOOP
        face["nose"] = .30 * math.sin(q * 21) * math.exp(-q * 3.4)
    beat = nod(t, TALK)
    dx, dy = tr(t, SHIFT)
    dy += 5 * beat - 1.5 * br
    lag = (tr(t - .12, HEAD) - tr(t, HEAD)) * .7 + .10 * bounce
    ac.front(M, body, [left, right], tr(t, HEAD) + .006 * br, (.55 * dx, .55 * dy), face, sit_feet(t + UP_LEN, body.lean), EVERY, z=2.15, seed=76, swing=lag, zover=3.22, scarf=.4, chest=(.45 * dx, .45 * dy), turn=tr(t, TURN))
    if BOOP <= t < BOOP + .55:                  # little stars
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
NEAR = (790, 560, 1.16)
HAPPY = (850, 470, 1.55)                    # close to his happy face; from here the camera only goes back, on through scene 05
PARTS = {
    "treppe": Part(STAIRS_LEN, upstairs, lambda t: "treppe" if .15 + t / CLIMB_T < 4.3 else "treppe_zu"),
    "zurueck": Part(BACK_LEN, come, lambda t: "schlafzimmer/000", under=lambda t: True),          # he passes in front of the bed
    "hinauf": Part(UP_LEN, hop_up, lambda t: f"schlafzimmer/{up_view(t):03d}", under=lambda t: t < JUMP[1]),
    "kissen": Part(LEN, find, fund_view, wait([(0, FULL), (4.8, FULL), (6.8, NEAR), (10.6, NEAR), (12.0, HAPPY), (13.6, HAPPY), (17.60, FULL)]),
                   under=lambda t: 1.45 <= t < 3.80),          # while he shrugs his hand passes in front of the bed post
}
