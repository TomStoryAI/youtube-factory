"""003: a fin behind a swimmer. The shark only brings back a lost swimming ring. The beach empties, he eats his ice cream alone."""
import math
import pathlib
import random
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from cast import *  # noqa: E402,F403

LENGTH = 20.0
RUN = 9.2           # everybody runs
SIT = 11.7           # the shark comes up the beach
s = Sheet(LENGTH, (2.2, 7.0, 15.8, 17.2), down=False, table="#e8895f", paper="#fbf3df")
one, two, three = s.one, s.two, s.three
SKY, SEA, SEA2, DEEP, SAND = "#ffd99a", "#2f93bd", "#4fb0d2", "#2b7fa8", "#f3d9a0"
SHARK, SHARK_DARK, BELLY = "#6f8fae", "#56738f", "#e9f1f6"
LEVEL = 1.7          # height of the water


def ring(n, x=0.0, y=0.0, r=1.3, turn=0, z=0.0, squash=1.0):
    """Swimming ring with four red fields."""
    q = n.node(at=(x, y), rot=turn, size=(squash, 1), z=z)
    q.cut(circle(0, 0, r), "#fff8ec", 0, holes=[circle(0, 0, r * 0.52)])
    for k in range(4):
        a = [math.radians(90 * k + d) for d in range(-22, 23, 11)]
        q.cut(poly(*[(r * 1.01 * math.cos(b), r * 1.01 * math.sin(b)) for b in a], *[(r * 0.51 * math.cos(b), r * 0.51 * math.sin(b)) for b in reversed(a)]), "#e8533f", 0.05, thick=0.03)
    return q


def fin(n):
    """Fin over the water, the point leans to the right (he swims to the left)."""
    n.cut(blob((-1.6, -0.6), (-0.7, 1.1), (0.75, 2.7), (0.65, 1.2), (1.35, -0.6), n=7), SHARK_DARK, 0.0)
    n.cut(line(curve((-0.75, 0.1), (-0.25, 1.0), (0.3, 1.75)), 0.13, 0.04), SHARK, 0.06, thick=0.02)


def swimmer(n, scared=True, legs=False, splash=lambda t: 1.0):
    """Origin at the water line."""
    if legs:
        for k in (0, 1):
            g = n.node(at=(0.35, -1.6), rot=lambda t, k=k: 40 + wave(t, 0.5, 24, k / 2), z=-0.02 * k)
            g.cut(line([(0, 0), (0, -1.9)], 0.46, 0.34), "#e2a57c", 0.02)
            g.cut(blob((-0.2, -1.8), (0.25, -1.8), (0.5, -2.2), (-0.4, -2.2)), "#e2a57c", 0.05)
        n.cut(blob((-0.7, 0.1), (0.7, 0.1), (0.85, -1.1), (0.4, -1.9), (-0.4, -1.6), (-0.8, -0.8)), "#f5c9a3", 0.04)
        n.cut(blob((-0.6, -0.95), (0.85, -0.9), (0.55, -1.95), (-0.45, -1.7)), "#f4b942", 0.09)
    for k, sx in enumerate((-1, 1)):
        a = n.node(at=(sx * 0.85, 0.1), rot=lambda t, sx=sx, k=k: sx * (-28 + 30 * math.sin(math.tau * (t * 2 + k / 2))), z=0.08)
        a.cut(line(curve((0, 0), (sx * 0.8, 0.75), (sx * 0.85, 1.85)), 0.46, 0.36), "#f5c9a3", 0)
        a.cut(circle(sx * 0.87, 2.0, 0.32), "#f5c9a3", 0.03)
    h = n.node(at=(0, 1.15), rot=lambda t: shiver(t, 3, 5), size=0.92, z=0.14)
    child_head(h, hair="#3a2a2a", look=lambda t: (0.95, 0.2), seed=5)
    h.cut(blob((-1.42, 0.55), (-1.05, 1.5), (0, 1.8), (1.05, 1.5), (1.42, 0.55), (0, 0.85)), "#e4584f", 0.24)
    h.cut(rect(-1.4, 0.45, 1.4, 0.72, 0.1), WHITE, 0.3, thick=0.03)


