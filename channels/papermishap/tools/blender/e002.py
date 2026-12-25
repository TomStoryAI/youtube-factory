"""002: three bridges. The gold one is loose coins, the stones are turtles, and the thread belongs to a friendly spider who
carries him over: to three bridges."""
import math
import pathlib
import random
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from mishap import *  # noqa: E402,F403

LENGTH = 24.0
A, B, C = PATHS
UP = 11.8                       # one storey: ledge, gap, next ledge
EDGE, FAR = -4.3, 3.8           # the gap between the two ledges
HOME = (0.0, -7.1)
FALL_A, FALL_B = 6.4, 11.3
RIDE = 18.6
SIGN = 8.15                     # height of the letters over the edge
SWAP = 22.3


def camera(t):
    return (0, UP * go(t, 19.3, 23.6), 9)


F = Film(LENGTH, camera, table="#35507a", sun=(-0.5, 0.75, 1.5))


def coin_places():
    return [(A + 0.62 * (c - 1), EDGE + 0.42 + 0.62 * r) for r in range(12) for c in range(3)]


STONES = [(B + (0.18 if k % 2 else -0.18), EDGE + 0.75 + 1.32 * k) for k in range(6)]


def stage(n, live):
    # Ledge of grass over rock, with the letters of the three ways.
    n.cut(blob((-7, EDGE - 0.3), (-5, EDGE + 0.05), (-2.9, EDGE - 0.12), (0, EDGE + 0.08), (2.9, EDGE - 0.12), (5, EDGE + 0.05), (7, EDGE - 0.3), (7, EDGE - 4.0), (4, EDGE - 4.35), (1, EDGE - 3.95),
               (-2, EDGE - 4.3), (-5, EDGE - 4.0), (-7, EDGE - 4.2)), "#8a6a55", 0.25)
    n.cut(blob((-7, EDGE - 0.1), (-5, EDGE + 0.25), (-2.9, EDGE + 0.08), (0, EDGE + 0.28), (2.9, EDGE + 0.08), (5, EDGE + 0.25), (7, EDGE - 0.1), (7, EDGE - 3.1), (4.5, EDGE - 3.35), (1.5, EDGE - 2.95),
               (-1.5, EDGE - 3.3), (-4.5, EDGE - 2.95), (-7, EDGE - 3.3)), "#7fc06d", 0.32)
    r = random.Random(3)
    for k in range(16):
        x, y = r.uniform(-4.4, 4.4), EDGE - r.uniform(0.5, 2.7)
        for j in (-1, 0, 1):
            n.cut(line([(x, y), (x + 0.12 * j, y + 0.3 - 0.06 * abs(j))], 0.08, 0.03), "#5c9d50", 0.38, thick=0.02)
    for x, y, c in ((-4.0, EDGE - 2.5, "#ef5d6f"), (3.9, EDGE - 2.3, "#f4b942"), (-1.6, EDGE - 0.7, "#fff6e0"), (1.7, EDGE - 0.8, "#ef8fb0")):
        for j in range(5):
            a = math.tau * j / 5
            n.cut(circle(x + 0.17 * math.cos(a), y + 0.17 * math.sin(a), 0.13, n=12), c, 0.4, thick=0.02)
        n.cut(circle(x, y, 0.11, n=12), "#ffe36e", 0.43, thick=0.02)
    for k, x in enumerate(PATHS):          # signs at the far end of each way
        sign(n, k, (x, EDGE + SIGN), swing=False, size=0.72)
    # clouds in the gap
    for k, (x, y, s) in enumerate(((-4.0, -1.5, 1.0), (1.6, 1.9, 0.8), (4.3, -0.4, 1.1), (-1.6, 0.6, 0.7), (1.4, -2.6, 0.7))):
        q = n.node(at=lambda t, x=x, y=y, k=k: (x + 0.25 * math.sin(math.tau * t / 6 + k), y), size=s, z=-0.04)
        q.cut(fluffy(0, 0, 1.1, 0.5, 8), "#6d8fbd", 0)
    # A: coins laid out like a carpet
    for k, (x, y) in enumerate(coin_places()):
        q = coin = n.node(at=(x, y), z=0.3 + 0.012 * (k % 7))
        if live:
            def slip(t, k=k, x=x, y=y):
                d = max(0.0, t - FALL_A + 0.3 - 0.022 * k)
                return (0.8 * d * math.sin(k * 2.4), -1.2 * d * d)
            q = coin.node(at=slip, rot=lambda t, k=k: 200 * max(0.0, t - FALL_A + 0.3 - 0.022 * k) * (1 if k % 2 else -1),
                          size=lambda t, k=k: max(0.02, 1 - 1.1 * max(0.0, t - FALL_A + 0.3 - 0.022 * k)), show=lambda t, k=k: t - FALL_A + 0.3 - 0.022 * k < 0.9)
        q.cut(circle(0, 0, 0.36), "#f0b429", 0)
        q.cut(circle(0, 0, 0.24), "#ffe07a", 0.05, thick=0.02)
    # B: stones that are turtles
    for k, (x, y) in enumerate(STONES):
        gone = (lambda t, k=k: max(0.0, t - FALL_B + 0.15 - 0.05 * k)) if live else (lambda t: 0.0)
        out = (lambda t, k=k: go(t, 10.2 + 0.05 * k, 10.55 + 0.05 * k)) if live else (lambda t: 0.0)
        way = 1 if k % 2 else -1
        q = n.node(at=lambda t, x=x, y=y, gone=gone, way=way: (x + way * 7.5 * gone(t) ** 1.5, y + 0.12 * abs(math.sin(9 * gone(t)))), z=0.3, show=lambda t, gone=gone: gone(t) < 1.2)
        for dx, dy in ((-0.72, 0.38), (0.72, 0.38), (-0.72, -0.38), (0.72, -0.38)):
            q.node(at=lambda t, dx=dx, dy=dy, out=out: (dx * (0.55 + 0.45 * out(t)), dy), rot=lambda t, gone=gone, dx=dx: 25 * math.sin(20 * gone(t) + dx)).cut(circle(0, 0, 0.27, 0.18), "#7fb06a", 0)
        head = q.node(at=lambda t, out=out, way=way: (way * (0.45 + 0.75 * out(t)), 0.05))
        head.cut(circle(0, 0, 0.36, 0.31), "#7fb06a", 0.01)
        head.eye(way * 0.1, 0.12, 0.13, look=(0, 0.5), z=0.07, seed=k, pupil=0.6)
        q.cut(circle(0, 0, 0.86, 0.6), "#8d939c", 0.08)
        q.cut(circle(-0.05, 0.06, 0.62, 0.4), "#a5abb3", 0.13, thick=0.03)
        for dx in (-0.3, 0.05, 0.36):
            q.cut(line([(dx, -0.18), (dx + 0.12, 0.2)], 0.06), "#7b818a", 0.17, thick=0.02)
    # C: one thin thread
    n.cut(line([(C, EDGE - 0.4 + 0.75 * k) for k in range(13)], 0.07), "#ffffff", 0.42, thick=0.03)


