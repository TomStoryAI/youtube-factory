"""The shadow film, as the owner wants it (2027-01-01): "first everything is happy but there is only a cat shadow. The man does not have a shadow,
so the man slowly fades into his shadow, and the cat waits for a few seasons and then lays down and becomes a shadow herself."
And: "a young boy strokes a kitten while in the background we have shadows of the two old ones."
Then boy and kitten fade into the old two, and the last picture leads into the first one: the film runs in a circle.

He sits on the left, she on the right, the sun stands low on the left: both shadows fall to the right on the wall.
A shot in LAYERS is rendered more than once with the same movement; make.py melts one layer into the next:
  A  he is there, without a shadow      C  body and shadow      B  only the shadow
"""
import math

import cat as C
import props as P
import stage
from films import S, WB, bump
from props import V, Z, drift, keys, man, mix, on_cat

HE, SHE, SIZE = -.44, .05, .38
SUN = (-33, 13)
DAY = dict(P.WALL, sun=(*SUN, 3.9, "#ffe0b8"), exposure=.0, sky=("#6f9fd0", "#cfe0ea", "#fff0d4"), lamps=[("fill", (1.6, -4.8, 2.2), 3.4, 120, "#d2def5")], ground=("#4f6a2c", "#64823a"), grass=("#5d8a35", "#a8c860"))
EVENING = dict(P.WALL, sun=(*SUN, 4.3, "#ffad60"))
AUTUMN = dict(P.WALL_AUTUMN, sun=(*SUN, 4.2, "#ffc27c"), fall=("leaf", 40, .026, .30, ["#d98a34", "#b9561f", "#e0a94a"]))
WINTER = dict(P.WALL_SNOW, sun=(*SUN, 3.6, "#ffe3c4"), sun_soft=1.2, lamps=[("fill", (-2.0, -4.8, 3.0), 4, 110, "#c9d8f4")], exposure=.0)
SPRING = dict(DAY, fall=("leaf", 46, .015, .32, ["#ffe4ea", "#ffc9d6", "#fff4f4"]))
LAST = dict(P.WALL, sun=(-33, 7, 4.0, "#ffa860"), lamps=[("fill", (-1.2, -4.8, 1.7), 3.4, 105, "#ffe2c8")])

LAYERS = {"hope": [["H", 0, 7.6], ["P", 5.8, 99]], "turn": [["A", 0, 2.8], ["C", 1.1, 5.0], ["B", 3.1, 99]], "becomes": [["C", 0, 2.9], ["B", 0.9, 99]]}


# ------------------------------------------------------------------ the toy: a stick, a string, a red feather
class Toy:
    def __init__(self):
        wood, red, thread = stage.plain("stick", "#8a5a34", .6), stage.plain("feather", "#d3271f", .7), stage.plain("thread", "#efe6d2", .8)
        self.stick = stage.tube("stick", [(0, 0, -.5), (0, 0, .5)], [.0085, .0040], wood, 8)
        self.line = stage.tube("thread", [(0, 0, -.5), (0, 0, .5)], [.0022, .0022], thread, 6)
        v, f = [], []
        for k in range(5):          # five soft blades
            a = math.tau * k / 5
            d, e = V((math.cos(a), math.sin(a), 0)), V((-math.sin(a), math.cos(a), 0))
            at = len(v)
            for q, w, z in ((.002, .004, .0), (.020, .016, -.030), (.028, .017, -.062), (.026, .003, -.092)):
                v += [d * q - e * w + V((0, 0, z)), d * q + e * w + V((0, 0, z))]
            f += [(at + 2 * i, at + 2 * i + 1, at + 2 * i + 3, at + 2 * i + 2) for i in range(3)]
        self.feather = stage.mesh("feather", v, f, red)
        self.knot = stage.ball("knot", (.013, .013, .013), red)
        self.parts = [self.stick, self.line, self.feather, self.knot]

    def hold(self, hand, tip, end, swing=(0, 0)):
        self.stick.matrix_world = C.span(hand, tip)
        self.line.matrix_world = C.span(end, tip)
        for o in (self.feather, self.knot):
            m = C.rot(swing[1], 0, swing[0])
            m.translation = V(end)
            o.matrix_world = m
        self.knot.matrix_world = self.knot.matrix_world @ C.Matrix.Scale(.013, 4)

    def lies(self, x=-.28, y=-.13, turn=math.radians(184)):
        """It lies on the bench, the feather at x."""
        c, s = math.cos(turn), math.sin(turn)
        at = lambda u, w, z: V((x + u * c - w * s, y + u * s + w * c, Z + z))          # noqa: E731
        self.stick.matrix_world = C.span(at(.46, .02, .007), at(.10, .05, .007))
        self.line.matrix_world = C.span(at(.0, 0, .012), at(.10, .05, .007))
        m = C.rot(0, math.degrees(turn), 0) @ C.Matrix.Rotation(math.radians(84), 4, "Y")
        m.translation = at(0, 0, .022)
        self.feather.matrix_world = m
        self.knot.matrix_world = C.Matrix.Translation(at(0, 0, .016)) @ C.Matrix.Scale(.013, 4)


