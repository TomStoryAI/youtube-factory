"""003: three ropes over a waterfall. One is a snake, one is a cow's tail, one is a shoelace: the shoe has a parachute and
brings him down to the next ledge, with three ropes."""
import math
import pathlib
import random
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from mishap import *  # noqa: E402,F403

LENGTH = 24.0
A, B, C = PATHS
DOWN = 14.0                    # one storey
LEDGE = -3.4
HOME = (0.0, LEDGE)
SNAKE, KICK, PULL, OPEN = 5.4, 11.2, 15.4, 16.9
SWAP = 22.9


def camera(t):
    return (0, -DOWN * go(t, 18.3, 22.6), 9)


F = Film(LENGTH, camera, table="#3f9cc4", sun=(-0.5, 0.75, 1.5))
fall = F.page()
r = random.Random(5)
for k in range(13):          # falling water; two units long, so that it fits every storey and the end of the film
    x = -5.4 + 0.9 * k
    fall.cut(rect(x - 0.33, -34, x + 0.33, 20), "#57b4d6" if k % 2 else "#4aa8cd", 0, thick=0.02, grid=0)
    drops = fall.node(at=lambda t, k=k: (0, -((t * 6 + k * 0.7) % 2.0)), z=0.03)
    for j in range(-14, 10):
        drops.cut(line([(x, 2.0 * j), (x, 2.0 * j + 0.55 + 0.5 * (k % 3) / 2)], 0.16, 0.07), "#c9ecf6", 0, thick=0.015)


def rope(n, k, live):
    x = PATHS[k]
    pulls = ((4.95, 5.3), (9.95, 10.4), (PULL - 0.4, PULL))[k]
    tug = (lambda t: 0.35 * go(t, *pulls) - 0.35 * go(t, pulls[1] + 0.3, pulls[1] + 0.7)) if live else (lambda t: 0.0)
    gone = (lambda t: t < 16.0) if live and k == 2 else True
    q = n.node(at=lambda t: (x, 6.6), rot=lambda t: wave(t, 2.4, 2.2, 0.3 * k), size=lambda t: (1, 1 + 0.12 * tug(t) / 0.35), z=0.4, show=gone)
    if k == 0:          # green with spots, a little too soft for a rope
        body = curve((0, 0.6), (0.12, -1.0), (-0.14, -2.4), (0.14, -3.8), (0, -5.4))
        q.cut(line(body, 0.42, 0.16), "#5fae55", 0)
        for j in range(3, len(body) - 2, 4):
            q.cut(circle(*body[j], 0.12, n=10), "#f4d35e", 0.05, thick=0.02)
    elif k == 1:          # a tail with a tuft
        q.cut(line(curve((0, 0.6), (-0.08, -1.6), (0.08, -3.2), (0, -4.6)), 0.3, 0.2), "#f7efe4", 0)
        q.cut(blob((-0.12, -4.2), (0.12, -4.2), (0.42, -5.0), (0.2, -5.6), (0, -5.85), (-0.25, -5.55), (-0.42, -5.0)), "#4c3b38", 0.05)
        for j in (-1, 0, 1):
            q.cut(line([(0.05 * j, -4.6), (0.2 * j, -5.5)], 0.06), "#6b5550", 0.1, thick=0.02)
    else:          # a lace with its plastic end
        q.cut(line(curve((0, 0.6), (0.1, -1.4), (-0.1, -3.2), (0, -5.0)), 0.2), RED, 0)
        q.cut(line([(0, -4.9), (0, -5.55)], 0.24), "#dfe7ee", 0.05)


