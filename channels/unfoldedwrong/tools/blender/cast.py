"""Figures and the three-page sheet of Unfolded Wrong. All of our own making."""
import math

from paper import *  # noqa: F403

W, H = 7.5, 16.0          # one page
R_RADIUS, T_RADIUS = 0.25, 0.06
STRIP = math.pi * R_RADIUS
RIGHT = W / 2 + W + STRIP          # right edge of the open sheet
MID = (-W / 2 + RIGHT) / 2         # middle of the open sheet
SECOND = math.pi * T_RADIUS + H    # distance from the middle of the first row to the middle of the second


class Sheet:
    """Cover (page 1) opens to the right, page 2 opens up or down to page 3; at the end everything folds back.

    times: right opens, second opens, second closes, right closes (start of each move, in seconds)."""

    def __init__(self, length, times, down=True, paper=CREAM, table="#6fa8a0", inside=None, move=1.15, close=1.0, **film):
        a, b, c, d = self.times = times
        self.length, self.sign = length, -1 if down else 1
        self.right = lambda t: 1 - go(t, a, a + move) + go(t, d, d + close)
        self.second = lambda t: 1 - go(t, b, b + move) + go(t, c, c + close)
        self.R = Fold(0, W / 2, 1, W, R_RADIUS, self.right)
        self.T = Fold(1, self.sign * H / 2, self.sign, H, T_RADIUS, self.second)
        one, two = (0, 0, 9.25), (MID, 0, 17.4)
        three = (MID, self.sign * SECOND / 2, 19.7)
        near = inside or three
        self.view = [(0, one), (a - 0.2, one), (a + move + 0.35, two), (b - 0.2, (MID, 0, 16.9)), (b + move + 0.35, three),
                     ((b + c) / 2 + 0.6, near), (c - 0.3, near), (c + close + 0.1, two), (d + 0.1, two), (d + close + 0.45, one), (length, one)]
        film.setdefault("camera", lambda t: keys(t, *self.view))
        self.film = Film(length, table=table, **film)
        y0, y1 = (-H / 2 - SECOND, H / 2) if down else (-H / 2, H / 2 + SECOND)
        self.film.sheet(-W / 2, y0, RIGHT, y1, paper, [self.T, self.R])
        self.one = self.film.page([self.R], over=self.R, lift=self.right, crop=(-W / 2, -H / 2, W / 2, H / 2))
        self.two = self.film.page([self.T, self.R], over=self.T, lift=lambda t: self.second(t) * (1 - self.right(t)), crop=(-W / 2, -H / 2, RIGHT - 0.15, H / 2))
        self.three = self.film.page([self.T, self.R], lift=lambda t: 1 - self.second(t), crop=(-W / 2, y0, RIGHT, y1))
        self.desk(length)

    def desk(self, length):
        """Things that lie around the sheet: scissors, pencil, scraps of paper. They stay lower than the sheet."""
        d = self.film.page(base=-0.19)
        k = dict(thick=0.02)
        for x, y, turn, c, n in ((-1.6, 10.6, 20, "#f4b942", 3), (9.8, 11.4, 50, "#e8654f", 4), (1.4, 12.6, 75, "#f7f1e3", 4), (-2.0, -11.2, 10, "#f7f1e3", 4), (8.9, -10.4, 35, "#f4b942", 3),
                                 (10.6, -12.4, 5, "#e8654f", 5), (1.2, -13.0, 40, "#8fd0c8", 3), (6.0, 14.6, 15, "#8fd0c8", 4), (4.4, -14.6, 80, "#f7f1e3", 3)):
            d.node(at=(x, y), rot=turn).cut(circle(0, 0, 0.75, 0.55, n=n), c, 0.02, **k)
        p = d.node(at=(5.4, 11.2), rot=-14)
        p.cut(rect(-2.6, -0.24, 2.3, 0.24), "#f4b942", 0.03, **k)
        p.cut(rect(-2.6, -0.08, 2.3, 0.08), "#ffd866", 0.045, **k)
        p.cut(rect(-3.1, -0.24, -2.6, 0.24, 0.1), "#ef8fa0", 0.03, **k)
        p.cut(poly((2.3, 0.24), (2.3, -0.24), (3.1, 0)), "#f6dcb8", 0.03, **k)
        p.cut(poly((2.85, 0.08), (2.85, -0.08), (3.1, 0)), INK, 0.045, **k)
        q = d.node(at=(5.0, -11.4), rot=24)
        for s in (-1, 1):
            b = q.node(rot=s * 13)
            b.cut(poly((-0.1, -0.2), (2.9, 0.02), (2.9, 0.08), (-0.1, 0.24)), "#d5dde6", 0.03 + 0.012 * s, **k)
            b.cut(line([(0, 0), (-1.0, 0.0)], 0.34), "#e8654f", 0.045, **k)
            b.cut(circle(-1.65, 0.0, 0.78, 0.52), "#e8654f", 0.045, holes=[circle(-1.65, 0.0, 0.5, 0.27)], **k)
        q.cut(circle(0, 0, 0.12), INK, 0.07, **k)

    def wall(self, page, colour, row=0, edge=0.22):
        """Colour of a whole page; row 1 is the page that opens last."""
        y = self.sign * SECOND * row
        x1 = W / 2 if page is self.one else RIGHT
        page.cut(rect(-W / 2 + edge, y - H / 2 + edge, x1 - edge, y + H / 2 - edge), colour, 0, thick=0.02)


