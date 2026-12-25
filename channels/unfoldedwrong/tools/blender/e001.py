"""001: a wolf's jaws over a sheep. He sits in a dentist's chair, she is the dentist, and thirty wolves are waiting."""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from cast import *  # noqa: E402,F403

LENGTH = 20.0
DOOR = 9.6          # the door of the waiting room opens
s = Sheet(LENGTH, (2.2, 6.8, 15.8, 17.2), down=True, table="#4d8f8b", inside=(MID, 1.6 - SECOND, 15.4))
one, two, three = s.one, s.two, s.three
near, close = (MID, 1.6 - SECOND, 15.4), (0.9, -SECOND - 1.4, 8.6)          # close: the wolf everybody points at
k = next(i for i, (t, v) in enumerate(s.view) if t > 15 and v == near)
s.view[k:k + 1] = [(12.1, near), (12.9, close), (14.5, close), (15.3, near), (15.5, near)]
gape = lambda t: 50 + 6 * math.sin(math.tau * t / 1.0)          # noqa: E731  the period fits the length 20 times

# ------------------------------------------------------------------ page 1: the cover
s.wall(one, "#f4b942")
for k in range(9):          # rays behind the jaws
    a0, a1 = math.radians(k * 40), math.radians(k * 40 + 17)
    ray = [(0.2, -0.6)]
    for a in (a0, a1):
        c, d = math.cos(a), math.sin(a)
        far = min((3.5 / abs(c)) if abs(c) > 1e-6 else 99, (7.0 / abs(d)) if abs(d) > 1e-6 else 99)
        ray.append((0.2 * 0 + c * far, -0.6 + d * far))
    one.cut(poly(*ray), "#f8cf6b", 0.03, thick=0.02)
jaws = one.node(at=lambda t: (1.45 + wave(t, 2.0, 0.08), 0.2), size=0.94, z=0.1)
snap = lambda t: max(max(0.0, 1 - abs(t - c) / 0.17) for c in (0.5, 1.35, 19.4))          # noqa: E731  he bites, almost
wolf_head(jaws, lambda t: gape(t) + 4 - 30 * snap(t), look=lambda t: (-0.8, -0.5))
lamb = one.node(at=lambda t: (-2.05 + shiver(t, 0.045, 4), -0.35 - 0.35 * snap(t) + shiver(t, 0.03, 5)), size=0.86, z=0.75)
sheep_head(lamb, look=lambda t: (0.75 * math.cos(math.tau * t / 1.0), 0.35), mouth="o")
one.cut(poly(*curve((-3.52, -3.6), (-2.0, -2.8), (0.5, -3.4), (3.52, -2.6)), (3.52, -7.77), (-3.52, -7.77)), "#7cb36a", 0.05)
for x, y in ((-2.6, -4.6), (-0.7, -5.4), (1.6, -4.4), (2.6, -6.2), (-1.9, -6.6)):
    for k in (-1, 0, 1):
        one.cut(line([(x, y), (x + 0.28 * k, y + 0.75 - 0.15 * abs(k))], 0.16, 0.05), "#5c9450", 0.12, thick=0.03)