def stage(n, live):
    # beam with leaves
    n.cut(rect(-7, 6.15, 7, 7.05, 0.2), "#8a5a3a", 0.5, grid=0)
    for k in range(4):
        n.cut(line([(-6 + 3.6 * k, 6.45 + 0.2 * (k % 2)), (-4 + 3.6 * k, 6.5 + 0.2 * (k % 2))], 0.07), "#6e452b", 0.55, thick=0.02)
    for k in range(13):
        x = -5.4 + 0.9 * k
        if min(abs(x - p) for p in PATHS) > 0.75:
            n.cut(fluffy(x, 7.15, 0.55, 0.42, 7), "#5fae74" if k % 2 else "#4b9a63", 0.57)
    for k in range(3):
        rope(n, k, live)
        sign(n, k, (PATHS[k], 6.6), swing=False, size=0.72, z=0.62)
    # ledge
    rock = [(-7, LEDGE - 0.1), (-4, LEDGE - 0.02), (0, LEDGE - 0.08), (4, LEDGE - 0.02), (7, LEDGE - 0.1), (7, LEDGE - 1.7), (3.4, LEDGE - 2.35), (0.4, LEDGE - 1.8), (-3.2, LEDGE - 2.4), (-7, LEDGE - 1.8)]
    n.cut(blob(*rock), "#7d7486", 0.3)
    for x, y in ((-3.4, -1.1), (-0.8, -0.9), (2.2, -1.2), (3.9, -0.8)):
        n.cut(line([(x, LEDGE + y), (x + 0.5, LEDGE + y - 0.25), (x + 0.9, LEDGE + y - 0.1)], 0.07), "#655c70", 0.36, thick=0.02)
    n.cut(poly(*scallop(-7, 7, LEDGE - 0.35, -0.22, 15, LEDGE + 0.02)[::-1]), "#7fc06d", 0.37)
    for sx in (-1, 1):          # spray at both ends
        for j in range(3):
            q = n.node(at=(sx * (3.6 + 0.6 * j), LEDGE - 2.3), size=lambda t, j=j: 1 + 0.12 * math.sin(math.tau * (t + j / 3)), z=0.42 + 0.03 * j)
            q.cut(fluffy(0, 0, 0.7, 0.42, 7), "#e4f6fb", 0)


def shoe_place(t):
    if t < OPEN:
        return keys(t, (15.9, (C, 11.0)), (16.5, (C, LEDGE + 1.0)))
    x, y = keys(t, (OPEN, (C, LEDGE + 1.0)), (17.6, (C, LEDGE + 1.0)), (18.3, (1.6, LEDGE + 2.6)), (22.0, (0.7, LEDGE - DOWN + 1.0)), (22.5, (0.7, LEDGE - DOWN + 1.0)), (23.6, (6.6, LEDGE - DOWN + 4.2)))
    return x + 0.8 * math.sin(math.tau * (t - 18.3) / 1.9) * go(t, 18.3, 19.0) * (1 - go(t, 21.0, 22.0)), y