def hero(n, live=True):
    def place(t):
        if t < 7.2:
            x, y = keys(t, (3.9, HOME), (4.7, (A, EDGE - 0.6)), (5.0, (A, EDGE - 0.6)), (FALL_A - 0.1, (A, -0.6)))
        elif t < 8.4:
            x, y = keys(t, (7.2, (-1.5, 10.5)), (8.4, HOME))
        elif t < 12.2:
            x, y = keys(t, (8.8, HOME), (9.5, (B, EDGE - 0.4)))
            for k, (sx, sy) in enumerate(STONES[:4]):
                if t > 9.6 + 0.42 * k:
                    x, y = keys(t, (9.6 + 0.42 * k, (x, y)), (9.9 + 0.42 * k, (sx, sy + 0.1)))
        elif t < 13.4:
            x, y = keys(t, (12.2, (1.5, 10.5)), (13.4, HOME))
        elif t < RIDE - 0.5:
            x, y = keys(t, (13.8, HOME), (14.8, (C, EDGE - 0.5)), (15.2, (C, EDGE - 0.5)), (16.4, (C, EDGE + 1.0)))
        else:
            sx, sy = spider(t)
            x, y = keys(t, (RIDE - 0.5, (C, EDGE + 1.0)), (RIDE, (sx, sy + 0.55))) if t < RIDE else (sx, sy + 0.55)
            if t > 21.2:
                x, y = keys(t, (21.2, (x, y)), (SWAP, (HOME[0], HOME[1] + UP)))
                y += bounce(t, 21.2, 0.5, 0.6)
        hop = sum(bounce(t, 9.6 + 0.42 * k, 0.3, 0.45) for k in range(4)) + bounce(t, RIDE - 0.5, 0.5, 0.9)
        return x, y + hop

    def fall(t):
        return 1 - go(t, FALL_A, FALL_A + 0.75) if t < 7.2 else 1 - go(t, FALL_B, FALL_B + 0.75) if 11 < t < 12.2 else 1.0

    def walk(t):
        return 1.0 if any(a < t < b for a, b in ((3.9, 4.7), (5.0, FALL_A - 0.1), (8.8, 9.5), (13.8, 14.8), (15.2, 16.4), (21.5, SWAP))) else 0.0

    def mood(t):
        for end, m in ((4.7, "calm"), (FALL_A - 0.2, "happy"), (8.6, "scared"), (10.6, "calm"), (13.6, "scared"), (15.0, "calm"), (17.7, "scared"), (99, "happy")):
            if t < end:
                return m

    def arms(t):
        if FALL_A - 0.2 < t < 8.4 or 10.9 < t < 13.4:
            return (150 + 12 * math.sin(30 * t), 150 + 12 * math.sin(30 * t + 1))
        if 15.1 < t < 17.7:
            return (85 + wave(t, 0.8, 12), 85 - wave(t, 0.8, 12))
        if RIDE < t < 21.2:
            return (140, 140)
        return (0, 0)
    # He sails back under a paper umbrella after each fall.
    h = n.node(at=place, size=lambda t: 1.1 * max(0.02, fall(t)), rot=lambda t: 300 * (1 - fall(t)) + (wave(t, 1.0, 9) if 7.2 < t < 8.3 or 12.2 < t < 13.3 or 15.2 < t < 17.5 else 0), z=lambda t: 0.75 if fall(t) > 0.9 else 0.15,
               show=(lambda t: not (FALL_A + 0.7 < t < 7.2 or FALL_B + 0.7 < t < 12.2) and t < SWAP) if live else True)
    look = lambda t: ((0.9 * math.sin(math.tau * t / 1.2), 0.6) if t < 1.2 else (0, 0.8) if t < 5 else (0, -0.9) if 15.2 < t < 16.4 or FALL_A - 0.2 < t < 7 else (0, 0.8))          # noqa: E731
    head = pip(h, walk, mood, look, arms, plaster=lambda t: t > 12.2 and live)
    if live:
        u = head.node(at=(0.75, 2.2), z=0.3, show=lambda t: 7.2 < t < 8.5 or 12.2 < t < 13.5)
        u.cut(line([(0, -1.6), (0, 1.2)], 0.09), "#a8652f", 0)
        u.cut(blob((-1.6, 0.9), (-1.1, 1.8), (0, 2.25), (1.1, 1.8), (1.6, 0.9), (0.8, 1.1), (0, 0.9), (-0.8, 1.1)), "#ef5d6f", 0.04)
        u.cut(blob((-0.5, 1.02), (-0.4, 1.8), (0, 2.2), (0.4, 1.8), (0.5, 1.02), (0, 0.93)), WHITE, 0.1, thick=0.03)