def seen(things, camera=True, shadow=True):
    for o in things:
        o.visible_camera, o.visible_shadow = camera, shadow


# ------------------------------------------------------------------ the game
BATS, LEAPS = (.06, .85, 1.45, 3.45, 4.15, 4.75), (2.35,)
UP = dict(rise=1.0, tail=(.55, .35, .15, .0, -.25, -.45, -.5, -.4))
HAPPY = dict(C.SIT, **UP)
BEG = dict(HAPPY, hip=(0, .06, .20), chest=(0, -.03, .53), head=(0, -.10, .82), turn=(-10, 0, 0))


FLIGHT, HIGH = .40, .19          # seconds in the air and metres: this is real gravity, 8 * .19 / .40 ** 2 = 9.5
CROUCH = dict(HAPPY, hip=(0, .07, .175), chest=(0, -.05, .36), head=(0, -.14, .60), turn=(-20, 0, 0))


def flies(t):
    """How high she is; the edges are rounded, because legs push and catch."""
    h = 0
    for d in (-.04, -.02, 0, .02, .04):
        for a in LEAPS:
            u = (t + d - a) / FLIGHT
            h += 4 * HIGH * u * (1 - u) / 5 if 0 < u < 1 else 0
    return h


ROD, STRING = .34, .33          # from his fist to the tip, from the tip to the feather: neither ever changes


def tip_of(t):
    """The tip of the rod. He lifts it, and she jumps."""
    lure = sum(bump(t, a - .75, a - .28, a + .30, a + .95) for a in LEAPS)
    return V((SHE - .185 + .014 * math.sin(t * 1.9 + .6) + .020 * lure, -.18, Z + .310 + STRING + .014 * math.sin(t * 2.7) + .19 * lure)), lure


def game(t):
    """Where the feather is and what she does with it."""
    at, yaw = V((SHE, -.01, Z)), -24
    high = flies(t)
    reach = sum(bump(t, a - .18, a + .20, a + .24, a + .58) for a in LEAPS)
    low = max([bump(t, a - .50, a - .18, a - .16, a + .14) for a in LEAPS] + [.8 * bump(t, a + FLIGHT - .05, a + FLIGHT + .09, a + FLIGHT + .12, a + FLIGHT + .48) for a in LEAPS])
    tip, lure = tip_of(t)
    push = sum((1 - math.exp(-(t - a) * 14)) * math.exp(-(t - a) * 2.2) * math.cos((t - a) * 5.4 - 1.2) for a in (*BATS, *(x + .20 for x in LEAPS)) if t > a)
    swing = -.24 * push + .05 * math.sin(t * 1.9)          # a pendulum: 5.4 is the real beat of a string of 33 cm
    toy = tip + V((math.sin(swing), .25 * math.sin(swing), -math.cos(swing))) * STRING
    at.z += high
    p = C.mix(C.mix(HAPPY, BEG, .35 + .55 * reach), CROUCH, low)
    look = C.rot(0, yaw).inverted() @ (toy - at) / SIZE
    rest = C.rot(0, yaw).inverted() @ (tip - V((0, 0, STRING)) - at) / SIZE          # she aims where the feather hangs, it flies off when she hits it
    p["turn"] = (p["turn"][0] + 1 - 10 * lure, -12 + 5 * math.sin(t * 1.9), 5 * math.sin(t * 2.3))
    each = [bump(t, a - .30, a - .04, a + .08, a + .42) for a in BATS]
    swipe = sum(k * keys(t, (a - .10, 0.), (a + .12, 1.)) for k, a in zip(each, BATS)) / sum(each) if sum(each) > 1e-6 else .5          # from her side through the feather
    rest.z = min(rest.z, .80)          # while she comes down her paws stay below her chin
    want = rest + V((.085 - .15 * swipe, .07 - .05 * reach, -.14 + .07 * reach))
    hit = 1 - (1 - reach) * math.prod(1 - k for k in each)
    p["fr"] = tuple(V(p["fr"]).lerp(want, hit))
    p["fl"] = tuple(V(p["fl"]).lerp(rest + V((.20, .0, -.10)), reach))
    p["elbow"] = dict(r=(V((-.19, -.20, .43 + .03 * reach)), hit), l=(V((.12, -.21, .43 + .03 * reach)), reach))
    hang = high / HIGH
    for n, x in (("hl", .15), ("hr", -.15)):          # the hind legs hang while she flies
        p[n] = tuple(V(p[n]).lerp(V((x, -.02, -.12)), hang))
    gaze = (max(-16, min(6, look.x * 30)), 2 + 8 * lure)
    return dict(p=p, at=at, yaw=yaw, lid=0, sad=0, pupil=.98, gaze=gaze, ears=.25 * low, wag=1.6, blink=False), toy, swing