def hero(n, live=True):
    def place(t):
        if t < 9.0:
            x, y = keys(t, (4.0, HOME), (4.7, (A + 0.1, LEDGE)), (8.6, (A + 0.1, LEDGE)))
        elif t < KICK:
            x, y = keys(t, (9.0, (A + 0.1, LEDGE)), (9.8, (B, LEDGE)))
        elif t < 13.2:
            x, y = keys(t, (KICK, (B, LEDGE)), (KICK + 0.35, (-0.3, -2.2)), (12.3, (-0.3, -2.4)), (13.0, (-0.3, -11.5)))
        elif t < 16.7:
            x, y = keys(t, (13.2, (0, 10.0)), (13.7, HOME), (14.1, HOME), (14.9, (C - 0.1, LEDGE)))
        else:
            sx, sy = shoe_place(t)
            x, y = keys(t, (16.7, (C - 0.1, LEDGE)), (OPEN, (sx - 0.35, sy + 0.1))) if t < OPEN else (sx - 0.35, sy + 0.1)
            if t > 22.05:
                x, y = keys(t, (22.05, (x, y)), (22.5, (0.0, HOME[1] - DOWN)))
                y += bounce(t, 22.05, 0.45, 0.9)
        return x, y + bounce(t, 13.7, 0.35, 0.5) + bounce(t, SNAKE + 0.95, 0.3, 0.5)

    def size(t):
        if KICK <= t < 13.2:          # against the glass
            k = go(t, KICK, KICK + 0.35)
            return (1.1 + 1.0 * k, 1.1 + 0.75 * k)
        return 1.1

    def mood(t):
        for end, m in ((5.2, "calm"), (7.3, "scared"), (8.6, "dizzy"), (10.4, "calm"), (KICK, "scared"), (14.0, "dizzy"), (15.6, "calm"), (17.2, "scared"), (99, "happy")):
            if t < end:
                return m

    def arms(t):
        if any(a < t < b for a, b in ((4.8, 5.8), (9.85, KICK), (15.0, 15.9))):
            return (172, 172)
        if KICK <= t < 13.7:
            return (120, 120)
        if 15.9 <= t < 17.0:
            return (150, 150)
        if 17.0 <= t < 22.2:
            return (150 + wave(t, 0.7, 14), 150 - wave(t, 0.7, 14))
        return (0, 0)
    walk = lambda t: 1.0 if any(a < t < b for a, b in ((4.0, 4.7), (9.0, 9.8), (14.1, 14.9))) else 0.0          # noqa: E731
    look = lambda t: (0.9 * math.sin(math.tau * t / 1.2), 0.7) if t < 1.2 else (0.8, 0.5) if SNAKE < t < 8.6 else (0.0, 0.8)          # noqa: E731
    h = n.node(at=place, size=size, rot=lambda t: (25 * go(t, KICK, KICK + 0.35)) if KICK <= t < 13.2 else 6 * math.sin(math.tau * t * 1.4) if 7.2 < t < 8.5 else 0,
               z=lambda t: 1.9 if KICK <= t < 13.2 else 0.62, show=(lambda t: t < SWAP) if live else True)
    head = pip(h, walk, mood, look, arms, plaster=lambda t: t > 13.0 and live)
    if live:
        circling(head.node(at=(0, 2.0)), lambda t: 7.4 < t < 8.5 or KICK + 0.35 < t < 12.4 or 13.6 < t < 14.0)
        for j in range(3):          # the snake ties him up
            b = h.node(at=(0, 0.75 + 0.36 * j), size=lambda t, j=j: (max(0.01, pop(t, 7.0 + 0.1 * j, 0.25) * (1 - go(t, 8.35, 8.55))), 1), z=0.4 + 0.02 * j, show=lambda t: 7.0 < t < 8.55)
            b.cut(line(curve((-0.85, 0.05), (0, -0.12), (0.85, 0.05)), 0.33), "#5fae55", 0)
            for x in (-0.45, 0.0, 0.45):
                b.cut(circle(x, -0.06, 0.09, n=10), "#f4d35e", 0.05, thick=0.02)
        bow = h.node(at=(0, 1.5), size=lambda t: max(0.01, pop(t, 7.3, 0.25) * (1 - go(t, 8.35, 8.55))), z=0.5, show=lambda t: 7.3 < t < 8.55)
        for sx in (-1, 1):
            bow.cut(blob((0, 0), (sx * 0.55, 0.32), (sx * 0.7, 0), (sx * 0.55, -0.32)), "#4b9a45", 0)


world = F.page()
stage(world, True)
for k in (1, 2):
    stage(world.node(at=(0, -DOWN * k)).node(clock=lambda t: 0.0), False)
countdown(world, 0.9, at=(0, 3.4), size=1.5)
hero(world)
hero(world.node(at=(0, -DOWN), show=lambda t: t >= SWAP).node(clock=lambda t: 0.0), live=False)
for x, begin in ((A, 7.2), (B, KICK + 0.1)):
    cross(world, begin, (x, 6.6), end=22.0, size=0.8)
tick(world, 17.3, (C, 6.6), end=22.0, size=0.8)