# ================================================================== wolf
WOLF, WOLF_DARK, WOLF_LIGHT, TOOTH, MOUTH, TONGUE = "#7f8ca8", "#58637f", "#cdd5e2", "#fffaf0", "#7a2338", "#ef7f8f"


def wolf_head(n, gape, look=(-0.6, -0.4), sweat=None, seed=1, brow=0):
    """Side view, looks to the left; the origin is the hinge of the jaw. gape = opening in degrees (function of time)."""
    g = gape if callable(gape) else (lambda t: gape)
    n.cut(blob((1.4, 1.2), (-0.6, 1.3), (-2.4, 1.0), (-2.6, -0.9), (-0.8, -1.7), (1.2, -1.2)), MOUTH, 0.02)
    low = n.node(rot=lambda t: g(t) * 0.55, z=0.10)
    low.cut(blob((-0.6, 0.25), (-2.2, 0.0), (-3.4, 0.1), (-3.9, 0.5), (-3.2, 0.62), (-1.4, 0.5)), TONGUE, 0.06)
    for i in range(5):
        x = -1.5 - i * 0.55
        low.cut(poly((x - 0.23, 0.0), (x + 0.23, 0.0), (x, 0.72 - 0.05 * i)), TOOTH, 0.12)
    low.cut(blob((0.9, 0.2), (-1.0, 0.12), (-2.8, 0.1), (-4.1, 0.22), (-4.35, -0.25), (-3.6, -0.75), (-1.6, -1.05), (0.4, -1.2), (1.5, -0.6)), WOLF_LIGHT, 0.18)
    up = n.node(rot=lambda t: -g(t) * 0.45, z=0.26)
    for x0, dark in ((1.35, True), (0.25, False)):
        up.cut(poly((x0 - 0.9, 3.4), (x0 + 0.35, 6.3), (x0 + 1.15, 3.5)), WOLF_DARK if dark else WOLF, -0.05 if dark else 0.02)
        if not dark:
            up.cut(poly((x0 - 0.45, 3.7), (x0 + 0.33, 5.5), (x0 + 0.75, 3.7)), "#e8a7a3", 0.07)
    for i in range(6):
        x = -1.35 - i * 0.53
        up.cut(poly((x - 0.24, 0.55), (x + 0.24, 0.55), (x, -0.45 + 0.06 * i)), TOOTH, 0.02)
    up.cut(blob((0.9, -0.7), (-0.6, 0.15), (-2.2, 0.4), (-4.2, 0.55), (-4.95, 1.2), (-4.4, 1.95), (-2.7, 2.15), (-1.7, 2.9), (-0.7, 3.95), (0.8, 4.3), (2.3, 3.6),
                (3.0, 2.0), (2.7, 0.2), (2.0, -0.9)), WOLF, 0.08)
    up.cut(blob((-0.7, 0.2), (-2.4, 0.42), (-4.2, 0.58), (-4.75, 1.1), (-3.4, 1.25), (-1.6, 1.25), (0.0, 1.0)), WOLF_LIGHT, 0.15)
    up.cut(circle(-4.55, 1.62, 0.52, 0.42, turn=-15), INK, 0.24)
    up.cut(circle(-4.7, 1.76, 0.13, 0.08, n=12), WHITE, 0.30, thick=0.02)
    for i in range(3):
        up.cut(circle(-2.9 - 0.42 * i, 0.82 + 0.05 * (i % 2), 0.06, n=8), WOLF_DARK, 0.21, thick=0.02)
    up.eye(-1.05, 2.45, 0.56, look=look, z=0.2, seed=seed, pupil=0.42)
    b = up.node(at=(-1.15, 3.25), rot=brow, z=0.24)
    b.cut(line([(-0.65, 0), (0.55, 0.1)], 0.24, 0.16), WOLF_DARK, 0.03)
    if sweat:
        for k, (x, y) in enumerate(((0.8, 3.2), (1.7, 2.3), (0.3, 1.7))):
            drop = up.node(at=lambda t, x=x, y=y, k=k: (x, y - 1.1 * ((t * 0.8 + k / 3) % 1)), size=lambda t, k=k: 0.001 + math.sin(math.pi * ((t * 0.8 + k / 3) % 1)), z=0.26, show=sweat)
            drop.cut(blob((0, 0.42), (0.2, 0.0), (0, -0.2), (-0.2, 0.0)), "#8fd3f4", 0)
    return up