def water(p, x0, x1, base, rows, top=LEVEL, clear=False):
    """Rows of waves in front of each other; the first one is the water line."""
    for k, (y, colour, z) in enumerate(rows):
        speed = 0.45 if k % 2 else -0.45
        n = round((x1 - x0) / 1.5)
        w = (x1 - x0) / n
        # A wave may only move inside its page: one wave width, then it starts again.
        r = p.node(at=lambda t, speed=speed, k=k: (0.0, 0.10 * math.sin(math.tau * (t / 2.0 + k * 0.3))), z=z)
        r.cut(scallop(x0, x1, y, 0.34, n, max(base, y - (0.9 if clear else 99))), colour, 0.0)
        for j in range(0, n, 2):
            f = r.node(at=lambda t, j=j, w=w, k=k, y=y: (x0 + w * (j + 0.5), y + 0.2), size=lambda t, j=j: (0.7 + 0.3 * math.sin(math.tau * (t / 1.0 + j * 0.2)), 1), z=0.05)
            f.cut(line(curve((-0.42, 0), (0, 0.14), (0.42, 0)), 0.09), "#dff3f8", 0, thick=0.02)


def drops(p, x, y, seed, on=lambda t: True):
    for k in range(6):
        r = random.Random(seed * 31 + k)
        vx, vy, ph = r.uniform(-2.2, 2.2), r.uniform(3.4, 5.2), r.random()
        q = p.node(at=lambda t, vx=vx, vy=vy, ph=ph: (x + vx * ((t * 1.25 + ph) % 1), y + vy * ((t * 1.25 + ph) % 1) - 6 * ((t * 1.25 + ph) % 1) ** 2),
                   size=lambda t, ph=ph: max(0.02, 1 - ((t * 1.25 + ph) % 1)), z=0.9, show=on)
        q.cut(blob((0, 0.24), (0.13, 0), (0, -0.13), (-0.13, 0)), "#dff3f8", 0, thick=0.03)


# ------------------------------------------------------------------ page 1
s.wall(one, SKY)
one.cut(circle(1.9, 5.9, 1.15), "#ff8f5a", 0.03)
for x, y in ((-2.0, 6.3), (-0.4, 5.2)):
    one.cut(fluffy(x, y, 0.95, 0.42, 8), WHITE, 0.05)
fin(one.node(at=lambda t: (1.95 - 0.55 * ease((t % 3.2) / 3.2) * (1 if t < 3.2 else 0) + wave(t, 2.0, 0.05), LEVEL + 0.5 + wave(t, 1.0, 0.08)), size=1.05, z=0.12))
water(one, -3.5, 3.5, -7.75, [(LEVEL + 0.2, SEA2, 0.06)])
swimmer(one.node(at=lambda t: (-1.35, LEVEL + 0.1 + wave(t, 1.0, 0.12)), size=0.95, z=0.25))
drops(one, -2.9, LEVEL, 1)
drops(one, 0.3, LEVEL, 7)
water(one, -3.5, 3.5, -7.75, [(LEVEL - 0.5, SEA, 0.55), (LEVEL - 2.4, SEA2, 0.62), (LEVEL - 4.3, SEA, 0.69), (LEVEL - 6.2, DEEP, 0.76), (LEVEL - 8.1, "#24698f", 0.83)])


