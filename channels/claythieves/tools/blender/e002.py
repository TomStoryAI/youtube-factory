"""002: a seagull steals the cat's chips and flies off with them. A bigger seagull steals the seagull, a huge one steals both.
The chips fall back to the cat, who goes on eating."""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from clay import *  # noqa: E402,F403

LENGTH = 22.0
GRAB, UP, SECOND, THIRD, CATCH = 4.6, 6.5, 11.2, 14.4, 17.3
HIGH = 15.0                       # how far up the thieves fly
CAT = (-0.75, -1.6, 0.98)          # sits on the bench
CONE = (-0.75, -2.45, 1.95)          # where the chips are while the cat eats


def camera(t):
    lift = HIGH * (go(t, 6.6, 8.2) - go(t, 16.0, 17.2))
    near = go(t, 2.6, 3.6) - go(t, 6.0, 6.8)
    back = go(t, 13.6, 14.8) - go(t, 16.0, 17.0)
    down = 1 - go(t, 5.4, 7.2) + go(t, 16.4, 17.4)          # on the pier the camera is close, in the sky it needs room
    return (0.4 * down - 0.1 * near, -13.4 + 2.7 * down + 0.7 * near - 3.2 * back, 4.4 + lift - 0.6 * down - 0.2 * near, 0.4 * down, -1.2, 2.75 + lift - 0.35 * down)


F = Clay(LENGTH, camera, sky=(0.8, 0.9, 1.0))
w = F.node()
w.box((0, 14, 12), (60, 1, 70), "#8fd0ea", 0.05)          # sky
w.box((0, 9, -1.4), (60, 9, 2), "#2f8fb5", 0.05)          # sea
for k in range(3):
    row = F.node(at=lambda t, k=k: (0.35 * math.sin(math.tau * (t / 5.5 + k / 3)), 0, 0.05 * math.sin(math.tau * (t / 2.75 + k / 3))))
    for j in range(-6, 7):
        row.ball((j * 1.5 + 0.7 * (k % 2), 5.6 + 1.6 * k, -0.42 + 0.12 * k), (0.95, 0.5, 0.34), ("#3aa0c4", "#54b4d2", "#79c9df")[k], fine=3)
for k in range(12):          # planks of the pier
    w.box((0, 3.6 - 1.02 * k, -0.12), (12, 0.96, 0.24), "#c98f5c" if k % 2 else "#d6a06c", 0.05)
for x in (-4.4, -2.2, 0, 2.2, 4.4):          # railing
    w.tube([(x, 3.6, 0), (x, 3.6, 1.7)], 0.13, "#fff4de")
    w.ball((x, 3.6, 1.86), 0.2, "#e8654f")
w.tube([(-7, 3.6, 1.35), (7, 3.6, 1.35)], 0.1, "#fff4de")
w.tube([(-7, 3.6, 0.75), (7, 3.6, 0.75)], 0.08, "#fff4de")
w.ball((-2.0, 13.2, 7.4), (1.15, 0.3, 1.15), "#ffd85e")
for i, (x, z, s) in enumerate(((2.3, 6.6, 1.0), (-3.0, 11.5, 1.1), (2.6, 14.5, 1.3), (-2.4, 18.5, 1.2), (3.3, 21.0, 1.0), (-3.6, 24.0, 1.2), (1.4, 26.5, 1.1))):
    c = F.node(at=lambda t, x=x, z=z, i=i: (x + 0.35 * math.sin(math.tau * (t / 11 + i * 0.21)), 11.5, z), size=s * 1.35)
    c.blob([(0, 0, 0, 0.8, 0.4, 0.45), (0.75, 0, -0.1, 0.55, 0.35, 0.32), (-0.75, 0, -0.1, 0.55, 0.35, 0.32), (0.3, 0, 0.3, 0.45, 0.3, 0.35)], "#fffdf6", 0.08)
# bench
b = F.node(at=(-0.35, -1.2, 0))
for y in (-0.55, -0.1, 0.35):
    b.box((0, y, 0.92), (3.9, 0.4, 0.13), "#4f9e8f", 0.05)