def rests_L(b):
    """His left hand on his left thigh, the elbow beside him: in front of the belly the forearm would go through his body."""
    return b.grip("L", (HE + .285, -.185, .661), (.66, -.75, -.16), (.0, .0, -1), curl=.30, pole=V((.85, .30, -1)))


def profile(b, t, look, R=None, L=None, face=None, chest=(12, 6, 4), yaw=40, turn=.66, breath=5, wear=(), head=(0, 0, 0)):
    lap = b.grip("R", (HE - .03, -.34, .635), (.5, -.85, -.05), (0, 0, -1), curl=.35)
    man(b, t, HE, yaw, look=look, turn=turn, R=R or lap, L=L or rests_L(b), face=face or dict(smile=.9, part=.2), chest=chest, breath=breath, wear=wear, head=head)


def plays(b, w, t):
    """He lets the feather dance, she hunts it."""
    g, toy, swing = game(t)
    w["cat"].pose(t=t, **g)
    tip, lure = tip_of(t)
    lean = mix(25, 24, lure) + 1.5 * math.sin(t * 1.9)
    way = V((math.sin(math.radians(lean)), .06, math.cos(math.radians(lean)))).normalized()
    hand = tip - way * ROD
    w["toy"].hold(hand - way * .075, tip, toy, (-math.degrees(swing), 0))
    # like a fishing rod: the forearm points forward, the fist closes around the wood, the thumb is on top
    ahead = V((.42, -.90, .05 + .15 * lure))
    ahead = (ahead - way * way.dot(ahead)).normalized()
    grip = b.grip("L", hand, ahead, way.cross(ahead) * -1, curl=(.75, .80, .84, .86, .88), pole=V((.85, .30, -1)))
    joy = .5 + .5 * math.sin(t * 2.1)
    profile(b, t, look=V(w["cat"].crown()) + V((0, 0, -.06)), L=grip, chest=(10 + 3 * joy - 9 * lure, 6, 3 + 2 * joy - 5 * lure), face=dict(smile=1, part=.25 + .25 * joy), wear=[w["cap"]])


# ------------------------------------------------------------------ building a shot
VINES = dict(green={}, spring=dict(leaves=("#5f8f36", "#a3c765"), many=700, bloom=(("#f58fae", 90), ("#ffe3ea", 80))),
             autumn=dict(leaves=("#b5541c", "#e0a23a"), many=520, bloom=(), front=(("#d98a34", 8),)), snow=dict(leaves=("#6b5a48", "#e9eff8"), many=130, bloom=(), front=(), twigs=True))


def things(snow=False, old=0.0, thin=1.0, vine="green"):
    def build(st):
        P.garden_wall(st, snow, SUN[0])
        w = dict(cat=C.Cat(SIZE, old=old, thin=thin), cap=P.Cap(), toy=Toy(), vine=P.Vine(**VINES[vine]))
        if snow:
            w["snow"] = P.Snow(w["cat"])
        return w
    return build


def body(who, w):
    return [*who[0].objects, *w["cap"].parts]


def strokes(b, w, t, much=1.0, face=None, lean=0.0):
    """His left hand on her head."""
    c = w["cat"].crown()
    profile(b, t, look=c + V((0, 0, -.08)), L=on_cat(b, w["cat"], t, much, side="L", lift=.010), chest=(14 + 3 * lean, 9, 7), face=face, wear=[w["cap"]])


