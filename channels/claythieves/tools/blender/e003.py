"""003: a mouse steals the cherry from a birthday cake. The lid flies open: the cake is for her, all her friends were hiding in it.
She puts the cherry back, everybody ducks, and she comes in once more, because it was so nice."""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from clay import *  # noqa: E402,F403

LENGTH = 24.0
TAKE, LANDS, BOOM, DUCK = 5.3, 6.6, 9.6, 17.8
TOP = 4.62                                # upper side of the cake
CAKE = (0.0, 0.6)
CHERRY = (0.0, 0.6, TOP + 0.42)


TABLE, UP, FRIENDS = (-0.45, -11.4, 4.7, -0.45, 0, 2.75), (0.0, -9.4, 6.5, 0, 0, 4.5), (0.0, -8.4, 6.3, 0, 0, 5.1)


def camera(t):
    """Always close to what happens: the mouse on the table, the cherry, the friends, then all of them together."""
    return keys(t, (0, TABLE), (3.0, TABLE), (4.2, UP), (5.9, UP), (6.7, (0.0, -11.2, 4.5, 0, 0, 2.6)), (BOOM - 0.15, (0.0, -10.6, 4.5, 0, 0, 2.6)), (BOOM + 0.35, FRIENDS),
                (11.7, (0.0, -7.9, 6.3, 0, 0, 5.1)), (12.6, (0.2, -11.9, 5.0, 0.2, 0, 3.1)), (17.4, (0.2, -11.0, 5.0, 0.2, 0, 3.1)), (19.0, (0.2, -11.0, 5.0, 0.2, 0, 3.0)), (19.9, UP), (20.8, UP), (21.8, TABLE), (99, TABLE))


F = Clay(LENGTH, camera, fill=0.7)
room = F.node()
room.box((0, 5.6, 6), (24, 1, 18), "#a8c9e8", 0.05)
for k in range(-4, 5):
    for j in range(8):
        room.ball((k * 1.5 + 0.75 * (j % 2), 5.08, 0.6 + 1.6 * j), (0.16, 0.05, 0.16), "#c4dcf2", fine=2)
room.box((0, -2, -0.5), (24, 16, 1), "#f3d6de", 0.05)          # table cloth
for k in range(-5, 6):
    room.box((k * 1.5, -2, 0.005), (0.72, 16, 0.02), "#e99db0", 0.005)
# bunting: flags, in the middle a picture of her
line = smooth_line([(-4.6, 4.9, 9.7), (-2.2, 4.9, 8.75), (0, 4.9, 8.5), (2.2, 4.9, 8.75), (4.6, 4.9, 9.7)], 4)
room.tube(line, 0.05, "#fff4de")
for i, p in enumerate(line[1:-1:2]):
    q = F.node(at=tuple(p), rot=lambda t, i=i: (0, wave(t, 2.4, 6, i * 0.2), 0))
    c = ("#e8654f", "#f4b942", "#69b36f", "#7f8fd8")[i % 4]
    q.blob([(-0.17, 0, -0.12, 0.17, 0.07, 0.13), (0.17, 0, -0.12, 0.17, 0.07, 0.13), (0, 0, -0.2, 0.27, 0.07, 0.2), (0, 0, -0.42, 0.17, 0.07, 0.2), (0, 0, -0.6, 0.08, 0.07, 0.16)], c, 0.035)
pic = F.node(at=(0, 4.75, 7.15), rot=lambda t: (0, wave(t, 2.4, 3), 0))
pic.box((0, 0, 0), (1.9, 0.12, 1.75), "#fff4de", 0.08)
pic.box((0, -0.07, 0), (1.6, 0.06, 1.45), "#ffd166", 0.05)
pic.ball((0, -0.14, -0.12), (0.42, 0.08, 0.38), "#c9b2c6")
for s in (-1, 1):
    pic.ball((0.4 * s, -0.12, 0.27), (0.28, 0.06, 0.28), "#c9b2c6")
    pic.ball((0.4 * s, -0.17, 0.27), (0.18, 0.04, 0.18), "#f3a9b6")
    pic.ball((0.15 * s, -0.23, -0.02), (0.055, 0.03, 0.07), INK, shiny=True)
pic.ball((0, -0.24, -0.16), (0.08, 0.05, 0.06), "#ee6f86", shiny=True)
pic.tube([(-0.16, -0.22, -0.28), (0, -0.23, -0.34), (0.16, -0.22, -0.28)], 0.022, INK, sides=8)

