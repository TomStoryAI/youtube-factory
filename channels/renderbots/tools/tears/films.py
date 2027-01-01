"""Four silent films with the cat. Every shot: id, seconds, mood, who (people), cats, props, act(t), view.

view: (width, lower edge, width at the end, lower edge at the end[, x, x at the end]) in metres at the bench.
fade: seconds in which the shot melts into the next one; 0 is a hard cut. number: what film 4 counts.
"""
import math

import cat as C
import props as P
import stage
from props import M, V, Z, bench, drift, in_lap, keys, man, mix, on_cat, on_seat

S = lambda *a, **k: dict(zip(("id", "seconds"), a), **k)          # noqa: E731
SCARF = lambda: stage.Scarf(P.YELLOW)          # noqa: E731
# she bends down to the seat
BOW = dict(C.SIT, chest=(0, -.10, .40), head=(0, -.31, .43), turn=(38, 0, 0), hip=(0, .07, .20))
SAD = {"sad": .6, "eyebrows-left-inner-up": .35, "eyebrows-right-inner-up": .35}
GLAD = dict(smile=.75)


def bump(t, a, b, c, d):
    return keys(t, (a, 0.), (b, 1.), (c, 1.), (d, 0.))


# ================================================================== 1  THE FLOWER ON HER SEAT
LEFT = (-.27, .02, Z)          # the place that was hers


def bring(petals, size=.36, wet=False, old=0.0, slow=0.0, yaw=14):
    """The cat has a flower in her mouth, lays it on the empty place and looks up."""
    def build(st):
        return dict(cat=C.Cat(size, thin=.90 if wet else 1, old=old), flower=P.Flower(petals))

    def act(st, who, w, t):
        cat, fl = w["cat"], w["flower"]
        down = keys(t, (.9 + slow, 0.), (1.7 + slow, 1.), (2.2 + slow, 1.), (3.0 + slow, 0.))
        p = C.mix(dict(C.SIT, turn=(4, drift(t, 2, size=5), 0)), BOW, down)
        after = keys(t, (2.6 + slow, 0.), (3.3 + slow, 1.))
        p["turn"] = tuple(a + b for a, b in zip(p["turn"], (0, 30 * after, 5 * after)))          # she looks along the way he will come
        cat.pose(p, t + 1, LEFT, yaw, lid=mix(.10, .05, after) + (.16 if wet else 0), sad=.75, ears=.55 if wet else .1 + .25 * down, gaze=(10 * after, 0), wag=.5)
        rest = V((LEFT[0] + .05, -.15, Z + .030))
        if t < 1.95 + slow:
            m = cat.mouth(-.012, .022)
            fl.lay(m, .4, mix((-.90, -.38, -.06), (-.72, -.50, .48), down), .50)
            if down > .9:
                w["left"] = m
        if t >= 1.7 + slow:
            k = keys(t, (1.75 + slow, 0.), (1.98 + slow, 1.))
            m = cat.mouth(-.012, .022) if k < 1 else rest
            fl.lay(V(m) * (1 - k) + rest * k, .4, (-.72, -.50, .48), .50)
    return build, act


def f1_finds_build(st):
    return dict(cat=C.Cat(.34), flower=P.Flower(), scarf=SCARF())


def f1_finds(st, who, w, t):
    b = who[0]
    w["flower"].lay((-.22, -.13, Z + .030), .4, (-.72, -.50, .48), .5)
    # under the bench, behind his legs, somebody is watching
    w["cat"].pose(dict(C.SIT, turn=(-6, 6, 7)), t, (-.30, .46, 0), 4, lid=0, pupil=.95, gaze=(6, 12), ears=.0, wag=1)
    place, far = V((-.22, -.2, .50)), V((-1.5, -2.2, 1.1))
    see = keys(t, (0, V((.1, -2.4, .9))), (.5, V((.1, -2.4, .9))), (1.15, place), (2.2, place), (2.9, far), (3.5, V((1.5, -2.2, 1.1))), (4.1, place))
    hand = mix(in_lap(b, .18), on_seat(b, -.075, y=-.16), keys(t, (1.3, 0.), (2.1, 1.)))
    wonder = bump(t, .8, 1.2, 2.2, 3.2)
    man(b, t, .31, look=see, turn=.6, R=hand, L=in_lap(b, .42, "L"), wear=[w["scarf"]],
        face={"sad": .35, "smile": keys(t, (1.6, 0.), (2.6, .32)), "eyebrows-left-up": .7 * wonder, "eyebrows-right-up": .7 * wonder, "eyebrows-left-inner-up": .5, "eyebrows-right-inner-up": .5})


def f1_before_build(st):
    return dict(cat=C.Cat(.34), flower=P.Flower())