# ------------------------------------------------------------------ page 2: look under water
def shark(n):
    """Side view, swims to the left, nose at (-4.6, 0)."""
    tail = n.node(at=(3.6, 0.1), size=lambda t: (1 + 0.16 * math.sin(math.tau * t / 1.0), 1), z=0.0)
    tail.cut(blob((-0.3, 0.45), (1.0, 0.7), (2.2, 2.5), (2.0, 0.9), (1.5, 0.0), (1.9, -1.4), (0.9, -0.5), (-0.3, -0.45), n=6), SHARK_DARK, 0.0)
    n.cut(blob((-4.7, 0.25), (-3.4, 1.35), (-0.8, 1.95), (1.8, 1.25), (4.0, 0.45), (4.0, -0.35), (1.8, -1.15), (-0.8, -1.7), (-3.2, -1.25), (-4.4, -0.45)), SHARK, 0.06)
    n.cut(blob((-4.3, -0.5), (-2.4, -0.45), (0.2, -0.65), (2.6, -0.75), (1.4, -1.25), (-0.8, -1.7), (-3.2, -1.25)), BELLY, 0.12, thick=0.03)
    n.eye(-3.0, 0.45, 0.40, look=lambda t: (-0.8, 0.25), z=0.14, seed=2, pupil=0.55)
    n.cut(circle(-2.45, -0.2, 0.3, 0.17), "#f2a89c", 0.18, thick=0.02)
    n.cut(line(curve((-4.35, -0.35), (-3.6, -0.75), (-2.6, -0.6), (-2.1, -0.15)), 0.12), INK, 0.2, thick=0.03)
    for k in range(3):
        n.cut(line(curve((-1.4 + 0.42 * k, 0.75), (-1.25 + 0.42 * k, 0.2), (-1.4 + 0.42 * k, -0.3)), 0.1), SHARK_DARK, 0.13, thick=0.02)
    f = n.node(at=(0.0, -0.9), rot=lambda t: wave(t, 1.0, 12), z=0.2)
    f.cut(blob((-0.7, 0.35), (0.7, 0.35), (1.6, -1.6), (0.6, -1.3), n=6), SHARK_DARK, 0)


def underwater(p):
    s.wall(p, SKY)
    p.cut(circle(9.4, 6.0, 1.2), "#ff8f5a", 0.03)
    for x, y in ((-2.0, 6.2), (3.6, 6.6), (6.2, 5.2)):
        p.cut(fluffy(x, y, 1.0, 0.42, 8), WHITE, 0.05)
    x0, x1 = -W / 2 + 0.24, RIGHT - 0.24
    fin(p.node(at=lambda t: (6.6 + wave(t, 2.0, 0.12), LEVEL + 0.35 + wave(t, 1.0, 0.1)), size=1.0, z=0.05))
    p.cut(rect(x0, -7.75, x1, LEVEL), "#8fd3e6", 0.08, thick=0.03)
    p.cut(rect(x0, -7.75, x1, -3.2), "#74c2db", 0.11, thick=0.02)
    p.cut(scallop(x0, x1, -6.1, 0.5, 5, -7.75), SAND, 0.14)
    shark(p.node(at=lambda t: (7.0 + wave(t, 2.0, 0.12), -0.95 + wave(t, 1.0, 0.12)), size=1.0, z=0.2))
    r = p.node(at=lambda t: (1.95 + wave(t, 2.0, 0.12), -0.75 + wave(t, 1.0, 0.12)), rot=lambda t: wave(t, 2.0, 10), z=0.5)
    ring(r, r=1.25)
    swimmer(p.node(at=lambda t: (-1.5, LEVEL - 0.15 + wave(t, 1.0, 0.12)), size=0.86, z=0.3), legs=True)
    drops(p, -2.8, LEVEL, 2)
    drops(p, 0.0, LEVEL, 6)
    water(p, x0, x1, LEVEL - 0.9, [(LEVEL - 0.25, SEA2, 0.75)], clear=True)
    for k, (x, y, c) in enumerate(((4.3, -4.2, "#ff9f6b"), (6.0, -4.8, "#f7d154"), (9.8, -4.0, "#ff9f6b"))):          # fish that watch
        f = p.node(at=lambda t, x=x, y=y, k=k: (x + wave(t, 2.0, 0.25, k * 0.3), y + wave(t, 1.6, 0.15, k * 0.4)), z=0.3)
        f.cut(poly((0.6, 0), (1.25, 0.5), (1.25, -0.5)), "#e27d4a", 0.0)
        f.cut(circle(0, 0, 0.8, 0.5), c, 0.04)
        f.eye(-0.35, 0.12, 0.2, look=(-0.2, 0.9), z=0.08, seed=k, pupil=0.55)
    for x, h in ((-2.9, 1.8), (-2.2, 1.2), (11.0, 2.0), (10.3, 1.3)):
        g = p.node(at=(x, -6.2), rot=lambda t, x=x: wave(t, 2.0, 6, x), z=0.25)
        g.cut(line(curve((0, 0), (0.25, h * 0.4), (-0.15, h * 0.75), (0.1, h * 1.2)), 0.34, 0.12), "#4fa871", 0)
    p.cut(star(2.4, -6.55, 0.62, 0.3), "#f2786a", 0.3)
    for k in range(5):
        b = p.node(at=lambda t, k=k: (3.6 + 0.3 * math.sin(k * 2 + t * 3), -0.3 + 1.6 * ((t * 0.6 + k / 5) % 1)), size=lambda t, k=k: 0.4 + 0.6 * ((t * 0.6 + k / 5) % 1), z=0.45)
        b.cut(circle(0, 0, 0.16, n=14), "#dff3f8", 0, holes=[circle(0, 0, 0.1, n=14)], thick=0.03)