# ------------------------------------------------------------------ the shots
def play(st, who, w, t):
    seen(body(who, w), True, False)
    seen(w["toy"].parts, True, False)
    plays(who[0], w, t)


def paw_up(p, k, t, side="l"):
    """She lifts a paw and waves: the elbow stays beside her chest, only the lower half goes to and fro."""
    s = 1 if side == "l" else -1
    elbow = V((s * .27, -.05, .53))
    a = math.radians(49 + 15 * math.sin(t * 8.2) * k)
    up = elbow + V((s * math.sin(a), -.10, math.cos(a))) * .35 - V((0, 0, .05))
    over = V((s * .30, -.30, .25))          # on the way up the paw goes round the cheek, not through it
    rest = V(p["f" + side])
    p["f" + side] = tuple(rest.lerp(over, k).lerp(over.lerp(up, k), k))
    p["elbow"] = {side: (elbow, k)}
    return p


def hello(answer):
    """She sits with her back to us and waves at the wall. answer False: he waves too, but on the wall nobody does. True: only the wall waves back."""
    def act(st, who, w, t):
        seen(body(who, w), not answer, answer)
        w["toy"].lies(.40, -.10, 0)
        a, b_ = (.35, 1.9) if not answer else (.35, 1.5)
        k = bump(t, a, a + .35, b_ - .3, b_)
        turn = keys(t, (2.0, 0.), (2.5, 1.), (3.6, 1.), (4.1, .0)) if not answer else 0
        happy = keys(t, (2.2, 0.), (2.8, 1.)) if answer else 0
        p = dict(C.SIT, turn=(-10, mix(-8, 58, turn), mix(4 * math.sin(t * 2) + 7 * k, 12, turn)))
        p = paw_up(p, max(k, .95 * bump(t, 2.6, 3.0, 3.9, 4.2) if answer else 0), t, "r")          # seen from behind her right paw is on the right
        w["cat"].pose(p, t, (SHE, .0, Z), 172, tilt=(0, -2.5 * k), lid=0, pupil=.9, ears=mix(.15, 0, happy), wag=.6 + 1.2 * happy, blink=False)
        b = who[0]
        start = 1.45 if not answer else 1.7
        wave = keys(t, (start, 0.), (start + .5, 1.), (start + 1.9, 1.), (start + 2.4, 0.))
        s = math.sin(t * 7.5)
        high = b.grip("L", V((HE + .40 + .05 * s, -.10, 1.22)), (.20 + .35 * s, .0, 1), (.35, -.9, .0), curl=.08, pole=V((.85, .30, -1)))
        wall = V((.55, .9, .95))
        see = mix(wall, V(w["cat"].crown()), keys(t, (2.3, 0.), (2.9, 1.)))
        profile(b, t, look=see, turn=.55, L=mix(rests_L(b), high, wave), chest=(8, 4, 2), face=dict(smile=.85, part=.2), wear=[w["cap"]])
    return act


def turn(st, who, w, t):
    """Evening. First his shadow comes, then he goes."""
    layer = w.get("layer", "A")
    seen(body(who, w), layer != "B", layer != "A")
    w["toy"].lies(.40, -.10, 0)
    gone = keys(t, (4.7, 0.), (5.3, 1.))
    k = .5 + .5 * math.sin(t * 2.3 + .6)
    w["cat"].pose(dict(C.SIT, turn=(mix(-9, 4, gone), mix(-16, -40, gone), mix(-7 - 7 * k, 0, gone))), t, (SHE, 0, Z), -14, lid=mix(mix(.35, 1, keys(t, (.3, 0.), (1.1, 1.))), .0, gone), sad=mix(.1, 1, gone), ears=mix(.15, .35, gone), pupil=.92, wag=.8 * (1 - gone), blink=False)
    strokes(who[0], w, t, 1 - .6 * gone, dict(smile=.8, shut=.35), lean=k)


def alone(st, who, w, t):
    """The place beside her is empty."""
    seen(body(who, w), False, True)
    w["toy"].lies(.40, -.10, 0)
    a = keys(t, (.3, 0.), (.9, 1.))
    b = keys(t, (1.5, 0.), (2.2, 1.))
    w["cat"].pose(dict(C.SIT, turn=(mix(4, 16, a) - 22 * b, -40 - 14 * a + 10 * b, 0)), t, (SHE, 0, Z), -24, lid=0, sad=1, ears=.25 + .3 * b, pupil=.95, blink=False)
    profile(who[0], t, look=V(w["cat"].crown()), wear=[w["cap"]])


