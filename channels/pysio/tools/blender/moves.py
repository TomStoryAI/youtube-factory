"""What Pysio can do, ready to use in every scene: breathe, blink, talk, reach, hop, waddle, climb.

Positions of arms are (elbow x, y, wrist x, y, direction of the mitten x, y) in units of his drawing; names ending in _L
belong to the arm on the left of the picture. How the mitten is rolled follows from its direction (poses.natural); give
"roll" only if he holds something. One hand to his face goes past his belly: pass BEFORE_L / BEFORE_R (where="front" all the way), then the
mitten does not roll at all. Both arms up or out: pass SIDE_L / SIDE_R. Times are seconds. Tables are read with timing.tr().
"""
import math

import numpy as np

import acting as ac
import poses as ps
import props
import speech
from acting import Body
from timing import WINDOW, ease, mean, mix, push, tr

# ================================================================== usual arm positions
REST_L, REST_R = (118, 652, 104, 748, .10, .99), (652, 648, 668, 744, -.06, 1.0)            # sitting, mittens beside him; the arms grow out of the chest
SIDE_L, SIDE_R = (92, 664, 56, 640, -.30, -.95), (700, 664, 726, 640, .30, -.95)            # both arms on the way up or down
WIDE_L, WIDE_R = (94, 646, 22, 652, -.90, .10), (698, 646, 772, 652, .90, .10)            # before SIDE on the way up: the hand goes round in a wide bow, the arm does not fold together
BEFORE_L, BEFORE_R = (112, 672, 186, 650, .97, -.24), (684, 668, 596, 660, -.97, -.24)       # one hand on the way to his face and back
UP_L, UP_R = (98, 470, 66, 330, -.25, -.97), (660, 440, 700, 300, .30, -.95)                # big stretch
OUT_L, OUT_R = (92, 640, 8, 560, -.86, -.50), (690, 636, 776, 548, .88, -.46)
OFF_LC, CHEEK_L = (80, 648, 142, 508, .30, -.95), (92, 640, 170, 484, .45, -.89)            # beside the cheek, on the cheek
OFF_RC, CHEEK_R = (712, 628, 628, 488, -.22, -.97), (700, 620, 596, 462, -.38, -.92)
NEAR_N, NOSE = (690, 648, 576, 488, -.75, -.66), (684, 640, 541, 466, -.78, -.62)           # before and on the empty nose spot: tuck=1, the back of his hand looks at us
OPEN_L, OPEN_R = (104, 694, 236, 652, .62, -.78), (676, 690, 540, 640, -.62, -.78)          # empty mittens in front of him
SHRUG_L, SHRUG_R = (92, 640, 48, 520, -.45, -.89), (680, 640, 724, 520, .48, -.88)
BEG_L, BEG_R = (100, 664, 10, 590, -.72, -.70), (690, 664, 770, 588, .74, -.68)             # asking us: arms wide
# THINK: his open hand at his cheek, tuck=1. White face behind a red mitten: never lay it on the red scarf, there it disappears and only a white stump is left
THINK, POINT_UP = (712, 664, 604, 500, -.42, -.91), (668, 470, 676, 332, .10, -1)
STAND_L, STAND_R = ac.hanging("L", 0)[1], ac.hanging("R", 0)[1]                             # standing, as at the start of waddle()
FLY_L, FLY_R = (88, 540, 0, 470, -.80, -.60), (676, 530, 768, 456, .82, -.57)


# ================================================================== small things that keep him alive
def breath(t, every=2.6):
    return math.sin(t * 2 * math.pi / every)


def shut(t, times, long=.10):
    """Is he blinking?"""
    return any(b <= t < b + long for b in times)


def three(a, b, c, k):
    """a at 0, over b at 1 to c at 2, round the corner at b in a small bow."""
    at = lambda k: mix(a, b, k) if k <= 1 else mix(b, c, k - 1)
    w = min(.15, k, 2 - k)
    return at(k) if abs(k - 1) >= w or w <= 0 else mean([at(k + w * x) for x, _ in WINDOW])


def hump(x, a, b):
    return math.sin(math.pi * min(1.0, max(0.0, (x - a) / (b - a))))