underwater(two)
underwater(three)

# ------------------------------------------------------------------ page 3: the beach
s.wall(three, SAND, row=1)
beach = three.node(at=(MID, SECOND))
HALF = (RIGHT + W / 2) / 2
beach.cut(rect(-HALF + 0.22, 4.6, HALF - 0.22, 7.77), "#9fdcea", 0.02, thick=0.02)
beach.cut(fluffy(-4.2, 6.4, 1.2, 0.5, 8), WHITE, 0.05)
beach.cut(fluffy(3.2, 6.8, 1.0, 0.4, 8), WHITE, 0.05)
beach.cut(scallop(-HALF + 0.22, HALF - 0.22, 4.2, 0.45, 4, 3.2), "#e8c57f", 0.04)
for k, (x, y) in enumerate(((-3.2, 1.6), (3.3, 1.9), (-1.0, -1.8), (4.6, -3.0), (-5.0, -4.2))):
    c = ("#e4584f", "#3f9fb5", "#f28f5b", "#7d6bb5", "#4fa871")[k]
    q = beach.node(at=(x, y), rot=(-6, 5, 3, -4, 6)[k], z=0.03)
    q.cut(rect(-0.9, -1.5, 0.9, 1.0, 0.1), c, 0.0, thick=0.03)
    for j in range(3):
        q.cut(rect(-0.9, -1.2 + 0.75 * j, 0.9, -0.95 + 0.75 * j), WHITE, 0.03, thick=0.015)
for x, y, c in ((-4.9, 2.6, "#e4584f"), (1.4, 2.7, "#3f9fb5"), (-6.0, -2.4, "#7d6bb5")):          # umbrellas
    q = beach.node(at=(x, y), rot=lambda t, x=x: wave(t, 2.0, 1.5, x), z=0.3)
    q.cut(line([(0, -2.2), (0, 0.4)], 0.13), "#a8652f", 0)
    q.cut(blob((-1.7, 0.0), (-1.2, 1.0), (0, 1.55), (1.2, 1.0), (1.7, 0.0), (0, 0.2), n=6), c, 0.06)
    q.cut(blob((-0.6, 0.1), (-0.45, 1.0), (0, 1.5), (0.45, 1.0), (0.6, 0.1), (0, 0.17), n=6), WHITE, 0.12, thick=0.03)