for z in (1.45, 1.95):
    b.box((0, 0.68, z), (3.9, 0.13, 0.38), "#4f9e8f", 0.05)
for x in (-1.6, 1.6):
    b.box((x, -0.1, 0.45), (0.16, 1.0, 0.88), "#33485a", 0.05)
    b.box((x, 0.6, 1.2), (0.16, 0.14, 2.0), "#33485a", 0.05)

# ------------------------------------------------------------------ the cat
munch = lambda t: (0.3 < t % 1.5 < 0.55 and t < 3.3) or t > 18.9          # noqa: E731


def c_at(t):
    x, y, z = CAT
    return x, y, z + hop(t, GRAB + 0.1, 0.35, 0.3)


def c_arms(t):
    if t < GRAB:
        dip = max(0.0, math.sin(math.tau * t / 1.5)) if t < 3.3 else 0.0
        return ((70, -28), (70 + 55 * dip, -28 + 10 * dip))
    if t < 6.9:
        return ((150 + wave(t, 0.4, 20), 12), (150 - wave(t, 0.4, 20), 12))
    if t < CATCH - 0.35:
        return ((30, 10), (30, 10))
    if t < CATCH + 0.1:
        return ((120, -8), (120, -8))
    k = go(t, 18.0, 18.6)
    dip = max(0.0, math.sin(math.tau * t / 1.5 + (LENGTH % 1.5) * 0)) if t > 19.0 else 0.0
    return ((120 - 50 * k, -8 - 20 * k), (120 - 50 * k + 55 * dip * go(t, 19, 19.4) * (1 - go(t, 21.4, 21.9)), -8 - 20 * k))


cat = Animal(F, "cat", at=c_at, seed=4, arms=c_arms,
             look=lambda t: (0.2, -0.7) if t < 2.6 else (0.9, 0.1) if t < GRAB else (0.6, 0.9) if t < CATCH else (0.2, -0.7) if t > 19.3 else (0, 0),
             head=lambda t: (4, 0, 0) if t < 2.6 else (0, -6, 22) if t < GRAB else (-20, 0, 8) if t < CATCH + 0.3 else (0, 9 * (18.0 < t < 19.0), 0) if t < 19.3 else (4, 0, 0),
             mouth=lambda t: 0.95 if GRAB < t < 6.8 else 0.45 if munch(t) else 0,
             lids=lambda t: 0.45 if 2.7 < t < 4.4 or 18.0 < t < 19.1 else 0,
             brows=lambda t: 1 if GRAB < t < 8 else 0,
             squash=lambda t: times(squash(t, GRAB + 0.45, 0.2), squash(t, CATCH, 0.18)))


# ------------------------------------------------------------------ the chips
def gull_at(t):
    if t < UP:
        x, y, z = keys(t, (-0.8, (3.9, -2.4, 7.6)), (0.0, (1.95, -2.4, 4.2)), (0.75, (1.55, -2.5, 0.0)), (2.3, (1.55, -2.5, 0.0)), (2.75, (0.95, -2.7, 0)), (3.4, (0.95, -2.7, 0)), (3.7, (0.75, -2.75, 0)),
                       (GRAB - 0.15, (0.75, -2.75, 0)), (GRAB + 0.1, (0.62, -2.85, 0.35)), (5.1, (1.45, -2.6, 0.25)), (5.7, (1.6, -2.4, 0.9)), (UP, (1.0, -1.9, 3.8)))
        return x, y, z
    if t < SECOND:
        x, y, z = keys(t, (UP, (1.0, -1.9, 3.8)), (8.1, (0, -1.2, HIGH + 1.1)), (SECOND, (0, -1.2, HIGH + 1.3)))
        return x + 0.35 * math.sin(math.tau * (t - 8.1) / 3) * go(t, 8, 8.6), y, z + 0.22 * math.sin(math.tau * t * 1.5)
    x, y, z = big_at(t)          # hangs from the beak of the big one
    return x, y - 1.95, z + 0.05