def lift(x, a, b):
    """As hump(), for a foot: it leaves the floor and comes down softly."""
    return hump(x, a, b) ** 1.4


def limit(x, low, high, knee=14.0):
    """x between low and high; it slows down before them instead of stopping dead (and may go 6 further)."""
    if x > high - knee:
        return high - knee + (knee + 6) * math.tanh((x - high + knee) / (knee + 6))
    if x < low + knee:
        return low + knee - (knee + 6) * math.tanh((low + knee - x) / (knee + 6))
    return x


def pats(times, there, away, d=.13, hold=.16):
    """Keys for patting: quick there, short rest, softer back. At 24 pictures a second not faster than d=.13."""
    keys = []
    for t0 in times:
        keys += [(t0 - d, away), (t0, there), (t0 + hold, there), (t0 + hold + d + .05, away)]
    return keys


# ================================================================== talking
VOWEL = speech.WIDTH_HEIGHT


def mouth_at(t, talk, still):
    """talk: from speech.line(). still: his mouth when he is silent."""
    for a, b, v in talk:
        if isinstance(v, speech.Curve) and a - speech.LEAD <= t < b - speech.LEAD:          # measured in the recording
            m = v.at(t)
            if m is None:                                      # a pause inside a line: an open mouth would look as if he went on talking
                return {"oh": "hmm", "laugh": "smile"}.get(still, still) if isinstance(still, str) else still
            if m[1] < speech.SHUT:                             # closed lips keep his mood: a worried mouth must not smile for the length of an m
                return "hmm" if still in ("smile", "laugh", "oh") else still
            return ("talk", *m)
    talk = [r for r in talk if isinstance(r[2], str) and not any(isinstance(c, speech.Curve) and a <= r[0] < b for a, b, c in talk)]
    for a, b, v in talk:
        if a <= t < b:
            if v == "m":
                return "hmm"
            k = .55 + .45 * math.sin(math.pi * (t - a + .02) / (b - a + .04))
            return ("talk", VOWEL[v][0] * (.8 + .2 * k), VOWEL[v][1] * k)
    for (_, a, v), (b, _, _) in zip(talk, talk[1:]):           # between two syllables the lips stay half open: no flutter
        if a <= t < b and b - a < .12 and v != "m":
            return ("talk", VOWEL[v][0] * .92, VOWEL[v][1] * .58)
    return still


def nod(t, talk):
    """A little nod on every syllable, 0 to .5."""
    return sum(.5 * math.sin(math.pi * (t - a) / (b - a)) for a, b, v in talk if a <= t < b and isinstance(v, str) and v != "m")


# ================================================================== hopping down from something
class Hop:
    """From a seat to the floor: crouch, push off, fly, land soft. a, b: picture points of his base."""

    def __init__(self, a, b, start, land, size_a, size_b, high=540):
        self.a, self.b, self.t0, self.t1, self.sa, self.sb, self.high = a, b, start, land, size_a, size_b, high

    def fly(self, t):
        return push((t - self.t0) / (self.t1 - self.t0))

    def base(self, t):
        f = self.fly(t)
        x, y = mix(self.a, self.b, f)
        return x, y - self.high * f * (1 - f) * (1 - .25 * f)

    def size(self, t):
        return mix(self.sa, self.sb, self.fly(t))

    def squash(self, t):
        a, b = self.t0, self.t1
        return tr(t, [(a - .55, 0.0), (a - .12, .10), (a + .08, -.07, "out"), (b, -.04), (b + .17, .15, "out"), (b + .42, -.03), (b + .62, 0.0)])

    def dip(self, t):
        b = self.t1
        return tr(t, [(b, 0.0), (b + .25, 18.0, "out"), (b + .50, -4.0), (b + .68, 0.0)])

    def swing(self, t):
        a, b = self.t0, self.t1
        return tr(t, [(a, 0.0), (a + .2, .16), (b, -.10), (b + .2, .06), (b + .5, 0.0)])

    def feet(self, t):
        x = self.fly(t)
        f = math.sin(math.pi * x)
        return (mix(18, 20, x), 26 * f, .12 * f), (-6, 34 * f, .18 * f), max(0.0, 1 - 1.6 * x)

    def arms(self, t):
        """Both mittens push off beside him, fly up and come down."""
        a, b = self.t0, self.t1
        seat = Body(self.a, self.sa, -.09, .10)
        k = tr(t, [(a, 0.0), (a + .34, 1.0), (b - .10, 1.0), (b + .25, 2.0)])
        l = three(seat.held("L", (self.a[0] - 142, self.a[1] - 62), (-.25, .97), 1), FLY_L, STAND_L, k)
        r = three(seat.held("R", (self.a[0] + 150, self.a[1] - 56), (.25, .97), -1), FLY_R, STAND_R, k)
        return dict(side="L", a=l, where="mid0"), dict(side="R", a=r, where="mid0")