# ------------------------------------------------------------------ the cake
quake = lambda t: 1 + (0.03 * math.sin(math.tau * t * 5) if 8.5 < t < BOOM else 0) + 0.0          # noqa: E731
stand = F.node(at=(*CAKE, 0), size=(5.6, 5.6, 2.0))
stand.prop("stand")
base = F.node(at=(*CAKE, 0.86), size=lambda t: times((quake(t), quake(t), 2 - quake(t)), squash(t, BOOM + 0.02, 0.18), squash(t, DUCK + 0.75, 0.1)))
base.lathe([(0, 0), (1.62, 0), (1.72, 0.1), (1.72, 1.75), (1.64, 1.86), (0, 1.86)], "#c98a56")
base.lathe([(1.7, 0.72), (1.79, 0.76), (1.79, 1.06), (1.7, 1.1)], "#fff1df")
for k in range(16):          # icing that runs down
    a = math.tau * k / 16
    long = 0.32 + 0.2 * (k * 7 % 5) / 4
    base.ball((1.68 * math.cos(a), 1.68 * math.sin(a), 1.72 - long / 2), (0.24, 0.24, long), "#f59ab5", fine=3)
base.lathe([(0, 1.78), (1.66, 1.78), (1.78, 1.86), (1.72, 1.98), (0, 1.98)], "#f59ab5")
tier = base.node(at=(0, 0, 1.95))
tier.lathe([(0, 0), (1.2, 0), (1.26, 0.08), (1.26, 1.36), (1.1, 1.36), (1.08, 0.2), (0, 0.2)], "#fff1df")
for k in range(12):
    a = math.tau * k / 12
    tier.ball((1.28 * math.cos(a), 1.28 * math.sin(a), 0.1), 0.17, "#7fcfc0", fine=3)
    tier.ball((1.27 * math.cos(a + 0.26), 1.27 * math.sin(a + 0.26), 0.72), 0.1, ("#e8654f", "#f4b942", "#7f8fd8")[k % 3], fine=3)


def lid_at(t):
    if t < 13:
        x, y, z = keys(t, (BOOM, (0, 0, 1.36)), (BOOM + 0.35, (1.2, 0.5, 4.6)), (BOOM + 0.9, (2.65, 0.2, -0.7)), (99, (2.65, 0.2, -0.7)))
        return x, y, z
    return keys(t, (DUCK, (2.65, 0.2, -0.7)), (DUCK + 0.4, (1.2, 0.2, 3.4)), (DUCK + 0.75, (0, 0, 1.36)))


lid = tier.node(at=lid_at, rot=lambda t: (0, keys(t, (BOOM, 0), (BOOM + 0.9, 430), (13, 430), (DUCK, 430), (DUCK + 0.7, 360)) + (0 if t < 13 else 0), 0) if BOOM < t < DUCK + 0.7 else (0, 0, 0))
lid.lathe([(0, 0), (1.26, 0), (1.36, 0.1), (1.3, 0.24), (0, 0.3)], "#f59ab5")
for k in range(9):
    a = math.tau * k / 9
    lid.blob([(0.95 * math.cos(a), 0.95 * math.sin(a), 0.3, 0.2, 0.2, 0.12), (0.95 * math.cos(a), 0.95 * math.sin(a), 0.44, 0.11, 0.11, 0.12)], "#fffaf0", 0.04)
for k in (-1, 1):
    cd = lid.node(at=(0.55 * k, 0.1, 0.25))
    cd.tube([(0, 0, 0), (0, 0, 0.62)], 0.08, "#7fcfc0" if k < 0 else "#f4b942")
    fl = cd.node(at=(0, 0, 0.8), size=lambda t, k=k: (1, 1, 1 + 0.2 * math.sin(math.tau * t * 3 + k)))
    fl.ball((0, 0, 0), (0.08, 0.08, 0.16), "#ffb43c", shiny=True, fine=3)


# ------------------------------------------------------------------ the mouse
M = 0.78