# ------------------------------------------------------------------ page 2: the dentist
def surgery(p):
    s.wall(p, "#c4e7dc")
    p.cut(rect(-3.53, -7.78, RIGHT - 0.22, -5.2), "#8cc4b6", 0.03, thick=0.03)
    for k in range(7):
        p.cut(rect(-3.3 + k * 2.2, -5.3, -1.35 + k * 2.2, -5.12, 0.05), "#a9d9cb", 0.05, thick=0.02)
    # window and a poster of a tooth
    p.cut(rect(-2.9, 2.6, 0.3, 6.6, 0.2), "#ffffff", 0.05)
    p.cut(rect(-2.6, 2.9, 0.0, 6.3, 0.1), "#8ecdf0", 0.1, thick=0.02)
    p.cut(fluffy(-1.5, 4.3, 0.75, 0.38, 7), WHITE, 0.13, thick=0.03)
    p.cut(rect(-1.4, 2.9, -1.22, 6.3), WHITE, 0.16, thick=0.03)
    p.cut(rect(8.6, 2.9, 11.3, 6.5, 0.1), "#fdf1c7", 0.05)
    p.cut(blob((9.3, 5.7), (9.95, 5.45), (10.6, 5.7), (10.75, 4.9), (10.4, 3.5), (9.95, 4.3), (9.5, 3.5), (9.15, 4.9)), WHITE, 0.1)
    p.smile(9.95, 4.85, 0.55, 0.16, 0.08, z=0.16)
    for x in (9.7, 10.2):
        p.cut(circle(x, 5.12, 0.08, n=10), INK, 0.16, thick=0.02)
    # lamp on an arm
    p.cut(line(curve((6.6, 7.7), (6.4, 6.9), (4.6, 6.6), (3.1, 6.15)), 0.2), "#8896a8", 0.1)
    p.cut(poly((2.2, 6.4), (3.9, 6.6), (4.3, 5.7), (1.9, 5.45)), "#f2f5f8", 0.18)
    p.cut(poly((1.95, 5.5), (4.25, 5.72), (4.2, 5.45), (2.0, 5.22)), "#ffe27a", 0.2, thick=0.03)
    # chair
    p.cut(rect(4.9, -6.6, 8.4, -6.15, 0.2), "#5a6b80", 0.08)
    p.cut(rect(6.2, -6.3, 7.1, -4.2, 0.1), "#7b8da3", 0.06)
    chair = "#e8654f"
    p.cut(blob((8.6, 2.3), (9.6, 2.0), (9.3, -1.4), (8.4, -3.9), (6.0, -4.5), (2.6, -4.6), (2.5, -3.7), (6.2, -3.4), (7.6, -2.4)), chair, 0.12)
    p.cut(blob((2.9, -3.8), (3.5, -4.4), (2.0, -6.0), (1.3, -5.8)), "#cf523e", 0.1)
    # wolf in the chair
    w = p.node(z=0.2)
    w.cut(blob((8.5, 0.5), (8.6, -1.8), (7.6, -3.3), (5.6, -3.7), (4.9, -2.6), (5.6, -0.8), (6.7, 0.6)), WOLF, 0.05)
    w.cut(blob((6.6, 0.2), (6.9, -1.6), (6.2, -3.1), (5.3, -2.7), (5.7, -1.0)), WOLF_LIGHT, 0.11)
    w.cut(poly((5.2, 0.35), (7.6, 0.55), (6.9, -1.5), (5.5, -1.6)), "#bfe0f5", 0.24)
    w.cut(line(curve((5.6, -3.2), (4.0, -2.9), (2.7, -3.5), (1.9, -5.0)), 0.85, 0.6), WOLF, 0.1)
    w.cut(blob((2.3, -4.9), (2.1, -5.5), (0.8, -5.55), (0.7, -5.1), (1.5, -4.75)), WOLF_DARK, 0.16)
    w.cut(line(curve((8.6, -2.6), (10.3, -3.4), (10.6, -4.9 + 0.1)), 0.75, 0.35), WOLF_DARK, 0.02)
    for k, (x, y) in enumerate(((7.4, -1.0), (6.0, -1.1))):          # paws hold on to the arm rest
        a = w.node(at=lambda t, k=k: (shiver(t, 0.04, 20 + k), 0), z=0.3 - 0.1 * k)
        a.cut(line(curve((x, y), (x - 0.7, y - 1.2), (x - 1.8, y - 1.35)), 0.62), WOLF if k == 0 else WOLF_DARK, 0.03)
        for j in range(3):
            a.cut(circle(x - 2.0 + 0.0 * j, y - 1.15 - 0.2 * j, 0.2, 0.13), WOLF_LIGHT, 0.09, thick=0.03)
    p.cut(rect(3.4, -3.0, 6.9, -2.62, 0.18), "#cf523e", 0.24)
    head = p.node(at=lambda t: (6.75 + shiver(t, 0.03, 30), 1.35), rot=-4, size=0.80, z=0.5)
    wolf_head(head, lambda t: 46 + 5 * math.sin(math.tau * t / 1.0), look=lambda t: (-0.85, -0.25), sweat=lambda t: True)
    # the dentist on a stool
    p.cut(rect(-1.5, -5.95, 1.5, -5.4, 0.15), "#d98b4a", 0.1)
    p.cut(line([(-1.0, -5.8), (-1.3, -6.9)], 0.26), "#a8652f", 0.08)
    p.cut(line([(1.0, -5.8), (1.3, -6.9)], 0.26), "#a8652f", 0.08)
    d = p.node(at=(-0.1, -5.4), z=0.2)
    sheep_body(d.node(size=1.12), coat="#ffffff")
    h = d.node(at=lambda t: (0.2 + wave(t, 2.0, 0.07), 4.75), rot=lambda t: -6 + wave(t, 2.0, 3), size=0.98, z=0.3)
    sheep_head(h, look=(0.8, 0.15), worry=0, mouth="smile")
    h.cut(line([(-0.95, 0.95), (0.95, 0.95)], 0.2), "#4d5a70", 0.32)
    h.cut(circle(0.45, 1.25, 0.46), "#dfe9f2", 0.36)
    h.cut(circle(0.45, 1.25, 0.16), "#4d5a70", 0.42, thick=0.02)
    arm = d.node(at=lambda t: (1.1, 2.9), rot=lambda t: 12 + wave(t, 1.0, 5), z=0.72)
    arm.cut(line(curve((0, 0), (0.75, 0.1), (1.35, 0.55)), 0.62, 0.5), "#ffffff", 0.0)
    drill = arm.node(at=lambda t: (1.5 + shiver(t, 0.04, 40), 0.65 + shiver(t, 0.04, 41)), rot=22, z=0.06)
    drill.cut(rect(-0.35, -0.22, 0.95, 0.22, 0.1), "#5b7fa8", 0.02)
    drill.cut(rect(0.9, -0.12, 1.35, 0.12), "#c8d3de", 0.03)
    drill.cut(poly((1.3, 0.08), (1.3, -0.08), (2.0, 0.0)), "#8a97a6", 0.05)
    drill.cut(circle(0.0, 0.0, 0.3), "#4c4350", 0.1)


