"""Stage of Paper Mishap: Pip, three paths with letters, countdown, wrong and right marks. Paper kit from Unfolded Wrong."""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[3] / "unfoldedwrong/tools/blender"))
from paper import *  # noqa: E402,F403
from paper import _value  # noqa: E402,F401

RED, GREEN, GOLD = "#e4584f", "#4fa871", "#f4b942"
PATHS = (-2.95, 0.0, 2.95)


def bounce(t, start, length, height):
    x = (t - start) / length
    return height * 4 * x * (1 - x) if 0 < x < 1 else 0.0


# ================================================================== Pip
SKIN, HOOD, HOOD2, TROUSERS = "#f7d9b8", "#ef7a45", "#d9612e", "#3f6fa8"


def pip(n, walk=lambda t: 0.0, mood=lambda t: "calm", look=(0, 0), arms=None, plaster=lambda t: False):
    """About 3.1 high, origin between his feet. arms: function of time -> (left, right) in degrees, 0 = down."""
    arms = arms or (lambda t: (0, 0))
    for k, x in enumerate((-0.3, 0.3)):
        g = n.node(at=lambda t, x=x, k=k: (x, 0.95 + 0.12 * walk(t) * max(0, math.sin(math.tau * (t * 2 + k / 2)))),
                   rot=lambda t, k=k: 24 * walk(t) * math.sin(math.tau * (t * 2 + k / 2)), z=0.02)
        g.cut(rect(-0.2, -0.85, 0.2, 0.1), TROUSERS, 0)
        g.cut(rect(-0.26, -0.98, 0.34, -0.72, 0.1), INK, 0.04)
    b = n.node(at=lambda t: (0, 0.06 * walk(t) * abs(math.sin(math.tau * t * 2)) + wave(t, 2.0, 0.02)), z=0.08)
    b.cut(blob((-0.55, 1.75), (0.55, 1.75), (0.72, 0.85), (0, 0.72), (-0.72, 0.85)), HOOD, 0)
    b.cut(rect(-0.32, 0.95, 0.32, 1.25, 0.08), HOOD2, 0.05, thick=0.03)
    for k, sx in enumerate((-1, 1)):
        a = b.node(at=(sx * 0.55, 1.58), rot=lambda t, k=k, sx=sx: sx * arms(t)[k] + 20 * walk(t) * math.sin(math.tau * (t * 2 + k / 2)), z=0.08)
        a.cut(line([(0, 0), (sx * 0.2, -0.62)], 0.3), HOOD2, 0)
        a.cut(circle(sx * 0.25, -0.8, 0.18), SKIN, 0.03)
    h = b.node(at=(0, 1.72), rot=lambda t: shiver(t, 3, 3) if mood(t) == "scared" else wave(t, 2.0, 1.5), z=0.14)
    h.cut(blob((-0.95, 0.15), (-1.05, 0.95), (-0.75, 1.62), (0, 1.8), (0.75, 1.62), (1.05, 0.95), (0.95, 0.15), (0, -0.12)), HOOD, 0)
    h.cut(poly((-0.62, 1.55), (-0.95, 2.15), (-0.2, 1.72)), HOOD2, -0.02)
    h.cut(poly((0.62, 1.55), (0.95, 2.15), (0.2, 1.72)), HOOD2, -0.02)
    h.cut(rect(-0.76, 0.12, 0.76, 1.38, 0.38), SKIN, 0.06)
    h.cut(poly((-0.42, 1.36), (0.1, 1.4), (0.42, 1.34), (0.12, 1.02)), "#6b3f2a", 0.12)
    for sx in (-1, 1):
        e = h.node(at=(sx * 0.32, 0.78), size=lambda t: {"scared": 1.25, "happy": 1.1}.get(mood(t), 1.0), z=0.12, show=lambda t: mood(t) != "dizzy")
        e.eye(0, 0, 0.21, look=look, z=0, seed=2, pupil=0.55)
        h.cut(circle(sx * 0.55, 0.42, 0.14, 0.09, n=14), "#f2a07c", 0.12, thick=0.02)
        for turn in (45, -45):          # crossed-out eyes
            c, s = 0.17 * math.cos(math.radians(turn)), 0.17 * math.sin(math.radians(turn))
            h.cut(line([(sx * 0.32 - c, 0.78 - s), (sx * 0.32 + c, 0.78 + s)], 0.08), INK, 0.13, thick=0.03, show=lambda t: mood(t) == "dizzy")
    h.cut(line(curve((-0.16, 0.4), (0, 0.33), (0.16, 0.4)), 0.07), INK, 0.12, thick=0.03, show=lambda t: mood(t) == "calm")
    h.cut(blob((-0.26, 0.45), (0, 0.4), (0.26, 0.45), (0.13, 0.2), (-0.13, 0.2)), "#8a2f3c", 0.12, thick=0.03, show=lambda t: mood(t) == "happy")
    h.cut(circle(0, 0.33, 0.13, 0.16, n=16), "#8a2f3c", 0.12, thick=0.03, show=lambda t: mood(t) == "scared")
    h.cut(line([(-0.18, 0.3), (-0.06, 0.38), (0.06, 0.3), (0.18, 0.38)], 0.07), INK, 0.12, thick=0.03, show=lambda t: mood(t) == "dizzy")
    p = h.node(at=(0.45, 1.3), z=0.2, show=plaster)
    p.cut(line([(-0.28, -0.1), (0.28, 0.1)], 0.2), "#fff3d6", 0)
    p.cut(line([(-0.12, 0.26), (0.12, -0.26)], 0.2), "#fff3d6", 0.04)
    return h