def spider(t):
    """She comes down the thread, takes him and climbs to the next ledge."""
    x, y = keys(t, (16.3, (C, 11.0)), (17.3, (C, EDGE + 4.6)), (RIDE - 0.55, (C, EDGE + 4.4)), (RIDE, (C, EDGE + 1.3)), (19.1, (C, EDGE + 1.0)), (21.0, (C, UP + EDGE - 0.9)), (21.6, (C, UP + EDGE - 0.9)),
                (22.5, (5.9, UP + EDGE - 0.4)))
    return x, y


world = F.page()
stage(world, True)
countdown(world, 0.9, at=(0, 1.0), size=1.5)
for k in (1, 2):
    copy = world.node(at=(0, UP * k)).node(clock=lambda t: 0.0)
    stage(copy, False)
hero(world)
hero(world.node(at=(0, UP), show=lambda t: t >= SWAP).node(clock=lambda t: 0.0), live=False)
cross(world, FALL_A + 0.25, (A, EDGE + SIGN), end=23.4, size=0.8)
cross(world, FALL_B + 0.25, (B, EDGE + SIGN), end=23.4, size=0.8)
puff(world, FALL_A + 0.65, (A, -0.8), 0.8)
puff(world, FALL_B + 0.65, (B, 0.4), 0.8)