def person(n, seed, fast):
    """Runs in place; origin between the feet."""
    r = random.Random(seed)
    skin = ("#f5c9a3", "#c98a5c", "#8a5a3c", "#eab38a")[seed % 4]
    suit = ("#e4584f", "#3f9fb5", "#7d6bb5", "#f28f5b", "#4fa871", "#d9548a")[seed % 6]
    hair = ("#3a2a2a", "#a8652f", "#e8c15a", "#6b3f2a", "#c9c3c0")[seed % 5]
    for k in (0, 1):
        g = n.node(at=(0.0, 0.85), rot=lambda t, k=k: fast(t) * 48 * math.sin(math.tau * (t * 2.5 + k / 2 + seed * 0.13)) + (1 - fast(t)) * (10 - 20 * k), z=0.02 * k)
        g.cut(line([(0, 0), (0, -0.8)], 0.24, 0.2), skin, 0)
    n.cut(blob((-0.38, 1.75), (0.38, 1.75), (0.42, 0.95), (0, 0.72), (-0.42, 0.95)), suit, 0.06)
    for k, sx in enumerate((-1, 1)):
        a = n.node(at=(sx * 0.36, 1.62), rot=lambda t, sx=sx, k=k: sx * (-120 * (1 - fast(t)) + fast(t) * 22 * math.sin(math.tau * (t * 2.5 + k / 2))), z=0.1)
        a.cut(line([(0, 0), (sx * 0.4, 0.75)], 0.2), skin, 0)
    h = n.node(at=(0, 2.2), rot=lambda t: shiver(t, 6 * fast(t), seed), z=0.12)
    h.cut(circle(0, 0.08, 0.53, 0.5), hair, 0)
    h.cut(circle(0, -0.04, 0.46), skin, 0.04)
    for sx in (-1, 1):
        h.eye(sx * 0.18, 0.05, 0.15, look=(0, -0.7), z=0.09, seed=seed, pupil=0.5)
    o = h.node(at=(0, -0.24), size=lambda t: (0.6 + 0.4 * fast(t), 0.25 + 0.75 * fast(t)), z=0.09)
    o.cut(circle(0, 0, 0.13, 0.15, n=14), "#8a2f3c", 0, thick=0.02)
    if r.random() < 0.4:
        n.cut(circle(0, 1.0, 0.72, 0.26), ("#f7d154", "#ff9fb2")[seed % 2], 0.16)


people = [(-3.1, 0.6, -1), (-1.6, 2.0, -1), (0.3, 0.9, 1), (3.4, 1.0, 1), (5.4, 2.0, 1), (-5.3, 0.2, -1), (-0.8, -2.8, -1), (1.8, -1.2, 1), (4.7, -3.8, 1),
          (-3.4, -2.2, -1), (-4.9, -5.2, -1), (2.7, -4.6, 1), (6.0, -0.9, 1), (0.6, -5.2, 1), (-2.2, -5.4, -1)]
for i, (x, y, way) in enumerate(people):
    begin = RUN + 0.05 * (i * 7 % 11)
    speed = 6.0 + 1.3 * (i * 5 % 4)
    fast = lambda t, begin=begin: go(t, begin - 0.35, begin) if t < 15.7 else 0.0          # noqa: E731

    def where(t, x=x, y=y, way=way, begin=begin, speed=speed):
        d = max(0.0, t - begin)
        return x + way * speed * d, y + abs(0.22 * math.sin(math.tau * t * 2.5)) * (1 if d > 0 else 0)
    q = beach.node(at=where, z=0.35 + 0.02 * (i % 5) + max(0, -y) * 0.03, show=lambda t, where=where: abs(where(t)[0]) < HALF - 0.75)
    person(q.node(size=(way * -1.12, 1.12)), i, fast)
for sx in (-1, 1):          # bushes at both edges, the runners vanish behind them
    for k in range(9):
        beach.cut(fluffy(sx * (HALF - 0.95), -6.9 + 1.65 * k, 0.62, 0.85, 7), "#5fae74" if k % 2 else "#4b9a63", 0.95 + 0.03 * (k % 2))