def small_wolf(n, seed, scare, jump):
    """Front view, sits on a chair and shakes. scare 0..1, jump = height; both functions of time."""
    grey = ("#7f8ca8", "#96867c", "#6e7a8c", "#a59a94", "#8b93b3")[seed % 5]
    dark = ("#58637f", "#6b5d55", "#4c5666", "#7b716c", "#636b8d")[seed % 5]
    n.cut(rect(-0.72, -1.05, 0.72, 0.35, 0.18), "#d9704f" if seed % 2 else "#3f7f86", 0.0)
    n.cut(line([(-0.6, -0.9), (-0.66, -1.32)], 0.13), "#6b4a3a", 0.0)
    n.cut(line([(0.6, -0.9), (0.66, -1.32)], 0.13), "#6b4a3a", 0.0)
    b = n.node(at=lambda t: (shiver(t, 0.035 + 0.03 * scare(t), seed), jump(t)), z=0.06)
    b.cut(blob((0, 0.35), (0.52, 0.0), (0.58, -0.7), (0.0, -1.0), (-0.58, -0.7), (-0.52, 0.0)), grey, 0.02)
    b.cut(circle(0, -0.45, 0.32, 0.42), "#e6ebf2", 0.08, thick=0.03)
    for s in (-1, 1):
        b.cut(line([(s * 0.45, -0.1), (s * 0.18, -0.42)], 0.2), dark, 0.12)
        b.cut(circle(s * 0.3, -1.02, 0.24, 0.13), dark, 0.1)
    h = b.node(at=(0, 0.72), rot=lambda t: shiver(t, 2.5, seed + 90), z=0.14)
    for s in (-1, 1):
        h.cut(poly((s * 0.12, 0.35), (s * 0.52, 0.98), (s * 0.66, 0.18)), dark, 0.0)
    h.cut(blob((0, 0.52), (0.55, 0.36), (0.74, -0.08), (0.36, -0.46), (0, -0.58), (-0.36, -0.46), (-0.74, -0.08), (-0.55, 0.36)), grey, 0.04)
    h.cut(circle(0, -0.24, 0.36, 0.28), "#e6ebf2", 0.1, thick=0.03)
    h.cut(circle(0, -0.08, 0.13, 0.09, n=12), INK, 0.15, thick=0.03)
    m = h.node(at=(0, -0.35), size=lambda t: (1, 0.55 + 0.45 * scare(t) + 0.25 * abs(shiver(t, 1, seed + 5))), z=0.15)
    m.cut(rect(-0.2, -0.09, 0.2, 0.09, 0.05), MOUTH, 0, thick=0.02)
    m.cut(rect(-0.17, 0.0, 0.17, 0.07), TOOTH, 0.02, thick=0.02)
    for s in (-1, 1):
        e = h.node(at=(s * 0.27, 0.16), size=lambda t: 1 + 0.35 * scare(t), z=0.13)
        e.eye(0, 0, 0.17, look=lambda t: (0.6 * math.sin(t * 1.3 + seed), 0.2) if scare(t) < 0.3 else (0.5, 0.5), z=0, seed=seed, pupil=0.42)


