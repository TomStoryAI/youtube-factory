"""001: three doors. Treasure is painted on a wall, light is a train, the growl is a sleepy puppy, and behind him is the way:
a room with three doors."""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from mishap import *  # noqa: E402,F403

LENGTH = 24.0
A, B, C = PATHS
SILL, HOLE_W, HOLE_H = -2.0, 1.95, 4.2
K, INNER = 0.184, -0.25                # size and depth of the next room behind door C
MIDDLE = SILL + HOLE_H / 2
HOME = (0.0, -6.5)
NEXT = (C + K * HOME[0], MIDDLE + K * HOME[1])
SWAP = 21.5


def camera(t):
    k = go(t, 20.0, 23.7)
    # The zoom is even when the width shrinks by the same share in every moment.
    return (C * _aim(k), MIDDLE * _aim(k), 9 * K ** k, INNER * k)


def _aim(k):
    return (1 - K ** k) / (1 - K)


F = Film(LENGTH, camera, table=None, sun=(-0.45, 0.7, 1.6))
open_a = lambda t: go(t, 4.9, 5.35)          # noqa: E731
open_b = lambda t: go(t, 9.0, 9.4)          # noqa: E731
open_c = lambda t: 0.10 * go(t, 14.4, 14.7) + 0.9 * go(t, 14.9, 15.6)          # noqa: E731
growl = lambda t: 1.0 if t < 17.9 else 0.0          # noqa: E731


def grr(n, at, turn, k):
    q = n.node(at=lambda t: (at[0] + shiver(t, 0.05, k), at[1] + shiver(t, 0.05, k + 9)), rot=turn,
               size=lambda t: max(0.01, growl(t) * (0.55 + 0.45 * math.sin(math.tau * (t / 1.0 + k * 0.33)))), z=0.75)
    q.cut(line([(-0.55, 0), (-0.3, 0.28), (-0.05, -0.05), (0.2, 0.28), (0.5, 0.0)], 0.13), RED, 0)