def brings(st, who, w, t):
    """Autumn. She pushes the toy to his empty place: play with me."""
    seen(body(who, w), False, True)
    k = keys(t, (.55, 0.), (1.55, 1.))
    x = mix(-.10, -.20, k)
    w["toy"].lies(x)
    down = keys(t, (.0, .8), (.45, 1.), (1.6, 1.), (2.2, 0.))
    bow = dict(C.SIT, chest=(0, -.10, .41), head=(0, -.27, .59), turn=(26, 0, 0), hip=(0, .06, .20))
    p = C.mix(dict(C.SIT, turn=(-16, 8, 8)), bow, down)
    at, yaw = V((SHE, -.01, Z)), -48          # she stays where she sits, only her paw pushes
    want = C.rot(0, yaw).inverted() @ (V((x + .035, -.125, Z + .030)) - at) / SIZE
    k = bump(t, .05, .5, 1.6, 2.2)
    p["fr"], p["elbow"] = tuple(V(p["fr"]).lerp(want, k)), dict(r=(V((-.13, -.20, .27)), k))
    w["cat"].pose(p, t, at, yaw, lid=.03, sad=1, ears=.25, pupil=.95, gaze=(0, 8 * (1 - down)), blink=t > 2.4)
    profile(who[0], t, look=V(w["cat"].crown()), wear=[w["cap"]])


def sits(back=False, snow=0.0):
    """She waits beside the shadow."""
    def act(st, who, w, t):
        seen(body(who, w), False, True)
        w["toy"].lies()
        if back:
            p, yaw = dict(C.SIT, turn=(-8, -10 + drift(t, 2, size=4), mix(0, 9, keys(t, (.8, 0.), (1.9, 1.))))), 172
        else:
            p, yaw = dict(C.SIT, turn=(4, -26 + drift(t, 3, size=4), -4)), -12
        w["cat"].pose(p, t, (SHE, 0, Z), yaw, lid=.28, sad=1, ears=.45, pupil=.85, wag=.3)
        if snow:
            w["snow"].follow(snow)
        profile(who[0], t, look=V(w["cat"].crown()), wear=[w["cap"]])
    return act


def lies_down(st, who, w, t):
    """Old. She lies down beside him."""
    seen(body(who, w), False, True)
    w["toy"].lies()
    sink = keys(t, (.5, 0.), (2.1, 1.))
    p = C.mix(dict(C.SIT, turn=(4, 14, 0)), C.SLEEP, sink)
    p["turn"] = (mix(4, 3, sink), mix(14, -4, sink), mix(0, -8, sink))
    w["cat"].pose(p, t, (SHE, -.01, Z), -46, lid=keys(t, (1.2, .25), (2.4, .5), (3.0, .5), (3.9, 1.)), sad=.5, ears=.3, breath=1.5, blink=False)
    profile(who[0], t, look=V(w["cat"].crown()), wear=[w["cap"]])


def becomes(st, who, w, t):
    """Her body goes, her shadow stays, gets up and is young again."""
    layer = w.get("layer", "C")
    seen(body(who, w), False, True)
    seen(w["cat"].all, layer == "C", True)
    w["toy"].lies()
    rise = keys(t, (3.0, 0.), (3.9, 1.))
    nod = bump(t, 3.9, 4.15, 4.25, 4.6)
    p = C.mix(C.SLEEP, C.SIT, rise)
    p["turn"] = (mix(3, -6, rise) - 8 * nod, mix(-4, -18, rise), mix(-8, -7 - 7 * math.sin(t * 2.3) * keys(t, (4.9, 0.), (5.3, 1.)), rise))
    w["cat"].pose(p, t + 4.5, (SHE, -.01, Z), mix(-46, -18, rise), lid=1 if rise < .3 else .1, sad=.5, ears=mix(.4, 0, rise), breath=mix(.6, 1, rise), wag=1.5 * rise, blink=False)
    touch = keys(t, (4.0, 0.), (4.8, 1.))
    b = who[0]
    profile(b, t, look=V(w["cat"].crown()), L=mix(rests_L(b), dict(on_cat(b, w["cat"], t, touch, side="L", lift=.010), pole=V((.50, .45, -1))), touch), chest=(12 + 2 * touch, 6 + 3 * touch, 4 + 3 * touch), wear=[w["cap"]])