def f1_before(st, who, w, t):
    """Years ago. Every morning he gave her a flower, and the cat saw it."""
    a, b = who
    give = keys(t, (.1, 0.), (1.3, 1.))
    took = keys(t, (1.9, 0.), (3.0, 1.))
    near_b, mid, near_a = V((.14, -.30, .76)), V((-.035, -.34, .86)), V((-.16, -.30, .88))
    at = mix(mix(near_b, mid, give), near_a, took)
    hold_b = lambda q: b.grip("R", V(q) + V((.03, .0, -.055)), (-.75, -.45, .35), (-.15, .2, .9), curl=(.6, .6, .7, .75, .8))          # noqa: E731
    hold_a = lambda q: a.grip("L", V(q) + V((-.03, .0, -.055)), (.72, -.45, .4), (.15, .2, .9), curl=(.6, .6, .7, .75, .8))          # noqa: E731
    man(b, t, .29, -14, look=(-.16, -.30, 1.05), turn=.6, R=mix(hold_b(at), in_lap(b, .17), keys(t, (2.0, 0.), (3.1, 1.))), face=dict(smile=mix(.5, .85, took)), chest=(13, -6, -3))
    lap = in_lap(a, -.10, "L")
    man(a, t, -.20, 14, look=mix(V((.10, -.34, .85)), V((.20, -.30, 1.06)), keys(t, (2.6, 0.), (3.4, 1.))), turn=.62, L=mix(lap, hold_a(at), keys(t, (.5, 0.), (1.7, 1.))),
        face=dict(smile=mix(.45, 1, took), part=.25 * took), chest=(12, 6, 4))
    w["flower"].lay(at, .4, (-.25, -.75, .75), .45)
    w["cat"].pose(dict(C.SIT, turn=(-10, 0, 0)), t, (-.575, -.02, Z), 38, lid=0, pupil=.9, gaze=mix((6, 14), (-2, 16), took), wag=1)


def f1_none_build(st):
    return dict(scarf=SCARF())


def f1_none(st, who, w, t):
    """Winter. Nothing lies there."""
    b = who[0]
    place = V((-.22, -.2, .48))
    see = keys(t, (0, V((.1, -2.4, .8))), (.5, V((.1, -2.4, .8))), (1.3, place), (3.0, place), (3.7, V((-.75, -1.2, .05))))
    face = {"sad": .7, "eyebrows-left-inner-up": .5, "eyebrows-right-inner-up": .5, "worry": keys(t, (3.1, 0.), (3.7, .5)), "part": keys(t, (3.3, 0.), (3.8, .3))}
    hand = mix(in_lap(b, .18), on_seat(b, -.085), keys(t, (1.4, 0.), (2.3, 1.)))
    man(b, t, .31, look=see, turn=.62, R=hand, L=in_lap(b, .42, "L"), wear=[w["scarf"]], face=face, chest=(keys(t, (1.3, 16.), (2.4, 21.)), -6, keys(t, (1.3, -2.), (2.4, -9.))))


def f1_prints_build(st):
    path = [(-.62 + .052 * i + .01 * math.sin(i), -1.02 + .045 * i, .72) for i in range(9)]
    P.paw_prints(path)
    cat = C.Cat(.34, thin=.92)
    white = stage.plain("drift", "#eef3fb", .7, Subsurface_Weight=.3, Subsurface_Scale=.03)
    for x, y, r in ((.02, -.36, .20), (.19, -.30, .17), (-.13, -.33, .15), (.07, -.56, .10)):
        stage.ball("drift", (r * 1.3, r, r * .32), white, (x, y, -.012))
    return dict(cat=cat, snow=P.Snow(cat), flower=P.Flower(), puff=P.Breath())


def f1_prints(st, who, w, t):
    """The track ends at a small heap under the bench. A flower, and a breath."""
    c = w["cat"]
    c.pose(dict(C.SLEEP, head=(-.02, -.40, .22 + .012 * math.sin(t * 2.2))), t, (.06, -.42, .0), -38, lid=mix(1, .55, bump(t, 2.3, 2.8, 3.3, 3.8)), sad=1, ears=.9, breath=2, blink=False)
    w["snow"].follow(1.25)
    w["flower"].lay((-.23, -.66, .028), .4, (-.60, -.55, .62), .5)
    w["puff"].at(c.mouth(.03, .0), t, every=2.0, begin=.5, size=.13, much=.75)


def f1_coat_build(st):
    cat = C.Cat(.34, thin=.94)
    return dict(cat=cat, wrap=P.Wrap(), snow=P.Snow(cat), puff=P.Breath())


def f1_coat(st, who, w, t):
    """She sits on his knees, in the scarf that was his wife's."""
    b, c = who[0], w["cat"]
    wake = keys(t, (1.5, 0.), (2.8, 1.))
    head = mix((14, -6, 10), (-16, 16, 10), wake)
    c.pose(dict(C.LOAF, head=mix((.0, -.27, .42), (.02, -.24, .50), wake), turn=head), t, (.13, -.27, .565), -16, lid=mix(.9, .12, wake), sad=mix(1, .55, wake), ears=mix(.9, .2, wake), pupil=.92, gaze=mix((0, 0), (8, 16), wake), blink=wake > .9)
    w["wrap"].follow(c, end=False)
    w["snow"].follow(.55 * (1 - .5 * wake))
    w["puff"].at(c.mouth(.03, 0), t, every=2.2, begin=.2, size=.08, much=.45, drift_to=(-.11, -.03, -.01))
    eye = V(c.crown()) + V((0, -.08, -.05))
    near_him = mix(0., 1., keys(t, (2.6, 0.), (4.2, 1.)))
    R = b.grip("R", V((.040, -.33 + .008 * math.sin(t * 2), .635)), (.45, -.85, -.10), (.95, .30, .0), curl=(.45, .50, .52, .55, .55))
    L = b.grip("L", V((.222, -.33, .640 + .006 * math.sin(t * 2))), (-.45, -.85, .10), (-.95, .30, .0), curl=(.45, .50, .52, .55, .55))
    man(b, t, .18, -3, look=eye, turn=.56, R=R, L=L, chest=(17 + 7 * near_him, 0, 1), head=(7 * near_him, 0, -6 * near_him),
        face={"sad": .8 - .45 * wake, "smile": .55 * keys(t, (2.2, 0.), (3.6, 1.)), "eyebrows-left-inner-up": .7, "eyebrows-right-inner-up": .7, "shut": keys(t, (3.6, 0.), (4.5, .75))}, blink=t < 3.4)