# the shark on his towel
up = lambda t: ease((t - SIT) / 0.9)          # noqa: E731
him = beach.node(at=lambda t: (0.4, -3.4 - 4.0 * (1 - up(t)) + 0.05 * math.sin(math.tau * t / 2.0)), size=lambda t: 0.25 + 1.05 * up(t), z=1.0, show=lambda t: SIT < t < 18.6)
him.cut(rect(-2.6, -3.0, 2.6, -1.6, 0.2), "#f7d154", -0.3)
him.cut(blob((1.2, -1.2), (2.3, -1.6), (3.4, -0.6), (2.9, -2.0), (3.1, -2.8), (1.0, -2.2)), SHARK_DARK, -0.1)
him.cut(blob((0.4, 4.2), (1.5, 2.6), (1.9, 0.0), (1.6, -2.1), (0, -2.6), (-1.6, -2.1), (-1.9, 0.0), (-1.5, 2.6), (-0.4, 4.2)), SHARK, 0.0)
him.cut(blob((0, 1.2), (1.1, 0.4), (1.25, -1.2), (0, -2.35), (-1.25, -1.2), (-1.1, 0.4)), BELLY, 0.07)
for sx in (-1, 1):
    him.eye(sx * 0.72, 2.35, 0.42, look=lambda t: (-0.9 * math.cos(max(0.0, t - SIT - 1.0) * 1.6), 0.1) if t < SIT + 2.6 else (0.5, -0.5), z=0.08, seed=9, pupil=0.55)
    him.cut(circle(sx * 1.05, 1.65, 0.26, 0.15), "#f2a89c", 0.1, thick=0.02)
him.cut(line(curve((-0.6, 1.35), (0, 1.55), (0.6, 1.35)), 0.11), INK, 0.12, thick=0.03, show=lambda t: t < SIT + 2.6)
him.cut(blob((-0.7, 1.55), (0, 1.4), (0.7, 1.55), (0.35, 0.95), (0, 0.85), (-0.35, 0.95)), "#8a2f3c", 0.12, thick=0.03, show=lambda t: t >= SIT + 2.6)
him.cut(line(curve((-1.6, 0.8), (-2.2, 0.1), (-1.8, -0.9)), 0.62, 0.35), SHARK_DARK, 0.06)
arm = him.node(at=(1.5, 0.75), rot=lambda t: 14 * go(t, SIT + 2.2, SIT + 2.6) + wave(t, 1.0, 3), z=0.2)
arm.cut(line(curve((0, 0), (0.75, -0.25), (0.75, 0.55)), 0.6, 0.38), SHARK_DARK, 0)
cone = arm.node(at=(0.7, 0.75), rot=6, z=0.1)
cone.cut(poly((-0.42, 0.55), (0.42, 0.55), (0, -0.85)), "#d9964f", 0.04)
for k, (x, y, c) in enumerate(((-0.28, 0.85, "#ff9fb2"), (0.28, 0.85, "#8fd8c4"), (0, 1.35, "#fff1c9"))):
    cone.cut(circle(x, y, 0.46), c, 0.08 + 0.05 * k)
cone.cut(circle(0, 1.88, 0.15), "#e4584f", 0.24)
tear = him.node(at=lambda t: (-0.85, 1.95 - 0.9 * ((t - SIT) * 0.8 % 1)), size=lambda t: max(0.05, 1 - 0.6 * ((t - SIT) * 0.8 % 1)), z=0.2, show=lambda t: SIT + 1.0 < t < SIT + 2.5)
tear.cut(blob((0, 0.36), (0.18, 0), (0, -0.2), (-0.18, 0)), "#8fd3f4", 0)
ring(beach.node(at=(3.9, -5.9), rot=12, z=0.4, show=lambda t: SIT + 0.3 < t < 18.6), r=1.1)

if __name__ == "__main__":
    s.film.main()