def stage(n):
    # Wall with three openings, wallpaper, floor.
    holes = [rect(x - HOLE_W / 2, SILL, x + HOLE_W / 2, SILL + HOLE_H, 0.0) for x in PATHS]
    n.cut(rect(-7, SILL - 0.3, 7, 11), "#f3c8a8", 0, holes=holes, grid=0)
    for k in range(15):
        x = -6.6 + 0.95 * k
        for y in (2.6, 4.1, 5.6, 7.1, 8.6):
            if y > 2.7 or all(abs(x - p) > 1.3 for p in PATHS):
                n.cut(circle(x + (0.47 if int(y * 10) % 3 else 0), y, 0.13, n=10), "#e9b18c", 0.05, thick=0.015)
    n.cut(rect(-7, -11, 7, SILL - 0.02), "#8a6fa3", 0.06, grid=0)
    for k in range(5):
        n.cut(rect(-7, SILL - 0.9 - 1.75 * k, 7, SILL - 0.8 - 1.75 * k), "#775c91", 0.11, thick=0.015, grid=0)
    n.cut(rect(-7, SILL - 0.14, 7, SILL + 0.02), "#fff1dc", 0.12, holes=(), grid=0)
    n.cut(blob((-2.3, -6.7), (0, -5.6), (2.3, -6.7), (0, -7.6)), "#58a9d6", 0.13, thick=0.03)
    n.cut(blob((-1.8, -6.68), (0, -5.85), (1.8, -6.68), (0, -7.35)), "#8fd0ea", 0.16, thick=0.02)
    frames = ("#f4b942", "#fffaf0", "#4a3f55")
    leaves = ("#ffd866", "#cfe9f5", "#6b5a78")
    for k, x in enumerate(PATHS):
        # frame
        o = blob  # noqa: F841
        n.cut(poly((x - 1.25, SILL), (x - 1.25, SILL + HOLE_H + 0.3), (x + 1.25, SILL + HOLE_H + 0.3), (x + 1.25, SILL), (x + HOLE_W / 2, SILL),
                   (x + HOLE_W / 2, SILL + HOLE_H), (x - HOLE_W / 2, SILL + HOLE_H), (x - HOLE_W / 2, SILL)), frames[k], 0.07, grid=0)
        way = (open_a, open_b, open_c)[k]
        rattle = (lambda t: shiver(t, 2.0, 8) if growl(t) and 0 < math.sin(math.tau * t / 1.0) and t < 14.4 else 0.0) if k == 2 else (lambda t: 0.0)
        leaf = n.node(at=lambda t, x=x, rattle=rattle: (x + HOLE_W / 2 + 0.02 * rattle(t), SILL), spin=lambda t, way=way: 112 * way(t), z=0.05)
        w = HOLE_W + 0.02
        leaf.cut(rect(-w, 0, 0, HOLE_H), leaves[k], 0, thick=0.07, grid=0)
        for y0, y1 in ((0.35, 1.85), (2.2, 3.85)):
            leaf.cut(rect(-w + 0.28, y0, -0.28, y1, 0.08), ("#f4b942", "#e6f5fb", "#594965")[k], 0.07, thick=0.03)
        leaf.cut(circle(-w + 0.22, 2.02, 0.13), INK if k != 2 else GOLD, 0.08, thick=0.08)
        if k == 0:
            for y in (1.1, 3.0):
                leaf.cut(circle(-w / 2, y, 0.42), "#ffe9a0", 0.1, thick=0.04)
                leaf.cut(star(-w / 2, y, 0.3, 0.13), "#e39b22", 0.14, thick=0.03)
        elif k == 1:
            for j in range(8):
                a = math.tau * j / 8
                leaf.cut(line([(-w / 2 + 0.36 * math.cos(a), 3.0 + 0.36 * math.sin(a)), (-w / 2 + 0.6 * math.cos(a), 3.0 + 0.6 * math.sin(a))], 0.1), "#ffd84d", 0.1, thick=0.03)
            leaf.cut(circle(-w / 2, 3.0, 0.27), "#ffd84d", 0.1, thick=0.03)
        else:
            for j in range(3):          # scratches
                leaf.cut(line([(-1.35 + 0.3 * j, 3.5), (-1.05 + 0.3 * j, 2.6)], 0.1, 0.03), "#2f2738", 0.1, thick=0.02)
        sign(n, k, (x, SILL + HOLE_H + 1.45), size=0.95)
    for x, y in ((A - 0.5, -2.35), (A + 0.35, -2.55), (A - 0.1, -2.75), (A + 0.75, -2.3)):          # lost coins
        n.cut(circle(x, y, 0.2, 0.15), "#ffd84d", 0.14)
    for k in range(5):          # light under and beside door B
        q = n.node(at=(B - 0.8 + 0.4 * k, SILL - 0.05), size=lambda t, k=k: (1, 0.75 + 0.25 * math.sin(math.tau * (t + k * 0.23))), rot=(-24, -12, 0, 12, 24)[k], z=0.14, show=lambda t: t < 10.1)
        q.cut(poly((-0.13, 0), (0.13, 0), (0.24, -1.0), (-0.24, -1.0)), "#ffe98a", 0, thick=0.02)
    for k, (dx, dy, turn) in enumerate(((-1.35, 0.9, 75), (-1.45, 2.4, 95), (1.4, 1.6, -80))):
        grr(n, (C + dx, SILL + dy), turn, k)