# ------------------------------------------------------------------ the snake looks down
sn = world.node(at=lambda t: keys(t, (SNAKE, (A + 1.55, 9.6)), (6.2, (A + 1.55, LEDGE + 2.75)), (8.5, (A + 1.55, LEDGE + 2.75)), (9.0, (A + 1.55, 9.6))), rot=lambda t: wave(t, 1.3, 5), z=0.75, show=lambda t: SNAKE < t < 9.0)
sn.cut(line(curve((0.1, 0.3), (0.35, 2.0), (0.0, 3.8), (0.3, 6.0), (0.2, 9.0)), 0.52), "#5fae55", 0, grid=0)
for j in range(9):
    sn.cut(circle(0.22 + 0.12 * math.sin(j), 1.1 + 0.85 * j, 0.13, n=10), "#f4d35e", 0.05, thick=0.02)
sn.cut(blob((0.75, 0.1), (0.5, 0.75), (-0.2, 0.7), (-0.95, 0.25), (-1.05, -0.15), (-0.5, -0.45), (0.4, -0.4)), "#6fc063", 0.08)
sn.eye(0.0, 0.42, 0.27, look=(-0.8, -0.3), z=0.14, seed=3, pupil=0.5)
sn.cut(line(curve((-0.95, -0.12), (-0.4, -0.22), (0.15, -0.02)), 0.08), INK, 0.14, thick=0.02)
sn.cut(circle(0.3, -0.05, 0.17, 0.1), "#f2a89c", 0.14, thick=0.02)
tongue = sn.node(at=(-1.0, -0.12), size=lambda t: (0.55 + 0.45 * math.sin(math.tau * t * 2.5), 1), z=0.06)
tongue.cut(line([(0, 0), (-0.5, -0.05)], 0.09), RED, 0)
tongue.cut(line([(-0.45, -0.05), (-0.68, 0.1)], 0.07), RED, 0.003)
tongue.cut(line([(-0.45, -0.05), (-0.68, -0.2)], 0.07), RED, 0.006)

# ------------------------------------------------------------------ the cow
cow = world.node(at=lambda t: keys(t, (10.45, (B + 1.9, 10.5)), (10.85, (B + 1.9, 4.6)), (13.1, (B + 1.9, 4.6)), (13.6, (B + 1.9, 10.5))), rot=lambda t: wave(t, 1.6, 4), z=0.85, show=lambda t: 10.45 < t < 13.6)
for sx in (-1, 1):
    cow.cut(blob((sx * 0.7, 0.75), (sx * 1.7, 0.95), (sx * 1.75, 0.45), (sx * 0.8, 0.25)), "#4c3b38", 0)
    cow.cut(blob((sx * 0.45, 1.05), (sx * 0.95, 1.75), (sx * 0.95, 1.1)), "#f1ddb0", 0)
cow.cut(blob((0, 1.35), (0.85, 1.1), (0.95, 0.1), (0.7, -0.8), (-0.7, -0.8), (-0.95, 0.1), (-0.85, 1.1)), "#fbf6ee", 0.05)
cow.cut(blob((0.15, 1.3), (0.85, 1.1), (0.92, 0.1), (0.35, 0.15)), "#4c3b38", 0.1, thick=0.03)
jaw = cow.node(at=lambda t: (0.12 * math.sin(math.tau * t * 1.5), -0.75), z=0.13)
jaw.cut(blob((-0.95, 0.3), (0, 0.5), (0.95, 0.3), (0.9, -0.35), (0, -0.6), (-0.9, -0.35)), "#f3b5a8", 0)
for sx in (-1, 1):
    jaw.cut(circle(sx * 0.42, 0.12, 0.14, 0.19, n=14), "#c97f78", 0.05, thick=0.02)
    cow.eye(sx * 0.45, 0.45, 0.28, look=(-0.7, -0.7), z=0.15, seed=6, pupil=0.6)