def f1_two_build(st):
    return dict(cat=C.Cat(.36), wrap=P.Wrap(), flower=P.Flower())


def f1_two(st, who, w, t):
    """Spring. Now he brings the flower, and lays it in front of her."""
    b, c = who[0], w["cat"]
    put, off = 1.6, 1.95
    rest = V((-.15, -.19, Z + .030))
    start = V((.10, -.30, .74))
    k = keys(t, (.2, 0.), (put, 1.))
    at = V(mix(start, rest, k)) + V((0, 0, .10 * math.sin(math.pi * k)))
    w["flower"].lay(at if t < put else rest, .4, (-.62, -.55, .56), .5)
    hold = lambda q: b.grip("R", V(q) + V((.050, .010, .030)), (-.80, -.50, -.25), (-.25, .1, -.95), curl=(.45, .5, .5, .55, .6))          # noqa: E731
    happy = keys(t, (2.0, 0.), (3.0, 1.))
    c.pose(dict(C.SIT, turn=mix((16, 10, 0), (-4, 24, 12), happy)), t + .6, (-.27, .03, Z), 8, lid=mix(.05, .50, happy), sad=.2, gaze=mix((8, -14), (12, 10), happy), pupil=.9, ears=.0, wag=1)
    w["wrap"].follow(c)
    touch = on_cat(b, c, t, keys(t, (3.2, 0.), (3.6, 1.)))
    hand = mix(hold(at if t < put else rest), touch, keys(t, (off, 0.), (3.0, 1.)))
    see = mix(V((-.15, -.2, .5)), V((-.27, -.1, .78)), happy)
    man(b, t, .31, -10, look=see, turn=.62, R=hand, L=in_lap(b, .42, "L"), face={"smile": .35 + .55 * happy, "eyebrows-left-inner-up": .3, "eyebrows-right-inner-up": .3}, chest=(18, -7, -6))


DAWN = {**P.DAWN, **bench(wear=.5)}
rain_b, rain_a = bring("#8fb4ea", wet=True, slow=-.5, yaw=10)
leaf_b, leaf_a = bring("#f0b63a", slow=-.5, yaw=12)
dawn_b, dawn_a = bring("#fff8ee")
FILM1 = [
    S("dawn", 4.3, mood={**DAWN, "tree": None}, build=dawn_b, act=dawn_a, view=(.78, .29, .74, .31, -.22, -.20)),
    S("finds", 4.4, mood={**P.SUMMER, **bench(wear=.5), "tree": dict(age=.9, **M.LEAF)}, who=["him80"], build=f1_finds_build, act=f1_finds, view=(1.42, -.17, 1.36, -.13)),
    S("rain", 2.9, mood={**M.RAIN, **bench(wear=.55, wet=.8), "tree": None}, build=rain_b, act=rain_a, view=(.80, .27, .77, .29, -.22, -.21)),
    S("autumn", 2.9, fade=.5, mood={**M.AUTUMN, **bench(wear=.6), "tree": None, "fall": ("leaf", 40, .026, .30, ["#d98a34", "#b9561f", "#e0a94a"])}, build=leaf_b, act=leaf_a, view=(.80, .27, .77, .29, -.22, -.21)),
    S("before", 4.6, fade=.5, mood={**M.SPRING, **bench(M.GREEN, .1), "tree": dict(age=.85, **M.BLOOM)}, who=["her76", "him76"], build=f1_before_build, act=f1_before, view=(1.46, -.18, 1.38, -.12, -.10, -.08)),
    S("none", 4.1, mood={**M.WINTER, **bench(wear=.7, snow=1), "tree": dict(age=1, density=0)}, who=["him80"], build=f1_none_build, act=f1_none, view=(1.42, -.17, 1.34, -.12)),
    S("prints", 4.2, mood={**M.WINTER, **bench(wear=.7, snow=1), "tree": None}, build=f1_prints_build, act=f1_prints, view=(1.08, -.58, .92, -.44, -.08, -.04)),
    S("coat", 5.6, fade=.8, mood={**M.WINTER, **bench(wear=.7, snow=1), "tree": dict(age=1, density=0)}, who=["him80"], build=f1_coat_build, act=f1_coat, view=(.84, .42, .74, .48, .14, .15)),
    S("two", 5.0, mood={**M.SPRING, **bench(wear=.75), "tree": dict(age=1, **M.BLOOM)}, who=["him80"], build=f1_two_build, act=f1_two, view=(1.40, -.14, 1.30, -.08)),
]

# ================================================================== 2  THE SHADOW STAYED
HE, SHE = -.02, -.43


def gone(fig, *things):
    """Nobody sees them, only their shadow falls."""
    for o in (*fig.objects, *(p for w in things for p in w.parts)):
        o.visible_camera = False


def strokes(b, cat, t, wear, amount=1.0, face=None, chest=(14, -8, -6)):
    c = cat.crown()
    return man(b, t, HE, -52, look=c + V((.02, 0, -.10)), turn=.72, R=on_cat(b, cat, t, amount, lift=.012), L=b.grip("L", (HE - .02, -.36, .64), (-.6, -.8, 0), (0, 0, -1), curl=.35), wear=wear, face=face or GLAD, chest=chest, breath=5)