def cone_at(t):
    if t < GRAB:
        return CONE
    if t < SECOND + 0.15:
        x, y, z = gull_at(t)
        k = go(t, GRAB, GRAB + 0.18)
        a = math.radians(g_heading(t))
        spot = (x + 1.02 * math.sin(a), y - 1.02 * math.cos(a), z + 1.12 - 0.72 * go(t, 5.2, 6.4))
        return tuple(p + (q - p) * k for p, q in zip(CONE, spot))
    if t < CATCH:
        u = t - SECOND - 0.15
        if u < 1.2:
            return (0.1, -3.0, HIGH + 2.4 + 1.2 * u - 5.0 * u * u)
        return keys(t, (16.2, (-0.75, -2.45, HIGH + 2)), (CATCH, (CONE[0], CONE[1], CONE[2] + 0.45)))
    x, y, z = CONE
    return x, y, z + 0.45 * (1 - go(t, 18.0, 18.6))


full = lambda t: t < GRAB or t > CATCH - 1.2 or True          # noqa: E731
cone = F.node(at=cone_at, rot=lambda t: (0, 0, 0) if t < GRAB else (18 * math.sin(t * 7), 0, 0) if t < SECOND else ((t - SECOND) * 260 % 360, 0, 20) if t < 12.6 else (keys(t, (16.2, 0), (CATCH - 0.1, 360)), 0, 0) if t < CATCH else (0, 0, 0),
              show=lambda t: t < 12.55 or t > 16.2)
cone.lathe([(0, -0.62), (0.1, -0.6), (0.4, 0.22), (0.36, 0.22), (0.06, -0.5)], "#e8533f")
for k in range(3):
    a = math.tau * k / 3 + 0.3
    cone.ball((0.29 * math.sin(a), -0.29 * math.cos(a), -0.02), (0.1, 0.05, 0.1), "#fff4de", rot=(0, 0, math.degrees(a)), fine=3)
for k in range(13):
    a, r = 2.4 * k, 0.09 + 0.018 * k
    cone.box((r * math.cos(a), r * math.sin(a), 0.32 + 0.05 * (k % 3)), (0.11, 0.11, 0.56), ("#ffd257", "#f7bf3f", "#ffdc78")[k % 3], 0.03, rot=(-16 * math.sin(a), 16 * math.cos(a), 30 * k))
# one chip on its way to the mouth, again and again
for begin, end in ((0.0, 3.0), (19.0, 21.5)):
    chip = F.node(at=lambda t: tuple(p + (q - p) * go(t % 1.5, 0.0, 0.3) for p, q in zip((-0.6, -2.5, 2.35), (-0.75, -2.45, 2.62))), size=lambda t: max(0.02, 1 - go(t % 1.5, 0.35, 0.6)),
                  show=lambda t, begin=begin, end=end: begin <= t < end and t % 1.5 < 0.6)
    chip.box((0, 0, 0), (0.12, 0.12, 0.5), "#ffd257", 0.03)
crumbs(F, (0.1, -3.0, HIGH + 2.2), SECOND + 0.1, ("#ffd257", "#f7bf3f"), n=9, seed=4, power=1.2, size=0.12, ground=-5)
crumbs(F, (0.1, -2.8, 2.0), GRAB, ("#ffd257", "#f7bf3f"), n=6, seed=6, size=0.1)


# ------------------------------------------------------------------ the thief
def g_heading(t):
    return keys(t, (0.0, -30), (0.7, 0), (1.2, 0), (1.35, 60), (1.8, 60), (1.95, 0), (2.3, 0), (2.5, -55), (3.0, -55), (3.1, 70), (3.6, 70), (3.75, -62), (GRAB + 0.2, -62), (5.0, 35), (7.0, 20), (8.1, 0), (SECOND, 0))


def wings(t):
    flying = t < 0.7 or 5.2 < t < SECOND
    if flying:
        a = 88 + 48 * math.sin(math.tau * t * 3)
        return ((0, a), (0, a))
    if t >= SECOND:
        a = 70 + 35 * math.sin(math.tau * t * 4)
        return ((20, a), (20, a))
    if GRAB - 0.1 < t < 5.2:
        return ((0, 100), (0, 100))
    return ((0, 6), (0, 6))