def circling(n, on, r=1.0):
    """Stars around a dizzy head; origin at the head."""
    for k in range(4):
        q = n.node(at=lambda t, k=k: (r * math.cos(math.tau * (t * 0.9 + k / 4)), 0.35 * r * math.sin(math.tau * (t * 0.9 + k / 4))),
                   rot=lambda t: 90 * t, z=0.5, show=on)
        q.cut(star(0, 0, 0.26, 0.11), GOLD, 0, thick=0.04)


# ================================================================== letters and marks
def stroke(n, points, w, colour, z=0.0, soft=False):
    n.cut(line(curve(*points) if soft else points, w), colour, z, thick=0.05)


def letter(n, which, colour=INK, w=0.2):
    """About 1.1 high, centred."""
    if which == "A":
        stroke(n, [(-0.36, -0.5), (0, 0.5)], w, colour)
        stroke(n, [(0.36, -0.5), (0, 0.5)], w, colour, 0.004)
        stroke(n, [(-0.2, -0.16), (0.2, -0.16)], w * 0.9, colour, 0.008)
    elif which == "B":
        stroke(n, [(-0.27, -0.5), (-0.27, 0.5)], w, colour)
        stroke(n, [(-0.27, 0.5), (0.1, 0.48), (0.26, 0.26), (0.08, 0.04), (-0.27, 0.02)], w, colour, 0.004, True)
        stroke(n, [(-0.27, 0.02), (0.14, 0.0), (0.33, -0.24), (0.12, -0.48), (-0.27, -0.5)], w, colour, 0.008, True)
    elif which == "C":
        stroke(n, [(0.32, 0.32), (0.05, 0.5), (-0.28, 0.28), (-0.34, 0.0), (-0.28, -0.28), (0.05, -0.5), (0.32, -0.32)], w, colour, 0, True)
    elif which == "1":
        stroke(n, [(-0.2, 0.28), (0.06, 0.5), (0.06, -0.5)], w, colour)
    elif which == "2":
        stroke(n, [(-0.3, 0.26), (-0.05, 0.5), (0.27, 0.3), (0.14, 0.0), (-0.3, -0.48)], w, colour, 0, True)
        stroke(n, [(-0.3, -0.48), (0.32, -0.48)], w, colour, 0.004)
    elif which == "3":
        stroke(n, [(-0.28, 0.38), (0.02, 0.5), (0.28, 0.28), (0.0, 0.04)], w, colour, 0, True)
        stroke(n, [(0.0, 0.04), (0.32, -0.2), (0.04, -0.5), (-0.3, -0.38)], w, colour, 0.004, True)


COLOURS = ("#f28f5b", "#58a9d6", "#8b72c4")


def sign(n, k, at, swing=True, size=1.0, z=0.3):
    """Round sign A, B or C on two strings."""
    q = n.node(at=at, rot=lambda t: wave(t, 2.0, 3.5, 0.3 * k) if swing else 0, size=size, z=z)
    q.cut(circle(0, 0, 0.92), WHITE, 0)
    q.cut(circle(0, 0, 0.78), COLOURS[k], 0.05, thick=0.03)
    letter(q.node(size=1.0, z=0.09), "ABC"[k], WHITE)
    return q


def countdown(n, start, at=(0, 6.1), size=1.5):
    """3, 2, 1: one paper disc per second."""
    for k, digit in enumerate("321"):
        begin = start + k
        q = n.node(at=at, size=lambda t, b=begin: size * max(0.01, pop(t, b, 0.3) * (1 - go(t, b + 0.82, b + 1.0))), rot=lambda t, b=begin: 40 * (1 - go(t, b, b + 0.25)), z=1.4,
                   show=lambda t, b=begin: b < t < b + 1.0)
        q.cut(circle(0, 0, 1.0), WHITE, 0)
        q.cut(circle(0, 0, 0.86), (RED, GOLD, GREEN)[k], 0.06, thick=0.03)
        letter(q.node(size=1.15, z=0.1), digit, WHITE, 0.24)


def cross(n, start, at, end=999, size=1.0):
    q = n.node(at=at, size=lambda t: size * max(0.01, (2.2 - 1.2 * go(t, start, start + 0.18))), rot=-6, z=1.2, show=lambda t: start < t < end)
    q.cut(line([(-0.8, -0.8), (0.8, 0.8)], 0.42), RED, 0)
    q.cut(line([(-0.8, 0.8), (0.8, -0.8)], 0.42), RED, 0.05)


def tick(n, start, at, end=999, size=1.0):
    q = n.node(at=at, size=lambda t: size * max(0.01, pop(t, start, 0.35)), z=1.2, show=lambda t: start < t < end)
    q.cut(line([(-0.75, 0.0), (-0.2, -0.6), (0.85, 0.75)], 0.42), GREEN, 0)


def puff(n, start, at, size=1.0, colour=WHITE):
    """A cloud that bursts."""
    for k in range(7):
        a = math.tau * k / 7
        q = n.node(at=lambda t, a=a: (at[0] + size * 1.5 * go(t, start, start + 0.45) * math.cos(a), at[1] + size * 1.0 * go(t, start, start + 0.45) * math.sin(a)),
                   size=lambda t: size * max(0.01, math.sin(math.pi * clamp((t - start) / 0.6))), z=1.5 + 0.03 * k, show=lambda t: start < t < start + 0.6)
        q.cut(fluffy(0, 0, 0.55, 0.5, 7), colour, 0)


__all__ = [n for n in dir() if not n.startswith("_")]