def f2(old=0.0, real=False, pose=None, sun=None, girl=None, snow=False, who=True, thin=1.0, ghost=False):
    """sun(t): 0 to 1, how much of the evening sun is there; girl(t): how she looks and sits."""
    def build(st):
        P.garden_wall(st, snow)
        w = dict(cat=C.Cat(.37, old=old, thin=thin), full=P.sun_of(st).energy)
        if snow:
            w["snow"] = P.Snow(w["cat"])
        if who:
            w["cap"] = P.Cap()
        return w

    def act(st, who_, w, t):
        cat = w["cat"]
        g = dict(p=C.SIT, at=(SHE, 0, Z), yaw=8)
        g.update(girl(t) if girl else {})
        if who_ and not real:
            gone(who_[0], w["cap"])
        if ghost:
            cat.only_shadow()
        cat.pose(g.pop("p"), t, g.pop("at"), g.pop("yaw"), **g)
        if snow:
            w["snow"].follow(.55)
        if who_:
            strokes(who_[0], cat, t, [w["cap"]])
        if sun:
            k = sun(t)
            P.sun_of(st).energy = w["full"] * k
    return dict(build=build, act=act)


def lean(t, much=1.0, old=0.0):
    """She presses her head into the hand."""
    k = .5 + .5 * math.sin(t * 2.3 + .6)
    return dict(p=dict(C.SIT, turn=(-9 * much, 14, 7 + 7 * k * much)), lid=.45 + .5 * keys(t, (1.1, 0.), (1.9, 1.)), sad=.3, ears=.15 + .2 * k, wag=1, blink=False)


def alone_again(t):
    """The hand is gone. She opens her eyes and looks beside her."""
    look = keys(t, (.5, 0.), (1.3, 1.))
    return dict(p=dict(C.SIT, turn=(mix(-6, 8, look), mix(14, 46, look), mix(10, 0, look))), lid=mix(.85, .06, keys(t, (.2, 0.), (.6, 1.))), sad=1, ears=.25 + .5 * keys(t, (1.3, 0.), (2.2, 1.)), pupil=.92, blink=False)


def hopes(t):
    up = keys(t, (.9, 0.), (1.5, 1.))
    k = .5 + .5 * math.sin(t * 2.3 + .6)
    near_ = keys(t, (1.9, 0.), (2.7, 1.))
    return dict(p=dict(C.SIT, turn=(mix(10, -10, up), 12, mix(0, 8 + 6 * k, near_)), head=(0, -.10, mix(.72, .77, up))), lid=mix(mix(.55, .0, up), .9, near_), sad=.6, ears=mix(.9, .0, up), pupil=.95, blink=False)


def waits(ears=.5, lid=.25, turn=(6, 30, 0)):
    return lambda t: dict(p=dict(C.SIT, turn=(turn[0], turn[1] + drift(t, 4, size=4), turn[2])), lid=lid, sad=1, ears=ears, pupil=.85)


def last_evening(t):
    """Old. She lies down where he used to sit beside her, and the hand is there."""
    sink = keys(t, (.3, 0.), (1.8, 1.))
    p = C.mix(C.LOAF, C.SLEEP, sink)
    p["turn"] = (mix(-4, 5, sink), mix(20, 12, sink), mix(4, 10, sink))
    return dict(p=p, at=(SHE + .03, -.02, Z), yaw=52, lid=keys(t, (.6, .4), (1.6, .55), (2.6, .55), (3.6, 1.)), sad=.9, ears=.35, breath=mix(1.6, 0., keys(t, (3.4, 0.), (5.2, 1.))), blink=False)


WB = bench(wear=.5)
WALLV = (1.50, -.24, 1.44, -.20, .05, .05)
CAPMAN = ["him76"]
FILM2 = [
    S("hand", 4.8, mood={**P.WALL, **WB}, who=CAPMAN, **f2(girl=lean), view=(1.50, -.24, 1.44, -.20, .05, .05)),
    S("fades", 3.0, fade=.5, mood={**P.WALL, **WB}, who=CAPMAN, **f2(girl=alone_again, sun=lambda t: 1 - keys(t, (0, 0.), (1.0, 1.))), view=(1.44, -.20, 1.40, -.17, .05, .05)),
    S("real", 4.4, fade=.4, mood={**P.WALL, **WB, "sun": (-25, 16, 4.6, "#ffc98a"), "exposure": .15}, who=CAPMAN, **f2(real=True, girl=lean), view=WALLV),
    S("grey", 2.2, mood={**P.WALL_RAIN, **WB}, **f2(who=False, girl=waits(.8, .32), thin=.92), view=WALLV),
    S("white", 2.4, mood={**P.WALL_SNOW, **WB}, **f2(who=False, snow=True, old=.35, girl=waits(.5, .25)), view=WALLV),
    S("again", 4.4, mood={**P.WALL_AUTUMN, **WB}, who=CAPMAN, **f2(old=.55, girl=hopes, sun=lambda t: keys(t, (.3, 0.), (1.6, 1.))), view=(1.50, -.24, 1.42, -.19, .05, .05)),
    S("old", 6.2, mood={**P.WALL_AUTUMN, **WB, "sun": (-25, 6, 4.3, "#ffa95c")}, who=CAPMAN, **f2(old=1, thin=.9, girl=last_evening, sun=lambda t: 1 - .97 * keys(t, (3.9, 0.), (5.9, 1.))), view=(1.36, -.12, 1.20, -.03, .02, -.02)),
    S("empty", 2.8, mood={**P.WALL_AUTUMN, **WB, "sun": (-25, 30, .25, "#b9c8e8"), "lamps": [("fill", (-1.0, -4.8, 3.0), 4, 120, "#9fb2e6")]}, view=WALLV, build=lambda st: P.garden_wall(st), act=lambda st, who, w, t: None),
    S("both", 6.0, mood={**P.WALL, **WB}, who=CAPMAN, **f2(ghost=True, girl=lean, sun=lambda t: keys(t, (.4, 0.), (1.9, 1.))), view=(1.50, -.24, 1.50, -.24, .05, .05)),
]