def hero(n, live=True):
    """Pip on his way through the whole film; at 0 he stands at HOME."""
    def place(t):
        x, y = keys(t, (3.9, HOME), (4.8, (A, -3.7)), (5.9, (A, -3.7)), (6.1, (A, -0.9)), (6.6, (A, -0.9)), (7.3, (A, -3.6)), (7.9, (A, -3.6)),
                    (8.75, (B, -3.7)), (10.25, (B, -3.7)), (10.45, (B, -9.5)))
        if 11.0 <= t < 12.7:          # he comes down like a leaf
            k = (t - 11.0) / 1.7
            x, y = 2.6 * math.sin(math.tau * k * 1.5) * (1 - k), 9.5 - 16.0 * k
        elif t >= 12.7:
            x, y = keys(t, (13.4, HOME), (14.4, (C - 0.35, -4.2)), (19.8, (C - 0.35, -4.2)), (20.5, (C, SILL + 0.1)), (SWAP, NEXT))
        return x, y + bounce(t, 5.45, 0.3, 0.4) + bounce(t, 17.6, 0.35, 0.4)

    def size(t):
        if 6.08 < t < 7.6:          # flat on the painting
            k = go(t, 7.35, 7.6)
            return (1.15 * (1.35 - 0.35 * k), 1.15 * (0.72 + 0.28 * k))
        if 11.0 <= t < 12.95:
            k = go(t, 12.75, 12.95)
            return (1.15 * (1.3 - 0.3 * k), 1.15 * (0.42 + 0.58 * k))
        if t > 19.8:
            return keys(t, (19.8, 1.15), (20.5, 0.80), (SWAP, 1.15 * K))
        return 1.15

    def turn(t):
        return 38 * math.cos(math.tau * (t - 11.0) / 1.7 * 1.5) * (1 - (t - 11.0) / 1.7) if 11.0 <= t < 12.7 else 0.0

    def walk(t):
        return 1.0 if any(a < t < b for a, b in ((3.9, 4.8), (7.9, 8.75), (13.4, 14.4), (19.8, SWAP))) else 0.0

    def mood(t):
        for end, m in ((4.9, "calm"), (6.08, "happy"), (7.7, "dizzy"), (9.1, "calm"), (9.95, "happy"), (10.6, "scared"), (13.2, "dizzy"), (17.3, "scared"), (99, "happy")):
            if t < end:
                return m

    def arms(t):
        if 5.2 < t < 7.4 or 9.3 < t < 9.95:
            return (150, 150)
        if 9.95 < t < 13.0:
            return (95, 95)
        if 14.2 < t < 17.3:
            return (35 + shiver(t, 12, 1), 35 + shiver(t, 12, 2))
        if 18.2 < t < 19.6:
            return (70, 70)
        return (0, 0)

    def look(t):
        if t < 1.2:
            return (0.9 * math.sin(math.tau * t / 1.2), 0.5)
        if t < 3.9:
            return keys(t, (1.2, (0.0, 0.5)), (1.6, (-0.8, 0.5)), (2.4, (0.0, 0.6)), (3.2, (0.8, 0.5)), (3.8, (-0.8, 0.4)))
        return (0.0, 0.6)
    h = n.node(at=place, size=size, rot=turn, z=lambda t: 0.6 if t < 19.8 else keys(t, (19.8, 0.6), (20.4, 0.3), (SWAP, INNER + 0.6 * K)),
               show=(lambda t: not 10.5 < t < 11.0 and t < SWAP) if live else True, depth=1.0)
    head = pip(h, walk, mood, look, arms, plaster=lambda t: t > 13.0 and live)
    if live:
        circling(head.node(at=(0, 2.0)), lambda t: 6.5 < t < 7.6 or 12.9 < t < 13.4)


# ------------------------------------------------------------------ the room, and once more behind door C
room = F.page()
stage(room)
hero(room)
countdown(room, 0.9, at=(0, 6.35), size=1.35)
then = room.node(at=(C, MIDDLE), size=K, depth=K, z=INNER)
stage(then.node(clock=lambda t: 0.0))
hero(then.node(show=lambda t: t >= SWAP).node(clock=lambda t: 0.0), live=False)

# ------------------------------------------------------------------ door A: treasure
room.cut(rect(A - 1.3, SILL - 0.1, A + 1.3, SILL + 4.4), "#7a4a3a", -0.24, grid=0)
gold = room.node(at=lambda t: (A + (shiver(t, 0.06, 3) if 6.08 < t < 6.5 else 0), SILL), z=-0.17)
gold.cut(rect(-1.0, 0.0, 1.0, 4.3), "#ffe9a0", 0.0, thick=0.02)
for k in range(10):
    a = math.tau * k / 10
    gold.cut(poly((0, 1.9), (2.6 * math.cos(a), 1.9 + 2.6 * math.sin(a)), (2.6 * math.cos(a + 0.3), 1.9 + 2.6 * math.sin(a + 0.3))), "#ffd84d", 0.02, thick=0.01)