surgery(two)

# ------------------------------------------------------------------ page 3: the same room and the waiting room below
surgery(three)
s.wall(three, "#f7cfa9", row=1)
y0 = -SECOND
room = three.node(at=(0, y0))
room.cut(rect(-3.53, -7.78, RIGHT - 0.22, -6.9), "#c98f63", 0.03, thick=0.03)
for k in range(8):
    room.cut(rect(-3.5 + k * 2.0, -6.9, -2.6 + k * 2.0, 7.7), "#f9dabb", 0.025, thick=0.01)

scare = lambda t: go(t, DOOR, DOOR + 0.35) * (1 - 0.35 * go(t, DOOR + 1.2, DOOR + 2))          # noqa: E731
seats = [(c, r) for r in range(6) for c in range(6) if not (r < 3 and c > 3)]
assert len(seats) == 30
VICTIM, POINT = 13, 12.0          # seat of the wolf who is sent in first
hops = lambda t: max(0.0, 0.3 * math.sin(math.tau * (t - POINT - 0.6) * 1.6)) if POINT + 0.6 < t < 15.2 else 0.0          # noqa: E731
for i, (c, r) in enumerate(seats):
    def jump(t, i=i):
        x = (t - DOOR - 0.12 - 0.03 * (i % 7)) / 0.55
        return 0.75 * 4 * x * (1 - x) if 0 < x < 1 else 0.0
    seat = room.node(at=(-2.35 + c * 2.62, 6.0 - r * 2.42), size=0.98, z=0.05)
    if i == VICTIM:
        small_wolf(seat, i, scare, lambda t, jump=jump: jump(t) + hops(t))
        for k in range(3):
            d = seat.node(at=lambda t, k=k: ((-0.95, 0.95, 0.7)[k], 1.15 - 0.9 * ((t * 1.3 + k / 3) % 1)), z=0.6, show=lambda t: POINT + 0.4 < t < 15.6)
            d.cut(blob((0, 0.3), (0.16, 0), (0, -0.16), (-0.16, 0)), "#8fd3f4", 0)
        continue
    small_wolf(seat, i, scare, jump)
    # everybody points at the same one
    dx, dy = (seats[VICTIM][0] - c) * 2.62, (r - seats[VICTIM][1]) * 2.42
    way, late = math.degrees(math.atan2(dy, dx)), POINT + 0.05 * math.hypot(dx, dy)
    a = seat.node(at=(0.35 * (1 if dx >= 0 else -1), -0.15), rot=way, size=lambda t, late=late: (max(0.02, pop(t, late, 0.3) - go(t, 15.3, 15.6)), 1), z=0.42, show=lambda t, late=late: late < t < 15.6)
    dark = ("#58637f", "#6b5d55", "#4c5666", "#7b716c", "#636b8d")[i % 5]
    a.cut(line([(0, 0), (0.85, 0)], 0.24), dark, 0)
    a.cut(circle(0.9, 0, 0.2), dark, 0.02)
    a.cut(line([(0.95, 0.03), (1.3, 0.03)], 0.13), dark, 0.03)

