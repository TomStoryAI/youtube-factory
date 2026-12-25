"""002: a ghost over a child's bed. It is laundry. The small ghost who hangs it up is afraid of the child, and in the attic
his family is reading the scariest story they know."""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from cast import *  # noqa: E402,F403

LENGTH = 20.0
HELLO = 5.0          # the child waves
TURN = 11.0          # the page of the book turns
s = Sheet(LENGTH, (2.2, 7.4, 15.8, 17.2), down=False, table="#a8586e", paper="#efe7f5", inside=(MID, SECOND - 0.6, 14.6),
          sun=(0.5, 0.8, 1.5), warmth=(0.97, 0.95, 1.0))
one, two, three = s.one, s.two, s.three
NIGHT, NIGHT2, FLOOR = "#46548f", "#52619f", "#8a6a86"


def stars(p, places):
    for k, (x, y) in enumerate(places):
        q = p.node(at=(x, y), size=lambda t, k=k: 0.8 + 0.25 * math.sin(math.tau * t * 0.5 + k * 1.7), z=0.05)
        q.cut(star(0, 0, 0.26, 0.1), "#ffe9a0", 0, thick=0.03)


def bed(n, happy, look):
    """Origin: middle of the pillow."""
    n.cut(blob((-2.9, -1.6), (-2.9, 1.2), (-1.6, 2.1), (0, 2.35), (1.6, 2.1), (2.9, 1.2), (2.9, -1.6)), "#b0703f", 0.0)
    n.cut(blob((-1.9, 0.9), (0, 1.15), (1.9, 0.9), (2.15, -0.5), (0, -0.9), (-2.15, -0.5)), WHITE, 0.08)
    h = n.node(at=lambda t: (shiver(t, 0.05 * (1 - happy(t)), 3), 0.1 + 0.55 * happy(t)), size=0.95, z=0.16)
    child_head(h, look=look, happy=happy)
    b = n.node(z=0.5)
    b.cut(blob((-3.0, -1.1), (-1.5, -0.95), (0, -1.05), (1.5, -0.95), (3.0, -1.1), (3.15, -3.0), (3.0, -4.7), (0, -4.8), (-3.0, -4.7), (-3.15, -3.0)), "#e4584f", 0.0)
    for k in range(11):
        x, y = -2.3 + 1.15 * (k % 5) + 0.55 * (k // 5 % 2), -1.95 - 1.05 * (k // 5)
        b.cut(circle(x, y, 0.2), "#f7c95c", 0.06, thick=0.02)
    b.cut(rect(-3.05, -1.55, 3.05, -1.0, 0.25), "#f8eee0", 0.07)
    for k, sx in enumerate((-1, 1)):
        a = b.node(at=(sx * 1.25, -1.15), rot=lambda t, sx=sx: 0 if sx < 0 or happy(t) < 0.5 else -8 + 24 * math.sin(math.tau * t * 1.6), z=0.12)
        if sx > 0:
            a.cut(line([(0, -0.1), (0.45, 1.6)], 0.42), "#6fb3d9", 0.0, show=lambda t: happy(t) >= 0.5)
            a.cut(circle(0.5, 1.85, 0.36), "#f5c9a3", 0.05, show=lambda t: happy(t) >= 0.5)
            a.cut(circle(0, 0.12, 0.33, 0.25), "#f5c9a3", 0.05, show=lambda t: happy(t) < 0.5)
        else:
            a.cut(circle(0, 0.12, 0.33, 0.25), "#f5c9a3", 0.05)


def hanging(n, wide=1.0):
    """The bedsheet; origin at the pegs. About 6 wide and 6.6 high."""
    w = n.node(rot=lambda t: wave(t, 2.0, 2.2), z=0.1)
    hem = [(3.0 - 6.0 * k / 12, -6.6 + (0.55 if k % 2 else 0)) for k in range(13)]
    eyes = [blob((sx * 0.85, -1.35), (sx * 1.3, -2.0), (sx * 1.0, -2.85), (sx * 0.45, -2.3)) for sx in (-1, 1)]
    mouth = blob((-0.75, -3.6), (0, -3.35), (0.75, -3.6), (0.5, -4.7), (0, -4.95), (-0.5, -4.7))
    w.cut(blob((2.5, -3.2), *hem, (-2.5, -3.2), (-1.7, -0.9), (-0.7, 0.0), (0.7, 0.0), (1.7, -0.9), n=5), "#f3f1fa", 0.1, holes=[*eyes, mouth])
    for x in (-1.6, 1.5):
        w.cut(line(curve((x, -3.4), (x * 1.15, -4.8), (x * 1.2, -6.0)), 0.16, 0.05), "#d5d1ea", 0.16, thick=0.02)
    return w


def peg(n, x, y, colour="#e0a458"):
    n.cut(rect(x - 0.13, y - 0.55, x + 0.13, y + 0.35, 0.05), colour, 0.24)


# ------------------------------------------------------------------ page 1
s.wall(one, NIGHT)
stars(one, ((-3.0, 6.9), (3.0, 6.2), (-2.9, 1.0), (3.1, 0.3)))
for k in range(4):
    one.cut(rect(-3.0 + 1.9 * k, -6.3, -2.85 + 1.9 * k, 7.77), NIGHT2, 0.02, thick=0.02)
one.cut(rect(-3.52, -7.77, 3.52, -6.3), FLOOR, 0.03, thick=0.03)
swoop = lambda t: max(0.0, math.sin(math.tau * t)) ** 2          # noqa: E731
hanging(one.node(at=lambda t: (0, 7.0 - 0.35 * swoop(t)), size=lambda t: (1.06, 1.06 + 0.05 * swoop(t)), z=0.05))
bed(one.node(at=(0, -3.0), size=1.03, z=0.1), lambda t: 0.0, lambda t: (0.12 * math.sin(t * 5), 0.75))


# ------------------------------------------------------------------ page 2
def laundry(p):
    s.wall(p, NIGHT)
    p.cut(rect(-3.53, -7.78, RIGHT - 0.22, -5.6), FLOOR, 0.03, thick=0.03)
    for k in range(8):
        p.cut(rect(-3.0 + 2.0 * k, -5.6, -2.85 + 2.0 * k, 7.7), NIGHT2, 0.02, thick=0.02)
    p.cut(circle(10.2, 1.3, 1.45), "#8a6a50", 0.05)
    p.cut(circle(10.2, 1.3, 1.2), "#23305e", 0.11, thick=0.02)
    p.cut(circle(10.35, 1.45, 0.75), "#ffe9a0", 0.14, thick=0.02)
    p.cut(circle(10.0, 1.65, 0.62), "#23305e", 0.17, thick=0.02)
    happy = lambda t: 1.0 if t > HELLO else 0.0          # noqa: E731
    fear = lambda t: go(t, HELLO + 0.35, HELLO + 0.6) * (1 - 0.3 * go(t, HELLO + 2, HELLO + 3))          # noqa: E731
    p.cut(line(curve((-3.5, 6.6), (0.3, 6.05), (4.2, 5.9), (8.0, 6.05), (11.8, 6.7)), 0.12), "#f3e6cc", 0.12)
    hanging(p.node(at=(0.0, 6.05), size=0.95, z=0.05))
    for x in (-0.45, 0.45):
        peg(p, x, 6.0)
    for x, c in ((3.55, "#f28f5b"), (4.75, "#f28f5b")):          # a pair of socks
        k = p.node(at=(x, 5.85), rot=lambda t, x=x: wave(t, 2.0, 5, x), z=0.12)
        k.cut(blob((-0.3, 0.1), (0.3, 0.1), (0.32, -1.3), (0.95, -1.7), (0.8, -2.15), (0.0, -2.1), (-0.3, -1.6), n=6), c, 0.05)
        k.cut(rect(-0.32, -0.55, 0.32, -0.3), WHITE, 0.11, thick=0.02)
        k.cut(rect(-0.32, -1.05, 0.32, -0.8), WHITE, 0.11, thick=0.02)
        peg(k, 0, 0.0, "#6fc3b2")
    pants = p.node(at=(10.3, 6.35), rot=lambda t: wave(t, 2.0, 4), z=0.12)
    pants.cut(blob((-0.95, 0.05), (0.95, 0.05), (1.05, -1.1), (0.3, -1.15), (0, -0.85), (-0.3, -1.15), (-1.05, -1.1), n=5), "#f7c95c", 0.05)
    for x, y in ((-0.5, -0.4), (0.45, -0.35), (0.0, -0.6)):
        pants.cut(circle(x, y, 0.13), "#e4584f", 0.11, thick=0.02)
    peg(pants, -0.7, 0.0, "#6fc3b2")
    peg(pants, 0.7, 0.0, "#6fc3b2")
    bed(p.node(at=(0.0, -3.0), size=0.92, z=0.1), happy, lambda t: (0.1, 0.8) if t < HELLO - 0.3 else (0.95, 0.35))
    # step ladder and the small ghost
    for a, b in (((6.0, -6.6), (7.0, 0.3)), ((9.0, -6.6), (8.0, 0.3))):
        p.cut(line([a, b], 0.26), "#c98f4f", 0.12)
    for k in range(4):
        d = 0.24 * k
        p.cut(rect(6.15 + d, -5.6 + 1.6 * k, 8.85 - d, -5.35 + 1.6 * k, 0.05), "#e0a458", 0.16)
    p.cut(rect(6.5, 0.2, 8.5, 0.55, 0.1), "#e0a458", 0.2)

    def leap(t):
        x = (t - HELLO - 0.35) / 0.6
        return 0.9 * 4 * x * (1 - x) if 0 < x < 1 else 0.0
    g = p.node(at=lambda t: (7.5, 0.5 + leap(t)), size=1.05, z=0.25)
    body = ghost(g, 5, fear, look=lambda t: (-0.2, 0.75) if t < HELLO + 0.3 else (-0.9, -0.5), arms=False)
    for sx in (-1, 1):          # both arms up at the line
        body.cut(line(curve((sx * 0.7, 1.7), (sx * 0.95, 2.6), (sx * 0.4, 3.9)), 0.42, 0.34), GHOST, 0.2)
    drop = p.node(at=lambda t: (7.1, 5.3 - 18 * max(0.0, t - HELLO - 0.4) ** 2), rot=lambda t: 500 * max(0.0, t - HELLO - 0.4), z=0.6, show=lambda t: t < HELLO + 1.15)
    drop.cut(rect(-0.14, -0.5, 0.14, 0.5, 0.05), "#6fc3b2", 0)
    basket = p.node(at=(10.4, -6.7), z=0.2)
    basket.cut(blob((-1.0, 1.5), (-0.4, 2.2), (0.3, 1.9), (0.9, 2.2), (1.1, 1.4), (0, 1.0)), "#8fd3f4", 0.0)
    basket.cut(blob((-1.35, 1.6), (1.35, 1.6), (1.05, 0.0), (-1.05, 0.0), n=3), "#d9a066", 0.08)
    for k in range(3):
        basket.cut(rect(-1.1, 0.3 + 0.42 * k, 1.1, 0.42 + 0.42 * k), "#b57f48", 0.14, thick=0.02)


laundry(two)
laundry(three)

# ------------------------------------------------------------------ page 3: the attic
s.wall(three, "#3a3563", row=1)
top = three.node(at=(MID, SECOND))
top.cut(poly((-7.6, -7.7), (7.6, -7.7), (7.6, 1.8), (0, 7.6), (-7.6, 1.8)), "#574f8a", 0.02, thick=0.02)
for sx in (-1, 1):
    top.cut(line([(sx * 7.5, 1.7), (sx * 0.1, 7.35)], 0.62), "#8a5a3a", 0.08)
    top.cut(line([(sx * 5.0, 3.4), (sx * 5.0, -7.4)], 0.42), "#7a4f33", 0.05)
top.cut(rect(-7.3, 2.75, 7.3, 3.25), "#8a5a3a", 0.1)
top.cut(rect(-7.66, -7.75, 7.66, -6.6), "#7a5674", 0.05, thick=0.03)
for x in (-6.2, 6.2):
    for sx in (-1, 0, 1):          # a cobweb
        top.cut(line([(x, 2.7), (x + 0.7 * sx, 1.3)], 0.05), "#d5d1ea", 0.09, thick=0.02)
    top.cut(line(curve((x - 0.45, 1.8), (x, 1.6), (x + 0.45, 1.8)), 0.05), "#d5d1ea", 0.1, thick=0.02)
top.cut(circle(0, 0.2, 5.1), "#8f7bb0", 0.035, thick=0.015)          # light of the lamp
top.cut(circle(0, 0.2, 3.7), "#b79bb8", 0.045, thick=0.015)
panic = lambda t: go(t, TURN + 0.45, TURN + 0.8) * (1 - 0.25 * go(t, TURN + 2.6, TURN + 3.6))          # noqa: E731

old = top.node(at=lambda t: (0, 0.35 + wave(t, 2.0, 0.06)), size=1.75, z=0.08)
granny = ghost(old, 2, lambda t: 0.3 * panic(t), look=lambda t: (0.5 * math.sin(t * 2.2), -0.8), arms=False)
for sx in (-1, 1):
    granny.cut(circle(sx * 0.36, 2.02, 0.4), "#d9a441", 0.3, holes=[circle(sx * 0.36, 2.02, 0.31)], thick=0.03)
granny.cut(line([(-0.06, 2.05), (0.06, 2.05)], 0.07), "#d9a441", 0.31, thick=0.03)
granny.cut(fluffy(0, 3.0, 0.5, 0.36, 7), "#b9b4d6", 0.14)
granny.cut(fluffy(0, 3.42, 0.27, 0.24, 6), "#b9b4d6", 0.18)

book = top.node(at=lambda t: (0, -1.05 + wave(t, 2.0, 0.06)), size=1.18, z=0.55)
book.cut(rect(-3.1, -2.15, 3.1, 2.15, 0.15), "#a83e46", 0.0)
for sx in (-1, 1):
    book.cut(rect(sx * 0.06, -1.95, sx * 2.9, 1.95, 0.08), "#fff6df", 0.07)
    for k in range(5):
        if sx < 0:
            book.cut(rect(-2.6, 1.35 - 0.62 * k, -0.45 - 0.5 * (k % 2), 1.5 - 0.62 * k), "#b9ab94", 0.13, thick=0.015)
pic = book.node(at=(1.48, -0.1), size=0.88, z=0.13)
pic.cut(rect(-1.35, -1.85, 1.35, 1.85, 0.1), "#ffd166", 0.0, thick=0.02)
child_head(pic.node(at=(0, 0.1), size=0.80, z=0.03), hair="#d97b3a", look=(-0.3, -0.5), happy=lambda t: 1.0, seed=12)
page = book.node(at=(0.02, 0), spin=lambda t: -178 * (go(t, TURN, TURN + 0.55) - go(t, 15.2, 15.6)), z=0.5)
page.cut(rect(0.04, -1.95, 2.9, 1.95, 0.08), "#fff6df", 0.0, thick=0.025)
page.cut(rect(0.04, -1.95, 2.9, 1.95, 0.08), "#fff6df", -0.03, thick=0.025)
for k in range(5):
    page.cut(rect(0.45, 1.35 - 0.62 * k, 2.6 - 0.5 * (k % 2), 1.5 - 0.62 * k), "#b9ab94", 0.03, thick=0.015)
for sx in (-1, 1):
    book.cut(circle(sx * 3.05, -0.9, 0.42, 0.3), GHOST, 0.62)

for i, (x, y, size) in enumerate(((-5.6, -4.3, 0.95), (5.6, -4.3, 0.95), (-4.2, -6.3, 1.12), (-1.4, -6.8, 1.12), (1.4, -6.8, 1.12), (4.2, -6.3, 1.12),
                                  (-6.55, -6.9, 0.8), (6.55, -6.9, 0.8))):
    def up(t, i=i):
        x = (t - TURN - 0.5 - 0.04 * i) / 0.7
        return (1.5 + 0.4 * (i % 3)) * 4 * x * (1 - x) if 0 < x < 1 else 0.0
    kid = top.node(at=lambda t, x=x, y=y, up=up: (x * (1 - 0.10 * panic(t)), y + up(t)), size=size, z=0.75 + 0.18 * (i % 4))
    ghost(kid, 20 + i, panic, look=lambda t, x=x: (-x / 7, 0.75) if panic(t) < 0.4 else (0.6 * math.sin(t * 9 + x), 0.4),
          colour=("#f7f5fb", "#e4f1fb", "#fbe8ee")[i % 3])

if __name__ == "__main__":
    s.film.main()