gold.cut(blob((-0.85, 0.9), (-0.6, 1.75), (0, 2.1), (0.6, 1.75), (0.85, 0.9)), "#f4b942", 0.05, thick=0.03)
for k, (x, y) in enumerate(((-0.5, 1.45), (0.1, 1.75), (0.5, 1.4), (-0.1, 1.3), (-0.3, 1.8))):
    gold.cut(circle(x, y, 0.2), "#ffe36e", 0.08 + 0.01 * k, thick=0.02)
gold.cut(rect(-0.92, 0.25, 0.92, 1.2, 0.08), "#a8652f", 0.12, thick=0.03)
gold.cut(rect(-0.92, 0.75, 0.92, 0.88), "#5b3a22", 0.15, thick=0.02)
gold.cut(rect(-0.17, 0.6, 0.17, 1.0, 0.05), "#ffe36e", 0.17, thick=0.02)
cross(room, 6.35, (A, SILL + HOLE_H + 1.45), end=22.0, size=0.85)

# ------------------------------------------------------------------ door B: light
room.cut(rect(B - 1.3, SILL - 0.1, B + 1.3, SILL + 4.4), "#fff6cf", -0.24, grid=0)
for k in range(8):
    a = math.tau * k / 8
    ray = room.node(at=(B, 0.2), rot=lambda t: 25 * t, z=-0.21)
    ray.cut(poly((0, 0), (1.9 * math.cos(a), 1.9 * math.sin(a)), (1.9 * math.cos(a + 0.35), 1.9 * math.sin(a + 0.35))), "#ffe98a", 0, thick=0.015)


def train(t):
    if t < 10.2:
        return 0.12 + 0.36 * go(t, 9.5, 10.2)
    return 0.48 + 3.4 * ((t - 10.2) / 0.75) ** 1.6


e = room.node(at=lambda t: (B + shiver(t, 0.03, 6), 0.1 - 13.5 * max(0.0, (t - 10.2) / 0.75) ** 2), size=train, z=lambda t: -0.14 if t < 10.2 else 1.6, show=lambda t: 9.45 < t < 10.95)
e.cut(poly((-1.3, -1.9), (1.3, -1.9), (1.9, -2.7), (-1.9, -2.7)), "#5b6472", 0.0)
e.cut(circle(0, 0, 1.95), "#3f5f9a", 0.03)
e.cut(circle(0, 0, 1.62), "#56505f", 0.07)
e.cut(circle(0, 0.65, 0.62), "#fff3b0", 0.12)
e.cut(circle(0, 0.65, 0.4), "#ffffff", 0.16, thick=0.03)
e.cut(rect(-1.55, -2.15, 1.55, -1.55, 0.1), RED, 0.14)
for sx in (-1, 1):
    e.cut(circle(sx * 1.05, -1.85, 0.34), "#c8d3de", 0.18)
    e.cut(circle(sx * 0.68, -0.18, 0.2), WHITE, 0.12)
    e.cut(circle(sx * 0.68, -0.18, 0.09), INK, 0.16, thick=0.02)
e.cut(line(curve((-0.55, -0.7), (0, -0.95), (0.55, -0.7)), 0.12), WHITE, 0.12)
e.cut(rect(-0.45, 1.8, 0.45, 2.9, 0.08), "#56505f", 0.0)
e.cut(rect(-0.62, 2.7, 0.62, 3.05, 0.08), RED, 0.05)
puff(room, 10.45, (B, -4.5), 1.6)
cross(room, 11.0, (B, SILL + HOLE_H + 1.45), end=22.0, size=0.85)

# ------------------------------------------------------------------ door C: the growl
dark = room.node(at=lambda t: (C, SILL - 4.8 * go(t, 16.7, 17.15)), z=-0.10, show=lambda t: t < 17.15)
dark.cut(rect(-1.1, -0.1, 1.1, 4.4), "#241f33", 0, thick=0.03, grid=0)
for sx in (-1, 1):
    eye = dark.node(at=(sx * 0.42, 2.6), size=lambda t: (1, blink(t, 3, 1.3)), rot=sx * 18, z=0.03)
    eye.cut(blob((-0.3, 0.0), (0, 0.2), (0.3, 0.0), (0, -0.12)), "#ffd84d", 0, thick=0.02)
    eye.cut(circle(0, 0.03, 0.06, 0.12, n=12), INK, 0.02, thick=0.01)