# ================================================================== waddling
def curve(points, n=40):
    p = [np.array(q, float) for q in points]
    p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]
    c = [.5 * (2 * b + (c_ - a) * t + (2 * a - 5 * b + 4 * c_ - d) * t * t + (3 * b - a - 3 * c_ + d) * t ** 3)
         for a, b, c_, d in zip(p, p[1:], p[2:], p[3:]) for t in np.linspace(0, 1, n, endpoint=False)]
    return np.array(c + [p[-2]])


class Way:
    """A way over the floor of a room, in metres. view: name in props.VIEWS.

    size: how big he is drawn (as in poses.py) when he stands at the picture point `at`; everywhere else it follows from the room.
    """

    def __init__(self, view, points, size, at, step=.32, time=.5):
        self.view, self.time = view, time
        self.k = size / props.on_floor(view, *props.floor_at(view, *at))[2]
        self.p = curve(points)
        self.s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(self.p, axis=0), axis=1))])
        self.steps = round(self.s[-1] / step)
        self.seconds = self.steps * time

    def landings(self, begin=0.0, warp=lambda t: t):
        """Seconds at which a foot comes down, for the sound of his steps. begin: when he starts; warp: the linger() he walks with."""
        out, t = [], 0.0
        for k in range(1, self.steps + 1):
            while warp(t) < k * self.time and t < 60:
                t += 1 / 60
            out.append(round(begin + t, 3))
        return out

    def at(self, q):
        """Floor point after q steps."""
        s = min(1.0, max(0.0, q / self.steps)) * self.s[-1]
        return np.array([np.interp(s, self.s, self.p[:, 0]), np.interp(s, self.s, self.p[:, 1])])

    def px(self, xy):
        return np.array(props.on_floor(self.view, *xy)[:2])

    def size(self, xy):
        return self.k * props.on_floor(self.view, *xy)[2]

    def facing(self, begin=None, end=None):
        """Where he looks at every twentieth of a step, in radians: 0 to us, + right, pi away. It follows the way he goes.

        begin, end: the angle in which he stands before the first and after the last step (None: he is on his way).
        Walking sideways he is shown half from the front: a pure profile only passes by while he turns.
        """
        n = self.steps * 20
        p = np.array([self.at(i / 20) for i in range(n + 1)])
        d = np.gradient(np.array([p[max(0, i - 6):i + 7].mean(0) for i in range(n + 1)]), axis=0)
        h = np.degrees(np.unwrap(np.arctan2(d[:, 0], -d[:, 1])))
        g = np.sign(h) * np.interp(np.abs(h), [0, 40, 80, 103, 113, 140, 180], [0, 26, 48, 58, 138, 160, 180])
        q = np.arange(n + 1) / 20
        if begin is not None:
            g = np.where(q < .7, math.degrees(begin), g)
        if end is not None:
            g = np.where(q > self.steps - .7, math.degrees(end), g)
        w = np.exp(-(np.arange(-24, 25) / 20 / .36) ** 2 / 2)
        return np.radians(np.convolve(np.pad(g, 24, mode="edge"), w / w.sum(), mode="valid"))

    def feet(self, q, body, ahead=.40):
        """Shifts of both feet. A foot stands still while it carries him, then swings past the other one."""
        shifts = []
        for side in (0, 1):                      # left foot lands on even steps, right foot on odd ones
            k = math.floor((q + side) / 2) * 2 - side          # last landing of this foot
            x = q - k                            # 0..2 since then: stands for 1, swings for 1
            where, up = (k + ahead, 0.0) if x < 1 else (k + ahead + 2 * ease(x - 1), lift(x, 1, 2))
            x_, y_ = self.px(self.at(min(self.steps, max(0.0, where))))
            here = body.local((x_, y_ - 12 * body.s / .66))
            shifts.append((here[0] - ac.BASE[0], here[1] - ac.BASE[1] - 38 * up, (-.22 if side else .16) * up - body.lean))        # flat on the floor, however he rolls
        return shifts