# In the last second the next gull is on its way down: the film ends exactly where it begins.
again = lambda f: (lambda t: f(t - LENGTH) if t > LENGTH - 0.9 else f(t))          # noqa: E731
gull = Animal(F, "gull", at=again(gull_at), heading=again(g_heading), seed=2, arms=again(wings),
              walk=lambda t: 3 if 2.3 < t < 2.75 or 3.4 < t < 3.7 else 0,
              pitch=again(lambda t: 25 * go(t, 5.6, 6.6) * (1 - go(t, 7.8, 8.4)) + (18 if GRAB - 0.05 < t < GRAB + 0.25 else 0) - 12 * go(t, SECOND, SECOND + 0.2)),
              mouth=again(lambda t: 0.7 if GRAB - 0.3 < t < GRAB else 0.25 if GRAB <= t < SECOND else 0.9 if t >= SECOND else 0),
              look=again(lambda t: (0.8, 0.2) if 1.2 < t < 1.9 or 3.0 < t < 3.7 else (-0.7, 0.4) if t < GRAB else (0, 0) if t < 9.6 else (0.3, 0.9) if t < SECOND else (0.5 * math.sin(t * 9), -0.4)),
              lids=again(lambda t: 0.5 if 3.0 < t < 3.7 else 1.0 if 8.5 < t < 9.4 else 0), brows=again(lambda t: -1 if t > 10.0 else 1 if 3.7 < t < 5 else 0),
              squash=lambda t: squash(t, 0.72, 0.25), show=again(lambda t: t < 16.6))
puff(F, (1.55, -2.5, 0.2), 0.7, "#f3e6d2", 0.7)


# ------------------------------------------------------------------ the bigger ones
def big_at(t):
    x, y, z = keys(t, (9.6, (3.2, 2.2, HIGH + 8)), (SECOND, (0.0, 0.6, HIGH + 0.1)), (THIRD, (0.0, 0.6, HIGH + 0.3)))
    z += 0.2 * math.sin(math.tau * t * 0.8) * go(t, SECOND, SECOND + 0.5)
    if t > THIRD:
        x, y, z = huge_at(t)
        return x, y - 4.2, z - 0.4
    return x, y, z


def huge_at(t):
    return keys(t, (12.9, (-6, 6.5, HIGH + 12)), (THIRD, (0.0, 4.6, HIGH - 0.5)), (15.4, (0, 4.6, HIGH - 0.3)), (16.6, (6.5, 6.0, HIGH + 11)))


flap = lambda f, lo=60, hi=48: (lambda t: ((0, lo + hi * math.sin(math.tau * t * f)),) * 2)          # noqa: E731
Animal(F, "gull", at=big_at, seed=5, size=1.75, arms=flap(1.6), mouth=lambda t: 0.9 if t < SECOND else 0.3 if t < THIRD else 0.9, brows=lambda t: 1 if t < THIRD else -1,
       look=lambda t: (0, -0.8) if t < 12.4 else (0.2, 0.9) if t < THIRD else (0.5 * math.sin(t * 9), -0.3), lids=lambda t: 0.4 if 11.6 < t < 12.4 else 0, show=lambda t: 9.6 < t < 16.6)
Animal(F, "gull", at=huge_at, seed=7, size=3.3, arms=flap(1.0, 75, 40), mouth=lambda t: 0.9 if t < THIRD else 0.3, brows=lambda t: 1, look=lambda t: (0, -0.7) if t < 14.8 else (0, 0), show=lambda t: 12.9 < t < 16.6)
puff(F, (0, -2.6, HIGH + 1.5), SECOND, "#ffffff", 1.2, seed=5)
puff(F, (0, -3.0, HIGH + 1.5), THIRD, "#ffffff", 1.9, seed=8)

if __name__ == "__main__":
    F.main()