def dog(t):
    # asleep in the door, up and at him, then he lies down at the side
    x, y = keys(t, (18.1, (C, SILL + 0.15)), (18.45, (C + 0.35, -3.6)), (19.3, (C + 0.35, -3.6)), (19.85, (0.2, -5.0)))
    return x, y + bounce(t, 17.95, 0.45, 0.6) + bounce(t, 19.3, 0.5, 0.7)


FUR, FUR2 = "#c98f4f", "#8a5a3a"
awake = lambda t: t > 17.9          # noqa: E731
d = room.node(at=dog, size=lambda t: 0.72 + 0.28 * go(t, 18.1, 18.45), z=lambda t: -0.02 + 1.0 * go(t, 18.1, 18.3), show=lambda t: t > 16.65)
tail = d.node(at=(0.75, 0.5), rot=lambda t: 32 * math.sin(math.tau * t * 2.5) if awake(t) else 0, z=0)
tail.cut(line(curve((0, 0), (0.35, 0.4), (0.3, 0.85)), 0.26, 0.14), FUR2, 0)
d.cut(blob((-0.85, 0.3), (-0.3, 0.95), (0.6, 0.9), (1.0, 0.35), (0.7, 0.0), (-0.6, 0.0)), FUR, 0.03)
for x in (-0.55, 0.0, 0.6):
    d.cut(circle(x, 0.05, 0.24, 0.14), "#f0d2a2", 0.08)
dh = d.node(at=lambda t: (-0.35, 0.72 + (0.05 * math.sin(math.tau * t / 1.0) if not awake(t) else 0.25)), rot=lambda t: 0 if not awake(t) else wave(t, 0.7, 8), z=0.12)
dh.cut(circle(0, 0.15, 0.66, 0.56), FUR, 0)
for sx in (-1, 1):
    dh.cut(blob((sx * 0.35, 0.6), (sx * 0.8, 0.5), (sx * 0.9, -0.25), (sx * 0.58, -0.2)), FUR2, 0.05)
    dh.cut(line(curve((sx * 0.38 - 0.12, 0.2), (sx * 0.38, 0.12), (sx * 0.38 + 0.12, 0.2)), 0.06), INK, 0.1, thick=0.02, show=lambda t: not awake(t))
    dh.node(show=awake).eye(sx * 0.3, 0.24, 0.17, look=(0.0, 0.5), z=0.06, seed=4, pupil=0.7)
dh.cut(circle(0, -0.1, 0.34, 0.25), "#f0d2a2", 0.08)
dh.cut(circle(0, 0.03, 0.14, 0.1, n=16), INK, 0.13)
lick = dh.node(at=(0, -0.22), size=lambda t: (1, 0.6 + 0.4 * math.sin(math.tau * t * 2)), z=0.13, show=awake)
lick.cut(blob((-0.13, 0.05), (0.13, 0.05), (0.13, -0.3), (0, -0.4), (-0.13, -0.3)), "#ef7f8f", 0, thick=0.03)
snore = d.node(at=(0.15, 0.85), size=lambda t: 0.5 + 0.5 * (0.5 + 0.5 * math.sin(math.tau * t / 1.0)), z=0.3, show=lambda t: 17.0 < t < 17.85)
snore.cut(circle(0.25, 0.2, 0.32), "#cfeefa", 0, thick=0.03)
for k in range(4):          # hearts
    begin = 18.45 + 0.25 * k
    q = room.node(at=lambda t, b=begin, k=k: (C - 1.0 + 0.45 * k + 0.2 * math.sin(6 * t + k), -0.9 + 2.0 * (t - b)), size=lambda t, b=begin: 0.9 * max(0.01, math.sin(math.pi * clamp((t - b) / 1.1))), z=1.6,
                  show=lambda t, b=begin: b < t < b + 1.1)
    q.cut(blob((0, 0.18), (0.22, 0.38), (0.42, 0.15), (0, -0.38), (-0.42, 0.15), (-0.22, 0.38), n=6), "#ef5d6f", 0)
tick(room, 18.7, (C, SILL + HOLE_H + 1.45), end=22.0, size=0.85)

if __name__ == "__main__":
    F.main()