def linger(t, begin, end, more):
    """Time that runs slower from `begin` to `end`: that stretch lasts `more` seconds longer, softly in and out.

    For a waddle() in which he turns half round: more than about 12 degrees from one picture to the next look like a cut."""
    return t - more * ease((t - begin) / (end - begin + more))


def waddle(M, way, t, begin=0.0, end=None, seed=15, gaze=None, blinks=(1.15,), mouth="smile", brows="up"):
    """He waddles along `way`; t seconds after the first step. He rolls from foot to foot and looks where he goes.

    begin, end: how he stands before and after (0: to us, None: he comes from or goes out of the picture), see Way.facing().
    gaze: table over steps, else he looks ahead, once at us, ahead again. blinks: in steps.
    """
    q = min(t / way.time, way.steps)
    key = begin, end
    if key not in way.__dict__.setdefault("turns", {}):
        way.turns[key] = way.facing(begin, end)
    line = way.turns[key]
    face_to = lambda x: float(np.interp(x * 20, np.arange(len(line)), line))
    phi, look = face_to(q), face_to(q + .30)
    at = way.at(max(0.0, q - .46 * math.sin(2 * math.pi * q) / (2 * math.pi)))        # he waits a little over each foot, then swings on
    s, px = way.size(at), way.px(at)
    ph = q * math.pi
    live = (ease(q) if begin is not None else 1.0) * (ease(way.steps - q) if end is not None else 1.0)          # 0 while he still stands
    side = -math.sin(ph + .30) * live                  # left foot carries him: he rolls to the left, then to the right
    late = -math.sin(ph - .35) * live                  # head, scarf and bobble come after
    c, sn = math.cos(phi), math.sin(phi)
    roll = side * math.copysign(max(.35 * math.tanh(abs(c) / .12), abs(c)), c)          # softly through zero: in profile he would jump to the other side
    body = Body((px[0] + roll * 17 * s, px[1] - 12 * s / .66 - abs(math.sin(ph)) * 15 * live * s), s, .10 * roll + .045 * sn * live, .026 * math.cos(2 * ph) * live)
    ac.ground(M, px[0], px[1], s)
    feet = [(limit(x, -78, 78) * live, limit(y, -46, 40) * live, r * live) for x, y, r in way.feet(q, body)]
    swing = 74 * math.sin(ph - .15) * live
    look_ = tr(q, gaze or [(0, (9, -2)), (1.0, (9, -2)), (1.4, (0, -2)), (2.6, (0, -2)), (3.0, (8, -3))])
    closed = any(b < q < b + .25 for b in blinks)
    ac.turned(M, body, phi, (swing, -swing), head=.05 * live + .10 * late * max(.4, abs(c)) + .03 * (1 - live), shift=(6 * late, 0), face=dict(eyes="shut" if closed else "open", gaze=look_, brows=brows, mouth=mouth),
              feet=feet, scarf=-.14 * late, seed=seed, bob=-16 * late, look=look, arms_at=ac.arms_with(look))


# ================================================================== climbing stairs, seen from behind
# picture points and distance of the middle of each tread, and of the handrail above it (from set_bedroom.py)
TREAD = [(872, 1113, 2.84), (868, 986, 3.08), (888, 879, 3.30), (930, 786, 3.50), (986, 706, 3.67), (1054, 634, 3.79), (1130, 567, 3.84), (1210, 500, 3.82), (1291, 432, 3.75), (1370, 357, 3.62), (1444, 273, 3.43)]
RAIL = [(559, 851), (586, 726), (654, 631), (747, 556), (853, 494), (968, 438), (1089, 384), (1215, 326), (1345, 260), (1479, 180), (1600, 90)]