def m_at(t):
    x, y, z = keys(t, (0.0, (-2.75, -2.75, 0)), (1.1, (-2.3, -2.9, 0)), (1.8, (-2.3, -2.9, 0)), (2.5, (-1.5, -2.7, 0)), (2.9, (-1.5, -2.7, 0)),
                   (3.45, (-0.55, -0.55, 2.86)), (3.9, (-0.55, -0.55, 2.86)), (4.35, (-0.62, 0.35, TOP)), (TAKE + 0.5, (-0.62, 0.35, TOP)),
                   (LANDS, (-1.2, -3.4, 0)), (7.0, (-1.2, -3.4, 0)), (8.2, (0.6, -3.7, 0)), (19.0, (0.6, -3.7, 0)),
                   (19.6, (0.5, -0.75, 2.86)), (20.0, (0.55, 0.3, TOP)), (20.9, (0.55, 0.3, TOP)), (21.6, (-1.3, -3.2, 0)), (21.9, (-1.3, -3.2, 0)), (22.8, (-4.6, -2.7, 0)), (23.15, (-4.6, -2.75, 0)), (24.0, (-2.75, -2.75, 0)))
    z += hop(t, 2.9, 0.55, 0.8) + hop(t, 3.9, 0.45, 0.7) + hop(t, TAKE + 0.5, LANDS - TAKE - 0.5, 1.6) + hop(t, BOOM + 0.05, 0.5, 1.2)
    z += hop(t, 19.0, 0.6, 0.8) + hop(t, 19.6, 0.4, 0.7) + hop(t, 20.9, 0.7, 1.2)
    z += sum(hop(t, 14.4 + 0.5 * k, 0.45, 0.45) for k in range(6))
    return x, y, z


def m_heading(t):
    return keys(t, (0, 75), (1.15, 75), (1.3, 0), (1.5, 0), (1.7, 100), (2.5, 100), (2.7, 160), (3.9, 160), (4.3, 80), (4.6, 60), (TAKE + 0.4, 60), (TAKE + 0.7, 0), (7.0, 0), (7.15, 80), (8.1, 80), (8.3, 0),
                (8.9, 0), (9.2, 60), (BOOM + 0.2, 60), (BOOM + 0.5, 170), (11.3, 170), (11.7, 0), (13.0, 0), (13.3, 25), (18.4, 25), (18.9, 170), (19.7, 170), (20.0, -70), (20.6, -70), (20.85, 0), (21.7, 0), (21.9, -85), (22.85, -85), (23.1, 75), (24, 75))


holds = lambda t: TAKE < t < BOOM + 0.05 or 11.9 < t < 20.3          # noqa: E731


def m_arms(t):
    if holds(t) and not BOOM < t < 11.9:
        up = 0.5 + 0.5 * math.sin(math.tau * t * 2) if 14.4 < t < 17.4 else 0
        return ((78 + 70 * up, -16), (78 + 70 * up, -16))
    if TAKE - 0.6 < t <= TAKE:
        return ((80, -16), (80, -16))
    if BOOM <= t < 11.9:
        return ((150 + wave(t, 0.3, 14), 20), (150 - wave(t, 0.3, 14), 20))
    if 1.3 < t < 1.7 or 21.6 < t < 21.9:
        return ((120, -20), (0, 8))          # shh
    s = 12 * math.sin(math.tau * t * 2)
    return ((55 + s, 5), (55 - s, 5))


mouse = Animal(F, "mouse", at=m_at, heading=m_heading, size=M, arms=m_arms, seed=3,
               walk=lambda t: 2.5 if t < 1.1 or 1.8 < t < 2.5 or 21.9 < t < 22.8 or t > 23.15 else 3.4 if 7.0 < t < 8.2 else 0,
               mouth=lambda t: 0.95 if BOOM + 0.1 < t < 12.4 else 0.6 if 13.2 < t < 17.6 else 0.7 if 8.5 < t < 9.1 else 0,
               look=lambda t: (0.8 * math.sin(math.tau * t), 0) if t < 1.7 or t > 22.9 else (0, 0.6) if t < 2.9 else (0.2, 0.1) if t < 8.4 else (0, -0.6) if t < 9.1 else (0.4, 0.9) if t < 19 else (0, 0),
               lids=lambda t: 0.4 if 5.4 < t < 5.8 else 0, brows=lambda t: -1 if BOOM < t < 12.6 else 0,
               squash=lambda t: times(squash(t, 3.45, 0.18), squash(t, 4.35, 0.18), squash(t, LANDS, 0.28), squash(t, BOOM + 0.55, 0.25), squash(t, 20.0, 0.15), squash(t, 21.6, 0.22)))