# ================================================================== 3  HE FORGETS HER EVERY MORNING
CATX = -.36


def f3(old=0.0, worn=0.0, roll=(1.5, 2.5), cold=False):
    """He looks at her like a stranger. She pushes the red ball along the seat until it touches his hand."""
    def build(st):
        return dict(cat=C.Cat(.36, old=old, thin=1 - .1 * (old > .6)), ball=P.Ball(worn=worn), scarf=None)

    def act(st, who, w, t):
        b, c = who[0], w["cat"]
        a, z = roll
        k = keys(t, (a, 0.), (z, 1.))
        x = mix(-.155, .020, k)
        w["ball"].at(x)
        down = keys(t, (a - .8, 0.), (a - .1, 1.), (a + .3, 1.), (z + .2, 0.))
        look = keys(t, (z - .1, 0.), (z + .5, 1.))
        q = C.mix(dict(C.SIT, turn=(-5, 0, 0)), BOW, down * .9)
        q["turn"] = tuple(u + v for u, v in zip(q["turn"], (-10 * look, 4 * look, 8 * look)))
        c.pose(q, t, (CATX + .03 * down, -.02, Z), 44 + 12 * down, lid=.04 + .15 * old, sad=.8, pupil=.95, ears=.15, gaze=(4 * look, 10 * look), wag=.6)
        her, ball = V((CATX, -.1, .78)), V((.02, -.12, .50))
        see = keys(t, (0, V((.5, -2.4, .9))), (a - 1.0, V((.5, -2.4, .9))), (a - .4, her), (a + .5, her), (z, ball))
        odd = bump(t, a - .7, a - .2, z - .2, z + .4)          # who is this?
        man(b, t, .31, -8, look=see, turn=.60, R=mix(in_lap(b, .17), on_seat(b, .115, y=-.13), keys(t, (a - .2, 0.), (a + .7, 1.))), L=in_lap(b, .43, "L"),
            face={"worry": .75 * odd, "sad": .25, "part": .2 * odd, "eyebrows-left-up": .5 * odd, "smile": .25 * keys(t, (z + .1, 0.), (z + .8, 1.))}, chest=(15, -3, -2 + 7 * odd))
    return dict(build=build, act=act)


def f3_face(known=True):
    """Close: nothing, then somebody comes home behind his eyes."""
    def act(st, who, w, t):
        b = who[0]
        ball, her = V((-.30, -.80, .62)), V((-.80, -.90, .98))          # a little towards us, so that we see his face
        if known:
            see = keys(t, (0, ball), (1.1, ball), (1.8, her))
            k = keys(t, (.9, 0.), (2.3, 1.))
            face = {"sad": .3 * (1 - k), "smile": .85 * k, "part": .10 * k, "eyebrows-left-inner-up": .6, "eyebrows-right-inner-up": .6, "eyebrows-left-up": .4 * k, "eyebrows-right-up": .4 * k}
        else:
            see = keys(t, (0, her), (1.4, her), (2.1, ball))
            k = keys(t, (1.5, 0.), (2.3, 1.))
            face = {"worry": .6 * (1 - k), "sad": .35 + .3 * k, "part": .15 * k, "eyebrows-left-inner-up": .3 + .5 * k, "eyebrows-right-inner-up": .3 + .5 * k}
        man(b, t, .31, -8, look=see, turn=.55, R=on_seat(b, .115), L=in_lap(b, .43, "L"), face=face, chest=(15, -3, -2), blink=.2 < t < 1.2)
    return dict(build=lambda st: {}, act=act)


def f3_glad(old=0.0, worn=0.0):
    def act(st, who, w, t):
        b, c = who[0], w["cat"]
        k = .5 + .5 * math.sin(t * 2.3 + .6)
        c.pose(dict(C.SIT, turn=(-8, 10, 8 + 8 * k)), t, (-.20, .0, Z), 16, lid=.9, sad=.1, ears=.15, wag=1, blink=False)
        w["ball"].at(.035, -.15)
        man(b, t, .31, -12, look=c.crown(), turn=.66, R=on_cat(b, c, t), L=in_lap(b, .43, "L"), face=dict(smile=.95, part=.25), chest=(16, -7, -6))
    return dict(build=lambda st: dict(cat=C.Cat(.36, old=old), ball=P.Ball(worn=worn)), act=act)


def f3_tired_build(st):
    return dict(cat=C.Cat(.36, old=1, thin=.88), ball=P.Ball(worn=1), puff=P.Breath())


def f3_tired(st, who, w, t):
    """Winter. It takes the last of her strength, then her head sinks."""
    b, c = who[0], w["cat"]
    k = bump(t, .7, 1.5, 1.9, 2.9)
    p = C.mix(C.SLEEP, dict(C.LOAF, head=(0, -.36, .33), turn=(14, 0, 0)), k)
    c.pose(p, t, (-.38, .02, Z), 62, lid=mix(.50, .12, k) + .3 * keys(t, (3.0, 0.), (3.8, 1.)), sad=1, ears=.75, gaze=(0, -6), breath=1.8, blink=False)
    w["ball"].at(mix(-.135, .015, keys(t, (1.45, 0.), (3.3, 1.))))          # slowly, and it stops before it touches him
    w["puff"].at(c.mouth(.02, 0), t, every=2.2, begin=.4, size=.09, much=.45, drift_to=(.06, -.02, .06))
    man(b, t, .31, -8, look=V((.5, -2.4, .8)), turn=.5, L=in_lap(b, .43, "L"), R=in_lap(b, .17), face=dict(sad=.3), chest=(17, 0, 0))


def f3_gives_build(st):
    return f3_tired_build(st)