def on_table(i, table):
    i = min(max(i, 0.0), len(table) - 1.001)
    return mix(table[int(i)], table[int(i) + 1], i - int(i))


def raised(s, a, b, k):
    """From the hanging arm a to the arm b with its mitten up, on the left of the picture. The arm swings round shoulder and elbow, outwards.
    Do not simply mix() such arms: elbow and wrist then go in straight lines, the forearm shrinks half-way and flips over."""
    def parts(q):
        x, y = np.subtract(q[:2], s[:2]), np.subtract(q[2:4], q[:2])
        return [(math.hypot(*v), math.atan2(v[1], v[0])) for v in (x, y, q[4:])]
    out = []
    for i, ((l0, a0), (l1, a1)) in enumerate(zip(parts(a), parts(b))):
        turn = (a1 - a0) % (2 * math.pi) if i else (a1 - a0 + math.pi) % (2 * math.pi) - math.pi          # forearm and fingers: down, out, up
        n, w = mix(l0, l1, k), a0 + turn * k
        out.append((n * math.cos(w), n * math.sin(w)))
    e = s[0] + out[0][0], s[1] + out[0][1]
    return (*e, e[0] + out[1][0], e[1] + out[1][1], *out[2])


def raised_beside(s, a, b, k, near=(.38, .80)):
    """From the hanging arm a to the arm b with its mitten up, on the right of the picture, past the outside of his body: the mitten never
    touches scarf or face. Half-way the arm points towards us: near says how much shorter upper arm and forearm look then, so that the
    mitten stays close to him (a door post beside him would cut it off)."""
    out = []
    for p, q, n in ((s[:2], 0, near[0]), (None, 2, near[1]), (None, 4, 0)):
        x, y = [np.subtract(v[q:q + 2], p if p else v[q - 2:q] if q < 4 else (0, 0)) for v in (a, b)]
        a0, a1 = math.atan2(x[1], x[0]), math.atan2(y[1], y[0])
        w = a0 + ((a1 - a0 + math.pi) % (2 * math.pi) - math.pi if q == 0 else -((a0 - a1) % (2 * math.pi))) * k          # forearm and fingers: down, out, up
        r = mix(math.hypot(*x), math.hypot(*y), k) * (1 - n * math.sin(math.pi * k))
        out.append((r * math.cos(w), r * math.sin(w)))
    e = s[0] + out[0][0], s[1] + out[0][1]
    return (*e, e[0] + out[1][0], e[1] + out[1][1], *out[2])


def winding(q):
    """How far he is turned after q steps up the winding stair, seen from behind."""
    return math.radians(tr(q, [(0, 182), (1.5, 172), (4.5, 150), (8.0, 128)]))


def on_step(M, k, treads, t, there, back, talk=(), up=(), blinks=(), near=1.98, seed=16):
    """He stops on step k (a whole number) and turns to us, says something and turns back; before and after comes climb().

    there, back: (from, to), when he turns. up: how far his right hand (on the right of the picture)
    points up the stairs, a table; it rises and sinks close beside him, between scarf and door post (see raised_beside)."""
    away = lambda t: tr(t, [(there[0], 1.0), (there[1], 0.0), (back[0], 0.0), (back[1], 1.0)])
    u, b = away(t), treads[k]
    phi, look = winding(k) * u, winding(k) * (away(t + .10) if t < back[1] - .10 else mix(away(t + .10), u, ease((t - back[1] + .10) / .10)))
    if t < there[0] + .10:
        look = mix(winding(k), look, ease((t - there[0]) / .10))
    s, beat = near / b[2], nod(t, talk)
    sq = .030 * (hump(t, *there) + hump(t, *back)) - .012 * beat
    k = tr(t, up) if up else 0
    body = Body((b[0], b[1] - 6), s, .03 * u - .040 * math.sin(math.pi * k), sq)          # while his hand passes the post he leans away from it
    ac.ground(M, b[0], b[1] + 6, s, .8)
    hold = {}
    if k > 0:
        s0, a0, _, _ = ac.hanging("R", 0, 0, .9)
        a = raised_beside(s0, a0, POINT_UP, k)
        hold["R"] = a, ps.natural("R", a[4:]), 1.0
    face = dict(eyes="shut" if shut(t, blinks, .14) else "open", gaze=(0, -2), brows="up", mouth=mouth_at(t, talk, "smile"))
    ac.turned(M, body, phi, (0, 0), (.75, .9), mix(-.03, .05, u) + .02 * math.sin(t * 2.4) * (1 - u), (8 * u, mix(5 * beat, -2 + 180 * max(0, sq) * u, u)), face=face,
              feet=((0, 6 / s, 0), (0, 6 / s, -.08)), seed=seed, look=look, hold=hold or None, ahead=("R",) if phi > math.radians(135) else ())