# ================================================================== sheep
FACE = "#f6d7c3"


def sheep_head(n, look=(0, 0), worry=1.0, seed=3, mouth="o", wool=WHITE):
    n.cut(fluffy(0, 0.35, 1.5, 1.42, 11), wool, 0.0)
    for s in (-1, 1):
        ear = n.node(at=(s * 1.15, 0.25), rot=lambda t, s=s: s * (-18 + wave(t, 2.0, 7, 0.2 * s)), z=0.06)
        ear.cut(blob((0, 0.3), (s * 0.7, 0.35), (s * 1.15, -0.05), (s * 0.6, -0.32), (0, -0.2)), FACE, 0)
        ear.cut(blob((s * 0.2, 0.12), (s * 0.7, 0.16), (s * 0.9, -0.03), (s * 0.5, -0.14)), "#eba99c", 0.06, thick=0.02)
    n.cut(blob((0, 0.95), (0.85, 0.75), (1.05, 0.0), (0.72, -0.95), (0, -1.3), (-0.72, -0.95), (-1.05, 0.0), (-0.85, 0.75)), FACE, 0.12)
    n.cut(fluffy(0, 1.05, 0.85, 0.5, 7), wool, 0.2)
    for s in (-1, 1):
        n.eye(s * 0.42, 0.18, 0.38, look=look, z=0.2, seed=seed, pupil=0.48)
        n.cut(circle(s * 0.72, -0.42, 0.2, 0.13, n=16), "#f2a89c", 0.18, thick=0.02)
        if worry:
            n.cut(line([(s * 0.25, 0.86), (s * 0.62, 0.66)] if worry > 0 else [(s * 0.22, 0.68), (s * 0.62, 0.78)], 0.09), INK, 0.27, thick=0.03)
    n.cut(line(curve((-0.16, -0.42), (0, -0.52), (0.16, -0.42)), 0.07), INK, 0.2, thick=0.03)
    if mouth == "o":
        n.cut(circle(0, -0.8, 0.17, 0.2, n=16), MOUTH, 0.2, thick=0.02)
    else:
        n.smile(0, -0.72, 0.6, 0.2, 0.08)


def sheep_body(n, coat=None):
    """Stands on the ground at y = 0, about 3 high to the neck."""
    for x in (-0.55, 0.5):
        n.cut(line([(x, 1.0), (x, 0.1)], 0.42), "#4c4350", 0.0)
        n.cut(rect(x - 0.32, -0.02, x + 0.4, 0.26, 0.1), INK, 0.04)
    n.cut(fluffy(0, 1.9, 1.35, 1.25, 10), WHITE, 0.08)
    if coat:
        n.cut(blob((-0.75, 3.05), (0.75, 3.05), (1.35, 1.7), (1.5, 0.45), (0, 0.32), (-1.5, 0.45), (-1.35, 1.7)), coat, 0.18)
        n.cut(poly((-0.45, 3.1), (0.45, 3.1), (0, 2.2)), "#8fd0c8", 0.24, thick=0.03)
        for y in (1.7, 1.2, 0.7):
            n.cut(circle(0.12, y, 0.09, n=10), "#9aa7b8", 0.24, thick=0.03)