def f3_gives(st, who, w, t):
    """He who has forgotten everything rolls the ball back to her."""
    b, c = who[0], w["cat"]
    near_, touch, push, stop = .2, 1.5, 2.2, 3.3
    far, close = .015, -.128
    x = mix(far, close, keys(t, (push, 0.), (stop, 1.)))
    w["ball"].at(x)
    behind = lambda q, up=0.0: b.grip("R", (q + .050, -.10, Z + .052 + up), (-.60, -.78, .10), (-.95, .25, -.05), curl=(.2, .18, .18, .2, .22))          # noqa: E731
    k = keys(t, (near_, 0.), (touch, 1.))
    hand = mix(mix(in_lap(b, .17), behind(far, .09), min(1, k * 1.6)), behind(x), max(0, k * 1.6 - .6) / 1.0 if k < 1 else 1)
    hand = mix(hand, on_seat(b, .030, y=-.13), keys(t, (stop + .15, 0.), (stop + .9, 1.)))
    up = keys(t, (stop - .2, 0.), (stop + .9, 1.))
    p = C.mix(C.SLEEP, dict(C.SLEEP, head=(0, -.35, .29), turn=(-8, 8, 6)), up)
    c.pose(p, t, (-.38, .02, Z), 62, lid=mix(.72, .05, up), sad=1, ears=mix(.8, .1, up), gaze=(0, mix(-8, 8, up)), pupil=.95, breath=1.8, blink=False)
    w["puff"].at(c.mouth(.02, 0), t, every=2.4, begin=.3, size=.09, much=.4, drift_to=(.06, -.02, .06))
    see = keys(t, (0, V((far, -.1, .5))), (push, V((far, -.1, .5))), (stop, V((close, -.1, .5))), (stop + 1, V((-.30, -.1, .62))))
    man(b, t, .31, -12, look=see, turn=.64, R=hand, L=in_lap(b, .43, "L"), face={"sad": .5, "smile": .25 * up, "eyebrows-left-inner-up": .6, "eyebrows-right-inner-up": .6}, chest=(21, -9, -11 * keys(t, (near_, .3), (stop, 1.))))


def f3_home(st, who, w, t):
    """Her head lies against his leg. He knows her."""
    b, c = who[0], w["cat"]
    c.pose(dict(C.SLEEP, turn=(2, 0, 12)), t, (-.175, -.02, Z), 62, lid=keys(t, (.6, .25), (2.4, .6), (3.6, 1.)), sad=.5, ears=.3, breath=1.6, blink=False)
    w["ball"].at(-.265, -.165)
    w["puff"].at(c.mouth(.02, .0), t, every=2.8, begin=.5, size=.08, much=.32, drift_to=(.02, -.06, .07))
    k = keys(t, (.5, 0.), (2.2, 1.))
    top = V((-.165, .0, Z + .140))
    s = math.sin(t * 1.8)
    R = b.grip("R", top + V((.02 * s, 0, .002)), (-.95, -.15, -.05), (0, .05, -1), curl=.25)
    man(b, t, .33, -12, look=V((-.12, -.20, .62)), turn=.60, R=R, L=in_lap(b, .45, "L"), face={"smile": .75 * k, "sad": .35 * (1 - k), "eyebrows-left-inner-up": .75, "eyebrows-right-inner-up": .75, "shut": keys(t, (3.4, 0.), (4.6, .7))}, blink=t < 3.2, chest=(20, -7, -6))


LAKE = lambda mood, **k: {**mood, **bench(M.GREEN, k.pop("wear", .5), **k)}          # noqa: E731
COLD = {**LAKE(M.WINTER, wear=.7, snow=1), "tree": dict(age=1, density=0)}
BV = (1.40, -.14, 1.34, -.10)
FILM3 = [
    S("stranger", 4.6, mood={**LAKE(P.SUMMER), "tree": dict(age=.9, apples=8, **M.LEAF)}, who=["him76"], **f3(roll=(1.7, 2.8)), view=(1.34, -.10, 1.28, -.07)),
    S("knows", 3.2, mood={**LAKE(P.SUMMER), "tree": dict(age=.9, **M.LEAF)}, who=["him76"], **f3_face(), view=(.60, .66, .54, .70, .26, .25)),
    S("glad", 2.4, fade=.4, mood={**LAKE(P.SUMMER), "tree": dict(age=.9, apples=8, **M.LEAF)}, who=["him76"], **f3_glad(), view=BV),
    S("autumn", 3.4, mood={**LAKE(M.AUTUMN, wear=.6), "tree": dict(age=.95, **M.RUST)}, who=["him76"], **f3(old=.4, worn=.4, roll=(1.3, 2.3)), view=BV),
    S("glad2", 1.8, fade=.4, mood={**LAKE(M.AUTUMN, wear=.6), "tree": dict(age=.95, **M.RUST)}, who=["him76"], **f3_glad(.4, .4), view=BV),
    S("dusk", 3.4, mood={**LAKE(M.DUSK, wear=.65), "tree": dict(age=.98, **M.RUST)}, who=["him76"], **f3(old=.75, worn=.75, roll=(1.5, 2.8)), view=BV),
    S("tired", 4.4, mood=COLD, who=["him80"], build=f3_tired_build, act=f3_tired, view=(1.24, -.02, 1.14, .03, -.05, -.09)),
    S("blank", 3.0, mood=COLD, who=["him80"], **f3_face(False), view=(.58, .68, .54, .70, .26, .25)),
    S("gives", 5.4, mood=COLD, who=["him80"], build=f3_gives_build, act=f3_gives, view=(.98, .14, .88, .20, -.12, -.16)),
    S("home", 5.8, mood=COLD, who=["him80"], build=f3_tired_build, act=f3_home, view=(1.12, .08, 1.02, .14, .06, .08)),
]