# ------------------------------------------------------------------ the spider
shadow = world.node(at=lambda t: (C, 6.8 - 3.5 * go(t, 15.5, 16.6)), size=lambda t: 1.6 - 0.4 * go(t, 15.5, 16.6), z=0.45, show=lambda t: 15.4 < t < 16.9)
sp = world.node(at=spider, z=0.62, show=lambda t: t > 16.2)
FUR = "#5b4a7a"
for k in range(4):
    for sx in (-1, 1):
        a = sp.node(at=(sx * 0.75, 0.35 - 0.3 * k), rot=lambda t, k=k, sx=sx: sx * (14 * math.sin(math.tau * (t * 2.2 + k * 0.25 + (0.5 if sx > 0 else 0)))), z=0)
        a.cut(line(curve((0, 0), (sx * 0.85, 0.75 - 0.35 * k), (sx * 1.45, 0.05 - 0.45 * k)), 0.24, 0.12), "#463866", 0)
        a.cut(circle(sx * 1.45, 0.02 - 0.45 * k, 0.17, 0.12), RED, 0.04)
sp.cut(fluffy(0, 0, 1.15, 1.05, 15), FUR, 0.05)
sp.cut(circle(0, 0.05, 0.85, 0.75), "#7462a0", 0.11, thick=0.03)
sh = sp.node(at=lambda t: (0, -0.95), rot=lambda t: wave(t, 1.2, 4), z=0.32)
sh.cut(circle(0, 0, 0.92, 0.76), FUR, 0)
for x, y, r in ((-0.36, 0.12, 0.3), (0.36, 0.12, 0.3), (-0.72, 0.42, 0.15), (0.72, 0.42, 0.15)):
    sh.eye(x, y, r, look=lambda t: (0, -0.8) if t < RIDE else (0, 0.7), z=0.06, seed=1, pupil=0.62)
sh.cut(blob((-0.34, -0.26), (0, -0.33), (0.34, -0.26), (0.16, -0.56), (-0.16, -0.56)), "#8a2f3c", 0.06, thick=0.03)
for sx in (-1, 1):
    sh.cut(poly((sx * 0.2 - 0.06, -0.3), (sx * 0.2 + 0.06, -0.3), (sx * 0.2, -0.45)), WHITE, 0.1, thick=0.02)
    sh.cut(circle(sx * 0.66, -0.16, 0.16, 0.1), "#ef8fb0", 0.06, thick=0.02)
hat = sh.node(at=(0, 0.62), rot=8, z=0.1)
hat.cut(rect(-0.72, 0, 0.72, 0.17, 0.08), "#f4b942", 0.04)
hat.cut(rect(-0.42, 0.12, 0.42, 0.72, 0.08), "#f4b942", 0)
hat.cut(rect(-0.42, 0.17, 0.42, 0.34), RED, 0.05, thick=0.03)
shout = world.node(at=(C - 1.45, EDGE + 4.6), size=lambda t: max(0.01, pop(t, 17.35, 0.3) * (1 - go(t, 18.2, 18.4))), z=1.0, show=lambda t: 17.3 < t < 18.4)
shout.cut(blob((0, 0.35), (0.42, 0.72), (0.8, 0.28), (0, -0.72), (-0.8, 0.28), (-0.42, 0.72), n=7), "#ef5d6f", 0)
tick(world, 19.0, (C, EDGE + SIGN), end=23.4, size=0.8)

if __name__ == "__main__":
    F.main()