# the door: behind it the dentist's helper with a very large drill
door = room.node(at=(9.65, 1.0), z=0.05)
door.cut(rect(-2.05, -0.75, 2.05, 6.35, 0.1), "#8a5a3a", 0.0)
door.cut(rect(-1.75, -0.6, 1.75, 6.05), "#33405c", 0.06, thick=0.02)
helper = door.node(at=lambda t: (-0.25 + 0.0 * t, -0.5 + 0.12 * wave(t, 0.8)), size=lambda t: 0.6 + 0.52 * (go(t, DOOR + 0.15, DOOR + 0.45) - go(t, 14.65, 15.0)), z=0.1, show=lambda t: DOOR + 0.15 < t < 15.05)
sheep_body(helper.node(at=(0, 0), size=0.95), coat="#ffffff")
hh = helper.node(at=(0, 3.75), rot=lambda t: wave(t, 1.6, 5), size=0.82, z=0.25)
sheep_head(hh, look=(-0.6, -0.3), worry=0, mouth="smile", seed=11)
hh.cut(rect(-0.75, 1.15, 0.75, 1.75, 0.12), WHITE, 0.32)
hh.cut(rect(-0.09, 1.25, 0.09, 1.65), "#e8654f", 0.38, thick=0.02)
hh.cut(rect(-0.2, 1.36, 0.2, 1.54), "#e8654f", 0.38, thick=0.02)
big = helper.node(at=(1.0, 2.0), rot=lambda t: 100 + wave(t, 0.8, 8), z=0.6)
big.cut(rect(-0.6, -0.3, 1.0, 0.3, 0.12), "#5b7fa8", 0)
big.cut(rect(0.95, -0.17, 1.4, 0.17), "#c8d3de", 0.03)
big.cut(poly((1.35, 0.13), (1.35, -0.13), (2.4, 0)), "#8a97a6", 0.04)
big.cut(circle(0, 0, 0.32), "#4c4350", 0.1)
open_door = lambda t: 118 * (go(t, DOOR, DOOR + 0.4) - go(t, 15.0, 15.55))          # noqa: E731
leaf = door.node(at=(-1.75, -0.6), size=(-1, 1), spin=lambda t: open_door(t), z=0.12)
leaf.cut(rect(-3.5, 0, 0, 6.65), "#d98b4a", 0.0, thick=0.09)
for a, b in ((0.45, 2.9), (3.4, 6.1)):
    leaf.cut(rect(-3.05, a, -0.45, b, 0.1), "#e6a364", 0.09, thick=0.04)
leaf.cut(circle(-3.15, 3.15, 0.2), "#f4d35e", 0.1, thick=0.12)

if __name__ == "__main__":
    s.film.main()