# ================================================================== 4  NINE LIVES
def f4(cat, pose=None, x=.24, yaw=-8, girl=None, face=None, hop=None, look=None, hand="cat", scarf=False, chest=(15, -5, -3), act=None, catx=-.14):
    """He and the cat beside him. hop: when a new kitten jumps onto the seat."""
    def build(st):
        w = dict(cat=C.Cat(**cat) if cat else None, wear=[SCARF()] if scarf else [])
        return w

    def play(st, who, w, t):
        b, c = who[0], w["cat"]
        k = b.size
        here = 1.0
        if c:
            g = dict(p=C.SIT, yaw=12, lid=.05, sad=.2, pupil=.9, ears=0, wag=1)
            g.update(girl(t) if girl else {})
            at = V(g.pop("at", (catx, -.02, Z)))
            if hop is not None:
                u = (t - hop) / .46
                c_show = u > 0
                if 0 < u < 1:          # from the ground in front of the bench up to the seat
                    e = u * u * (3 - 2 * u)
                    at = V((catx - .05, -.50, .0)).lerp(at, e) + V((0, 0, .17 * math.sin(math.pi * u)))
                    g["p"] = dict(C.SIT, fl=(.07, -.26, .10), fr=(-.07, -.26, .10), turn=(-12, 0, 0))
                    g["tilt"] = (-18 + 30 * u, 0)
                if u <= 0:          # she looks up at him first
                    at, c_show = V((catx - .05, -.50, .0)), True
                    crouch = max(0, 1 + u / .5)
                    g["p"] = dict(C.SIT, turn=(-12, 30, 6), head=(0, -.10 - .03 * crouch, .76 - .08 * crouch), chest=(0, -.03, .47 - .05 * crouch))
                here = min(1, max(0, u))
            else:
                c_show = True
            c.pose(g.pop("p"), t, at, g.pop("yaw"), show=c_show, **g)
        see = V(c.crown()) if c and here >= 1 and c.shown else V((catx, -.15, .55))
        arrive = keys(t, (hop + .15, 0.), (hop + .75, 1.)) if hop is not None else 1.0
        far = V((.3, -2.4, .7 + .15 * k))
        target = mix(V(look) if look else far, see, arrive) if c else V(look or far)
        f = dict(face(t) if callable(face) else face or {"smile": .8 * arrive, "sad": .6 * (1 - arrive), "part": .2 * arrive})
        R = in_lap(b, x - .12)
        if c and hand == "cat":
            R = mix(R, on_cat(b, c, t, .8), keys(t, ((hop or -2) + .9, 0.), ((hop or -2) + 1.5, 1.)))
        elif hand == "seat":
            R = mix(R, on_seat(b, catx + .02), keys(t, (.3, 0.), (1.0, 1.)))
        kw = dict(x=x, yaw=yaw, look=target, turn=.6, R=R, L=in_lap(b, x + .12, "L"), face=f, chest=chest, wear=w["wear"])
        if act:
            kw.update(act(b, c, t))
        man(b, t, **kw)
    return dict(build=build, act=play)


KITTEN = dict(size=.19, kitten=1)
GROWN = dict(size=.34)


def dozing(t):
    sink = keys(t, (.3, 0.), (1.5, 1.))
    return dict(p=dict(C.mix(C.LOAF, C.SLEEP, sink), turn=(3, 6, 8)), at=(-.13, -.02, Z), yaw=58, lid=mix(.45, 1, sink), sad=.6, ears=.4, breath=1.2, blink=False)


def her_eyes_on_him(t):
    k = keys(t, (1.9, 0.), (2.8, 1.))
    return dict(p=dict(C.SIT, turn=mix((-6, 14, 12), (-14, 40, 4), k)), yaw=20, lid=mix(.55, .0, k), sad=mix(.3, 1, k), pupil=.95, ears=mix(.1, .35, k), gaze=mix((0, 0), (8, 12), k), blink=False)


def last_sleep(b, c, t):
    """His head sinks, the hand lies still."""
    k = keys(t, (.3, 0.), (2.0, 1.))
    top = c.crown()
    s = math.sin(t * 2.0) * (1 - keys(t, (.5, 0.), (1.8, 1.)))
    low = keys(t, (1.7, 0.), (2.5, 1.))
    on = b.grip("R", top + V((.02 + .02 * s, -.012, .004)), (-.93, -.28, -.12), (-.05, .12, -1), curl=.32)
    R = mix(on, b.grip("R", (.035, -.16, Z + .024), (-.5, -.85, -.03), (0, 0, -1), curl=.22), low)
    return dict(R=R, look=V((-.1, -1.0, .55)), turn=.5, head=(20 * k, 0, -6 * k), chest=(mix(16, 24, k), -3, -3), breath=mix(4.8, 30, k), blink=False, face={"smile": .35, "shut": keys(t, (.4, .3), (1.5, 1.))})


def waiting_alone(t):
    sink = keys(t, (1.0, 0.), (2.8, 1.))
    p = C.mix(C.SIT, C.SLEEP, sink)
    p["turn"] = (mix(6, 3, sink), mix(34, 8, sink), mix(0, 8, sink))
    return dict(p=p, at=(mix(-.02, .04, sink), -.02, Z), yaw=mix(16, 30, sink), lid=keys(t, (1.6, .1), (2.8, .5), (4.0, 1.)), sad=1, ears=.6, pupil=.9, blink=False, breath=1.4)