# ------------------------------------------------------------------ the cherry
def cherry_at(t):
    if t < TAKE - 0.1:
        x, y, z = CHERRY
        return x, y, z
    if BOOM + 0.05 <= t < 11.9:          # she drops it, it rolls and comes back to her
        x, y, z = keys(t, (BOOM + 0.05, (1.1, -4.1, 0.9)), (BOOM + 0.45, (1.25, -4.4, 0.3)), (10.8, (-0.6, -5.0, 0.3)), (11.5, (0.55, -4.6, 0.3)), (11.9, (0.6, -4.45, 0.75)))
        return x, y, z
    if t < 20.35:
        x, y, z = m_at(t)
        a = math.radians(m_heading(t))
        lift = max(0.0, math.cos(math.radians(78)) - math.cos(math.radians(m_arms(t)[0][0]))) if t < 19 else 0
        spot = (x + 0.78 * math.sin(a), y - 0.78 * math.cos(a), z + 0.8 + 0.7 * lift)
        k = go(t, TAKE - 0.1, TAKE + 0.15) if t < 9 else 1 - go(t, 20.05, 20.35)
        return tuple(p + (q - p) * k for p, q in zip(CHERRY, spot))
    return CHERRY


rides = lambda t: (0, 0, 0)          # noqa: E731
ch = F.node(at=cherry_at, rot=lambda t: (0, 0, 0) if t < BOOM or t > 11.9 else (0, 260 * (cherry_at(t)[0] - 1.25), 0), size=1.0)
ch.ball((0, 0, 0), 0.34, "#d3202f", shiny=True)
ch.tube([(0, 0, 0.28), (0.05, 0, 0.55), (0.2, 0, 0.8)], 0.03, "#5b8f3a", 0.025)
ch.ball((0.3, 0, 0.74), (0.17, 0.07, 0.05), "#69b36f", rot=(0, 25, 0), fine=3)

# ------------------------------------------------------------------ the friends in the cake
for k, (kind, x, y, s, turn_) in enumerate((("raccoon", -0.86, -0.1, 0.8, -14), ("cat", 0.86, -0.1, 0.8, 14), ("gull", 0.0, 0.45, 0.86, 0))):
    begin = BOOM + 0.05 + 0.07 * k

    def rise(t, begin=begin, k=k):
        return pop(t, begin, 0.4) * (1 - go(t, DUCK - 0.1, DUCK + 0.3))

    def where(t, x=x, y=y, rise=rise, k=k):
        r = rise(t)
        dance = 0.16 * abs(math.sin(math.tau * (t * 1.0 + k / 3))) if t > BOOM + 0.6 else 0
        return (CAKE[0] + x * (0.35 + 0.65 * min(1, r)), CAKE[1] + y, 0.95 + (2.62 + (0.45 if k == 2 else 0)) * r + dance * min(1, r))
    Animal(F, kind, at=where, heading=turn_, size=s, seed=k + 1, mouth=lambda t: 0.9 if t < 12.6 or int(t * 4) % 3 else 0.4, look=lambda t: (0, -0.6), belly=0.86,
           arms=lambda t, k=k: ((150 + wave(t, 0.5, 18, k / 3), 24), (150 - wave(t, 0.5, 18, k / 3), 24)) if k < 2 else ((0, 105 + 28 * math.sin(math.tau * t * 2)),) * 2,
           head=lambda t, k=k: (0, wave(t, 1.0, 9, k / 3), 0), show=lambda t, begin=begin: begin < t < DUCK + 0.3)
# confetti
import random  # noqa: E402

r = random.Random(12)
for i in range(70):
    a, v, up = r.uniform(0, math.tau), r.uniform(0.6, 3.2), r.uniform(5.0, 10.5)
    c, s0, spin = r.choice(("#e8654f", "#f4b942", "#69b36f", "#7f8fd8", "#ffffff", "#f59ab5")), r.uniform(0.07, 0.13), r.uniform(-400, 400)

    def fly(t, a=a, v=v, up=up):
        u = max(0.0, t - BOOM - 0.03)
        z = TOP - 0.3 + (up * u - 4.2 * u * u if u < up / 8.4 else up * up / 16.8 - 1.55 * (u - up / 8.4))
        return CAKE[0] + v * math.cos(a) * min(u, 2.4), CAKE[1] - 0.4 + v * math.sin(a) * min(u, 2.4) * 0.8, max(0.04, z)
    q = F.node(at=fly, rot=lambda t, spin=spin, fly=fly: (spin * t % 360, spin * 0.7 * t % 360, 0) if fly(t)[2] > 0.05 else (0, 0, spin), size=lambda t: 1 - go(t, 17.4 + (spin % 7) / 7, 18.6 + (spin % 7) / 7) if False else 1 - go(t, 18.0, 19.0),
               show=lambda t: BOOM + 0.03 < t < 19.0)
    q.box((0, 0, 0), (s0 * 1.5, s0 * 1.5, 0.05), c, 0.02)
puff(F, (CAKE[0], CAKE[1] - 1.2, TOP), BOOM, "#ffffff", 1.6)

if __name__ == "__main__":
    F.main()