def climb(M, q, treads, rail, near=1.98, grab=2.60, take=.90, ahead=((0, 1.30), (3.0, 1.15), (4.0, 1.15), (4.6, 1.80), (8.0, 1.80)), seed=16):
    """q steps up. treads: picture x, y and distance of the middle of each step; rail: the handrail above it.

    near: his size times the distance. From step `grab` on he reaches forward on every step, takes the rail before him and pulls
    himself up to it: only when he is well past the door post, otherwise the post cuts the hand off. take: how many steps the reaching lasts. ahead: how many steps before him
    his mitten takes the rail; from step 4 on so far that his body hides it all the time, otherwise it peeks out and vanishes on every step.
    """
    k, x = int(q), q - int(q)
    first = k % 2                               # which foot goes first: they take turns
    b = on_table(k + ease((x - .22) / .50), treads)            # the body follows the first foot
    s = near / b[2]
    sq = .035 * hump(x, 0, .24) - .03 * hump(x, .24, .64) + .045 * hump(x, .72, 1)
    side = (1 if first else -1) * hump(x, 0, .9)
    body = Body((b[0] + 9 * side, b[1] - 6), s, .085 * side + .03, sq)

    def foot_on(i, up):
        p = on_table(i, treads)
        return (p[0] - body.base[0]) / s * .6, limit((p[1] - body.base[1]) / s, -120, 46) - up
    lead = foot_on(k + ease(x / .42), 46 * lift(x, 0, .45))
    trail = foot_on(k + ease((x - .48) / .38), 22 * lift(x, .48, .86))
    fl, fr = (trail, lead) if first else (lead, trail)
    ac.ground(M, b[0], b[1] + 6, s, .8)
    # he goes up a winding stair: he turns to the right with it
    phi = winding(q)
    # first the mitten goes forward, then it stays on the rail while he comes up to it. From behind his right arm (R) is on the left.
    kh = math.floor(q + .06)                    # the hand starts a little before the foot; its own count, else it jumps when k changes
    h = on_table(kh - 1 + ease((q + .06 - kh) / .34) + tr(q, ahead), rail)
    shoulder = ac.hanging("R", phi)[0][:2]
    w = body.local((h[0] - 6 * s / .6, h[1] + 34 * s / .6))
    c, sn = math.cos(-body.lean), math.sin(-body.lean)
    d = (.05 * c + 1.0 * sn, .05 * sn - 1.0 * c)          # the fingers reach over the rail
    kk = min(1.0, max(.55, math.dist(w, shoulder) * 1.28 / 308))
    e = ac.reach(shoulder, w, -1, 158 * kk, 150 * kk)
    swing = 60 * math.sin(q * math.pi)
    s0, a0, roll, _ = ac.hanging("R", phi, -swing, .9)
    up = ease((q - grab) / take)
    ac.turned(M, body, phi, (swing, -swing), (.75, .9), .05 + .06 * side, (8, -2 + 180 * max(0, sq)), feet=((fl[0], fl[1], 0), (fr[0], min(30, fr[1]), -.08)), seed=seed, bob=-12 * side,
              hold={"R": (raised(s0, a0, (*e, *w, *d), up), mix(roll[0], ps.natural("L", d), up), 1.0)}, ahead=("R",))