def new_ones(st):
    w = things(vine="green")(st)
    w["kitten"] = C.Cat(.20, kitten=1, tag="young")
    return w


def again(st, who, w, t):
    """The two old ones are back and play, and this runs into the first picture of the film."""
    play(st, who, w, t - ROUND)


def hope(st, who, w, t):
    """Years later. A boy strokes a kitten, and behind them the two old ones do the same (the owner's ending).
    Boy and kitten have no shadow of their own: the wall belongs to the old pair."""
    seen([*body(who, w), *w["cat"].all], False, True)
    kit, boy = w["kitten"], who[1]
    seen([*boy.objects, *kit.all], True, False)
    w["toy"].lies(.34, -.10, 0)
    k = .5 + .5 * math.sin(t * 2.3 + .6)
    w["cat"].pose(dict(C.SIT, turn=(-9, -16, -7 - 7 * k)), t, (SHE, 0, Z), -14, lid=.9, ears=.15, wag=1, blink=False)
    strokes(who[0], w, t, 1, lean=k)
    sees = bump(t, .5, 1.1, 2.3, 3.0)          # the kitten looks round at the wall, then enjoys the hand
    calm = keys(t, (3.0, 0.), (3.8, 1.))
    kit.pose(dict(C.SIT, turn=(mix(-10, -14, sees), mix(-14, 62, sees), mix(-6 - 8 * k, 0, sees))), t, (-.145, -.03, Z), -6, lid=mix(.0, .85, calm), pupil=.95, ears=.0, wag=1.2, blink=False)
    joy = keys(t, (.0, .6), (3.6, 1.))
    man(boy, t, -.47, 16, look=V(kit.crown()) + V((0, 0, -.02)), turn=.62, L=on_cat(boy, kit, t, .9, side="L"), R=P.in_lap(boy, -.58, "R"), face=dict(smile=joy, part=.2 * joy), chest=(13, 5, 4))


W = ["him76"]
CRISP = .10          # hardly any brush, so that one sees every hair as in our other films
VIEW = (1.46, -.33, 1.42, -.31, .04, .04)
NEAR = (1.54, -.37, 1.50, -.35, .07, .08)          # wide enough for the paw of her shadow
ROUND = 7.8          # the whole film is 50.4 seconds, 42 bars of the waltz
FILM5 = [
    S("play", 5.2, mood={**DAY, **WB}, who=W, paint=CRISP, build=things(), act=play, view=VIEW),
    S("hello", 4.3, mood={**DAY, **WB}, who=W, paint=CRISP, build=things(), act=hello(False), view=NEAR),
    S("turn", 6.0, mood={**EVENING, **WB}, who=W, paint=CRISP, build=things(), act=turn, view=VIEW),
    S("alone", 2.6, mood={**EVENING, **WB}, who=W, paint=CRISP, build=things(), act=alone, view=(1.10, -.10, 1.02, -.05, .02, .02)),
    S("answer", 4.6, mood={**EVENING, **WB}, who=W, paint=CRISP, build=things(), act=hello(True), view=NEAR),
    S("brings", 3.6, mood={**AUTUMN, **WB}, who=W, paint=CRISP, build=things(old=.3, vine="autumn"), act=brings, view=VIEW),
    S("snow", 3.0, mood={**WINTER, **WB}, who=W, paint=CRISP, build=things(True, old=.5, vine="snow"), act=sits(True, .6), view=VIEW),
    S("spring", 2.6, mood={**SPRING, **WB}, who=W, paint=CRISP, build=things(old=.8, thin=.95, vine="spring"), act=sits(), view=VIEW),
    S("rests", 4.3, mood={**LAST, **WB}, who=W, paint=CRISP, build=things(old=1, thin=.9), act=lies_down, view=(1.40, -.28, 1.30, -.22, .08, .10)),
    S("becomes", 6.4, turns=True, mood={**LAST, **WB}, who=W, paint=CRISP, build=things(old=1, thin=.9), act=becomes, view=(1.30, -.22, 1.40, -.28, .10, .08)),
    S("hope", 7.8, wind=-ROUND, mood={**SPRING, **WB}, who=["him76", "him07"], paint=CRISP, build=new_ones, act=hope, view=(1.40, -.29, 1.46, -.33, .05, .04),
      **{"as": dict(P=dict(mood={**DAY, **WB}, who=W, build=things(), act=again))}),
]