jaw.cut(line(curve((-0.45, -0.25), (0, -0.35), (0.45, -0.25)), 0.08), INK, 0.05, thick=0.02)
hoof = world.node(at=(B + 0.9, 7.6), rot=lambda t: 95 - 95 * go(t, 10.95, KICK) + 100 * go(t, KICK + 0.2, KICK + 0.6), z=1.1, show=lambda t: 10.9 < t < KICK + 0.6)
hoof.cut(line([(0, 0), (-0.6, -8.2)], 0.95, 0.72), "#fbf6ee", 0, grid=0)
hoof.cut(circle(-0.2, -3.4, 0.36, 0.8), "#4c3b38", 0.05, thick=0.03)
hoof.cut(rect(-1.15, -9.3, 0.0, -8.1, 0.2), "#4c3b38", 0.06)
bang = world.node(at=(B - 0.1, LEDGE + 2.2), size=lambda t: max(0.01, pop(t, KICK, 0.15) * (1 - go(t, KICK + 0.25, KICK + 0.45))), z=1.5, show=lambda t: KICK < t < KICK + 0.45)
bang.cut(star(0, 0, 2.0, 1.05, 9), "#f4b942", 0)
bang.cut(star(0, 0, 1.3, 0.7, 9), "#fff3b0", 0.06, thick=0.03)

# ------------------------------------------------------------------ the shoe with the parachute
sway = lambda t: 9 * math.cos(math.tau * (t - 18.3) / 1.9) * go(t, 18.0, 18.8) * (1 - go(t, 21.2, 22.0)) + 20 * (1 - go(t, 16.2, 16.55))          # noqa: E731
back = world.node(at=shoe_place, rot=sway, z=0.55, show=lambda t: 15.9 < t < 23.65)
back.cut(blob((-1.15, 1.25), (0.35, 1.25), (0.3, 0.4), (-1.1, 0.4), n=4), "#5b4596", 0)
front = world.node(at=shoe_place, rot=sway, z=1.1, show=lambda t: 15.9 < t < 23.65)
front.cut(poly((-1.25, 1.2), (0.3, 1.05), (0.75, 0.35), (2.2, 0.05), (2.35, -0.55), (-1.3, -0.55)), "#8a6cc9", 0)
front.cut(blob((1.45, 0.25), (2.25, 0.1), (2.5, -0.3), (2.3, -0.62), (1.4, -0.6)), "#f4b942", 0.05, thick=0.03)
front.cut(rect(-1.4, -0.95, 2.5, -0.5, 0.18), "#fff6e6", 0.06)
for j in range(3):
    front.cut(line([(0.1 + 0.36 * j, 0.62 - 0.2 * j), (0.5 + 0.36 * j, 0.95 - 0.22 * j)], 0.13), RED, 0.06, thick=0.03)
front.cut(blob((-1.3, 0.75), (-0.75, 0.6), (-0.6, 0.0), (-0.75, -0.5), (-1.32, -0.5), n=4), "#6f54b0", 0.05, thick=0.03)
para = world.node(at=lambda t: shoe_place(t), rot=sway, z=0.48, show=lambda t: OPEN < t < 23.65)
lines_up = lambda t: max(0.02, pop(t, OPEN, 0.5))          # noqa: E731
canopy = para.node(at=(0, 1.0), size=lambda t: (lines_up(t), lines_up(t)))
for x in (-2.3, -0.8, 0.8, 2.3):
    canopy.cut(line([(-0.35 + 0.12 * x, 0.0), (x, 4.0)], 0.05), "#fff6e6", -0.05, thick=0.02)
dome = [(-2.9, 3.9), (-2.5, 5.4), (-1.3, 6.4), (0, 6.75), (1.3, 6.4), (2.5, 5.4), (2.9, 3.9)]
canopy.cut(np.vstack([curve(*dome), scallop(-2.9, 2.9, 3.9, 0.32, 5, 3.9)[1:-1]]), "#f4b942", 0)
for x0, x1, top, c in ((-1.74, -0.58, 6.1, RED), (0.58, 1.74, 6.1, RED), (-0.58, 0.58, 6.72, WHITE)):
    canopy.cut(blob((x0, 3.95), ((x0 + x1) / 2, 4.2), (x1, 3.95), (x1 * 0.86, 5.4), (x1 * 0.35, top), (x0 * 0.35, top), (x0 * 0.86, 5.4), n=6), c, 0.05 + 0.04 * (c == WHITE), thick=0.03)
puff(world, OPEN - 0.45, (C, LEDGE + 0.2), 0.9)

if __name__ == "__main__":
    F.main()