# ================================================================== ghosts
GHOST, GHOST_SHADE = "#f7f5fb", "#cfcbe6"


def ghost(n, seed, fear=lambda t: 0.0, look=(0, 0), mouth="o", colour=GHOST, arms=True, wail=False):
    """A small ghost, about 3 high, feet at y = 0."""
    b = n.node(at=lambda t: (shiver(t, 0.07 * fear(t), seed), wave(t, 2.0, 0.09, seed * 0.37)))
    hem = [(1.05 - 2.1 * k / 12, 0.18 + (0.26 if k % 2 else 0)) for k in range(13)]
    b.cut(blob((1.12, 1.3), *hem[::1], (-1.12, 1.3), (-0.95, 2.4), (0, 3.05), (0.95, 2.4), n=5), colour, 0.04)
    if arms:
        for s in (-1, 1):
            a = b.node(at=(s * 0.9, 1.45), rot=lambda t, s=s: s * (-15 + 60 * fear(t) + wave(t, 1.4, 6, seed * 0.2)), z=0.1)
            a.cut(blob((0, 0.25), (s * 0.6, 0.18), (s * 0.85, 0.0), (s * 0.5, -0.22), (0, -0.25)), colour, 0.02)
    for s in (-1, 1):
        e = b.node(at=(s * 0.36, 2.02), size=lambda t: 1 + 0.35 * fear(t), z=0.12)
        e.eye(0, 0, 0.27, look=look, z=0, seed=seed, pupil=0.55)
        b.cut(circle(s * 0.62, 1.62, 0.17, 0.1, n=14), "#f4b6c2", 0.1, thick=0.02)
    m = b.node(at=(0, 1.55), size=lambda t: (1, 0.45 + 0.9 * fear(t)), z=0.12)
    if mouth == "o":
        m.cut(circle(0, 0, 0.17, 0.22, n=16), "#4a3b63", 0, thick=0.02)
    else:
        m.smile(0, 0, 0.5, 0.2, 0.08, z=0)
    return b


# ================================================================== child
def child_head(n, hair="#7a4a2b", skin="#f5c9a3", look=(0, 0), happy=lambda t: 0.0, seed=8):
    n.cut(circle(0, 0.18, 1.5, 1.4), hair, 0.0)
    for s in (-1, 1):
        n.cut(circle(s * 1.36, -0.12, 0.27, 0.34), skin, 0.05)
    n.cut(blob((0, 1.1), (1.0, 0.8), (1.32, -0.1), (0.85, -1.0), (0, -1.28), (-0.85, -1.0), (-1.32, -0.1), (-1.0, 0.8)), skin, 0.1)
    n.cut(blob((-1.35, 0.45), (-1.0, 1.35), (0, 1.62), (1.05, 1.35), (1.35, 0.45), (0.85, 0.75), (0.35, 0.55), (-0.1, 0.85), (-0.6, 0.55)), hair, 0.18)
    for s in (-1, 1):
        n.eye(s * 0.5, 0.0, 0.4, look=look, z=0.17, seed=seed, pupil=0.5)
        n.cut(circle(s * 0.85, -0.5, 0.22, 0.14, n=16), "#f09a86", 0.16, thick=0.02)
    n.cut(circle(0, -0.32, 0.12, 0.09, n=12), "#e5a57e", 0.17, thick=0.03)
    o = n.node(at=(0, -0.72), show=lambda t: happy(t) < 0.5, z=0.17)
    o.cut(circle(0, 0, 0.22, 0.26, n=18), "#8a2f3c", 0, thick=0.02)
    g = n.node(at=(0, -0.62), show=lambda t: happy(t) >= 0.5, z=0.17)
    g.cut(blob((-0.55, 0.08), (0, 0.0), (0.55, 0.08), (0.3, -0.35), (0, -0.46), (-0.3, -0.35)), "#8a2f3c", 0, thick=0.02)
    g.cut(rect(-0.35, -0.1, 0.35, 0.02, 0.03), WHITE, 0.03, thick=0.02)


__all__ = [n for n in dir() if not n.startswith("_")]