def only_cat(cat, girl, scarf=False):
    def build(st):
        w = dict(cat=C.Cat(**cat))
        if scarf:
            w["wrap"] = P.Wrap()
        return w

    def act(st, who, w, t):
        g = girl(t)
        w["cat"].pose(g.pop("p"), t, g.pop("at"), g.pop("yaw"), **g)
        if scarf:
            w["wrap"].follow(w["cat"], end=t < 1.0)
    return dict(build=build, act=act)


TREE = lambda age, kind, **k: dict(tree=dict(age=age, **kind, **k))          # noqa: E731
KV = (1.26, -.33, 1.20, -.28, .03, .03)
MV = (1.34, -.14, 1.30, -.12, .03, .03)
MORE = dict(smile=.85, part=.25)
FILM4 = [
    S("nine", 3.4, number=9, mood={**P.SUMMER, **bench(M.GREEN, .0), **TREE(.10, M.LEAF)}, who=["him07"], **f4(KITTEN, hop=1.05, x=.22), view=KV),
    S("sleeps", 3.2, number=9, fade=.5, mood={**M.GOLD, **bench(M.GREEN, .3), **TREE(.25, M.LEAF)}, who=["him16"], **f4(dict(size=.34, old=.9, thin=.92), girl=dozing, face=dict(sad=.7, **{"eyebrows-left-inner-up": .5, "eyebrows-right-inner-up": .5}), act=lambda b, c, t: dict(R=b.grip("R", V((-.13, .0, Z + .135)) + V((.015 * math.sin(t * 2), 0, 0)), (-.95, -.15, -.05), (0, .05, -1), curl=.25), look=V((-.08, -.1, .6)))), view=MV),
    S("gone1", 1.9, mood={**M.GOLD, **bench(M.GREEN, .3), **TREE(.25, M.LEAF)}, who=["him16"], **f4(None, hand="seat", face=SAD, look=(-.14, -.15, .5)), view=MV),
    S("eight", 2.0, number=8, mood={**M.SPRING, **bench(M.GREEN, .3), **TREE(.28, M.BLOOM)}, who=["him16"], **f4(KITTEN, hop=.15), view=MV),
    S("seven", 1.5, number=7, mood={**P.SUMMER, **bench(P.CREAM, .05), **TREE(.42, M.LEAF)}, who=["him26"], **f4(GROWN, face=MORE), view=MV),
    S("six", 1.5, number=6, mood={**M.AUTUMN, **bench(P.CREAM, .2), **TREE(.55, M.RUST)}, who=["him32"], **f4(KITTEN, face=MORE), view=MV),
    S("five", 1.5, number=5, mood={**M.SPRING, **bench(P.CREAM, .4), **TREE(.68, M.BLOOM)}, who=["him38"], **f4(GROWN, face=MORE), view=MV),
    S("four", 1.5, number=4, mood={**M.GOLD, **bench(P.RED, .05), **TREE(.80, M.LEAF, apples=12)}, who=["him47"], **f4(dict(size=.34, old=.5), face=MORE), view=MV),
    S("gone2", 2.4, mood={**M.RAIN, **bench(P.RED, .2, wet=.8), **TREE(.80, M.LEAF)}, who=["him47"], **f4(None, hand="seat", face=SAD, look=(-.14, -.15, .5), chest=(21, -5, -4)), view=MV),
    S("three", 2.2, number=3, mood={**M.RAIN, **bench(P.RED, .2, wet=.8), **TREE(.80, M.LEAF)}, who=["him47"], **f4(KITTEN, hop=.15), view=MV),
    S("two", 2.6, number=2, mood={**M.DUSK, **bench(P.RED, .5), **TREE(.95, M.RUST)}, who=["him76"], **f4(GROWN, girl=lambda t: dict(p=dict(C.SIT, turn=(-8, 12, 10)), lid=.8, blink=False), face=dict(smile=.7)), view=MV),
    S("gone3", 2.8, mood={**M.WINTER, **bench(P.RED, .7, snow=1), "tree": dict(age=1, density=0)}, who=["him80"], **f4(None, hand="seat", scarf=True, face=SAD, look=(-.14, -.15, .5), chest=(22, -5, -5)), view=MV),
    S("one", 3.4, number=1, fade=.5, mood={**M.WINTER, **bench(P.RED, .7, snow=1), "tree": dict(age=1, density=0)}, who=["him80"], **f4(KITTEN, hop=.35, scarf=True, face=lambda t: {"smile": .8 * keys(t, (.9, 0.), (1.9, 1.)), "sad": .6 * (1 - keys(t, (.7, 0.), (1.7, 1.))), "eyebrows-left-inner-up": .7, "eyebrows-right-inner-up": .7}), view=(1.30, -.08, 1.20, -.02, .03, .03)),
    S("rest", 5.2, number=1, fade=.6, mood={**M.DUSK, **bench(P.RED, .75), "tree": dict(age=1, **M.RUST)}, who=["him80"], **f4(GROWN, girl=her_eyes_on_him, act=last_sleep, scarf=True), view=(1.30, -.08, 1.16, .0, .03, .02)),
    S("alone", 5.0, number=1, fade=1.0, mood={**M.WINTER, **bench(P.RED, .8, snow=1), "tree": dict(age=1, density=0)}, **only_cat(dict(size=.35, old=.8, thin=.94), waiting_alone, scarf=True), view=(1.24, -.04, 1.10, .04, .03, .03)),
    S("again", 3.8, number=9, mood={**P.SUMMER, **bench(M.GREEN, .0), **TREE(.10, M.LEAF)}, who=["him07"], **f4(KITTEN, hop=1.0, x=.22), view=KV),
]

FILMS = {"flower": FILM1, "shadow": FILM2, "ball": FILM3, "nine": FILM4}
