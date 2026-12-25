"""001: a raccoon comes through the cat flap, eats the whole pie and does not fit through the flap any more.
The cat helps from behind, puts out the next pie and goes back to "sleep"."""
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from clay import *  # noqa: E402,F403

LENGTH = 24.0
DOOR = 1.45                                            # x of the door
FLAP_Y, FLAP_Z = -0.32, 0.98
STOOL = (-1.45, -1.3)
TOP = 1.75
BED = (-1.15, -5.3)
BITES = (5.9, 6.7, 7.5, 8.3)
CLANG, STUCK, KICK = 9.45, 13.7, 18.45


def camera(t):
    near = go(t, 5.2, 6.2) - go(t, 9.0, 9.8)           # closer while eating
    rear = go(t, 14.2, 15.6) - go(t, 18.6, 19.6)       # and at the stuck end
    x = -0.35 * near + 0.45 * rear
    return (x, -13.2 + 2.1 * near + 1.9 * rear, 5.6 - 0.7 * near - 0.8 * rear, x, -1.4, 1.75 + 0.05 * near - 0.2 * rear)


F = Clay(LENGTH, camera)
room = F.node()
room.box((0, 0.6, 5), (16, 1, 14), "#f2c879", 0.05)          # wall
room.box((0, -5, -0.5), (16, 14, 1), "#5f9ea0", 0.05)          # floor
for k in range(5):
    for j in range(4):
        if (k + j) % 2:
            room.box((-3.6 + 1.8 * k, -1.0 - 1.8 * j, 0.0), (1.74, 1.74, 0.03), "#6fb0b0", 0.01)
room.box((0, 0.05, 0.16), (16, 0.16, 0.34), "#fff4de", 0.06)
door = F.node(at=(DOOR, -0.05, 0), size=(2.35, 1.6, 2.35))
door.prop("door", {"door_frame": "#fff1d6", "door_leaf": "#c4623f"})
hole = F.node(at=(DOOR, FLAP_Y, FLAP_Z))
hole.box((0, 0.1, 0), (1.42, 0.14, 1.56), "#2d2a3a", 0.1)
for a, b in (((-0.76, 0, 0), (0.16, 0.2, 1.8)), ((0.76, 0, 0), (0.16, 0.2, 1.8)), ((0, 0, 0.84), (1.68, 0.2, 0.16)), ((0, 0, -0.84), (1.68, 0.2, 0.16))):
    hole.box(a, b, "#7fc4d8", 0.06)
# window with moon and a shelf
win = F.node(at=(-1.6, 0.05, 5.35))
win.box((0, 0, 0), (1.9, 0.12, 2.2), "#33426e", 0.05)
for a, b in (((-0.98, -0.05, 0), (0.17, 0.2, 2.45)), ((0.98, -0.05, 0), (0.17, 0.2, 2.45)), ((0, -0.05, 1.14), (2.1, 0.2, 0.17)), ((0, -0.05, -1.14), (2.4, 0.34, 0.17)), ((0, -0.05, 0), (0.1, 0.16, 2.2))):
    win.box(a, b, "#fff1d6", 0.06)
win.ball((0.45, -0.08, 0.5), (0.3, 0.08, 0.3), "#ffe9a3")
for x, z in ((-0.6, 0.7), (-0.4, -0.3), (0.6, -0.5), (-0.75, -0.75)):
    win.ball((x, -0.08, z), (0.05, 0.04, 0.05), "#ffe9a3", fine=2)
shelf = F.node(at=(1.5, -0.25, 6.25))
shelf.box((0, 0, 0), (2.4, 0.7, 0.16), "#a35a35", 0.06)
for x, c, h in ((-0.75, "#e8654f", 0.62), (0.05, "#69b36f", 0.8), (0.8, "#7f8fd8", 0.55)):
    shelf.lathe([(0, 0.08), (0.26, 0.08), (0.29, 0.16), (0.29, h), (0.22, h + 0.09), (0, h + 0.1)], c)
    shelf.ball((x, 0, 0), 0.001, c, fine=1)
for i, (o, node) in enumerate([p for p in F.parts if p[1] is shelf][1::2]):          # the three jars side by side
    o.location.x = (-0.75, 0.05, 0.8)[i]
# stool and cushion
st = F.node(at=(*STOOL, 0))
st.lathe([(0, TOP - 0.2), (0.68, TOP - 0.2), (0.76, TOP - 0.14), (0.76, TOP - 0.05), (0.7, TOP), (0, TOP)], "#d98b4b")
for a in (45, 135, 225, 315):
    c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
    st.tube([(0.42 * c, 0.42 * s, TOP - 0.2), (0.62 * c, 0.62 * s, 0.08)], 0.1, "#b56c34")
bed = F.node(at=(*BED, 0))
bed.ball((0, 0, 0.14), (1.25, 0.95, 0.2), "#7d6cc4")
bed.ball((0, 0, 0.26), (0.98, 0.7, 0.12), "#a596e0")


# ------------------------------------------------------------------ the raccoon
def r_at(t):
    if t < 1.9:
        return keys(t, (-0.8, (DOOR, 1.95, 0.55)), (-0.3, (DOOR, 0.7, 0.55)), (1.25, (DOOR, 0.7, 0.55)), (1.7, (DOOR, -0.75, 0.45)), (1.9, (DOOR, -1.15, 0.0)))
    if t < 10.0:
        x, y, z = keys(t, (1.9, (DOOR, -1.15, 0)), (3.2, (0.35, -1.7, 0)), (4.0, (0.35, -1.7, 0)), (4.6, (-0.35, -1.75, 0)), (5.0, (-0.35, -1.75, 0)), (5.5, (0.1, -2.2, 0)))
        return x, y, z + hop(t, CLANG + 0.2, 0.4, 0.7)
    if t < 13.3:
        return keys(t, (10.0, (0.1, -2.2, 0)), (10.6, (2.0, -2.9, 0)), (11.2, (0.3, -3.1, 0)), (11.8, (-2.5, -2.2, 0)), (12.3, (-2.3, -0.75, 0)), (12.9, (0.1, -0.95, 0)), (13.3, (DOOR, -1.5, 0)))
    x, y, z = keys(t, (13.3, (DOOR, -1.6, 0.35)), (STUCK, (DOOR, -0.95, 0.62)), (KICK, (DOOR, -0.95, 0.62)), (KICK + 0.12, (DOOR, 2.6, 0.62)))
    return x + (shiver(t, 0.05, 3) if STUCK < t < KICK else 0), y, z


def r_heading(t):
    if t < 13.3:
        return keys(t, (1.8, 0), (2.1, -75), (3.2, -75), (3.45, -20), (4.0, -20), (4.2, -80), (4.95, -80), (5.3, 0), (9.95, 0), (10.1, 70), (10.55, 70), (10.7, -80),
                    (11.7, -80), (11.85, -180), (12.2, -180), (12.4, -270), (12.95, -270), (13.2, -180))
    return -180


def r_belly(t):
    b = 1.0
    for k, s in enumerate(BITES):
        b += (0.17, 0.19, 0.21, 0.24)[k] * pop(t, s + 0.3, 0.4)
    return b


def chewing(t):
    for s in BITES:
        if s - 0.25 < t < s + 0.05:
            return 1.0
        if s + 0.05 <= t < s + 0.55:
            return 0.25 + 0.25 * math.sin(math.tau * t * 4)
    return 0.8 if CLANG + 0.1 < t < 13.2 else 0.35 if 8.9 < t < 9.3 else 0.0


HOLD = ((68, -14), (68, -14))


def r_arms(t):
    if t < 1.9:
        return ((150, 5), (150, 5))
    if t < 4.3:
        return ((60 + wave(t, 0.6, 12), 5), (60 - wave(t, 0.6, 12), 5))          # sneaking
    if t < 8.75:
        up = max(max(0, 1 - abs(t - s) / 0.28) for s in BITES)
        return ((68 + 32 * up, -14), (68 + 32 * up, -14))
    if t < CLANG + 0.15:
        return ((20, 30), (20, 30)) if t < 9.2 else ((60, 20), (60, 20))
    if t < 13.3:
        return ((165 + wave(t, 0.25, 15), 20), (165 - wave(t, 0.25, 15), 20))
    return ((170, 10), (170, 10))


# In the last second the raccoon is at the flap again: the film ends exactly where it begins.
again = lambda f: (lambda t: f(t - LENGTH) if t > LENGTH - 1.0 else f(t))          # noqa: E731
raccoon = Animal(
    F, "raccoon", tail=again(lambda t: -75 * (1 - go(t, 1.6, 1.95))), at=again(r_at), heading=again(r_heading), belly=again(r_belly), arms=again(r_arms), mouth=again(chewing), seed=1,
    pitch=again(lambda t: 82 * (1 - go(t, 1.6, 1.9)) if t < 5 else 82 * go(t, 13.25, 13.55)),
    head=again(lambda t: (-78 * (1 - go(t, 1.6, 1.9)), 0, wave(t, 0.7, 26) * (0.5 < t < 1.3)) if t < 5 else (-14 * (chewing(t) > 0.9), 0, 0)),
    walk=lambda t: 2.2 if 1.95 < t < 3.2 or 4.05 < t < 4.6 or 5.0 < t < 5.5 else 3.6 if 10.0 < t < 13.3 else 3.0 if STUCK + 0.2 < t < KICK else 0,
    look=again(lambda t: (0.9 * math.sin(math.tau * t / 0.7), 0) if t < 1.3 else (-0.5, -0.8) if 3.2 < t < 4.0 else (0, -0.8) if 5.3 < t < 8.8 else (-0.9, -0.6) if 9.4 < t < 10 else (0.7, 0.1)),
    lids=again(lambda t: 1.0 if any(s + 0.1 < t < s + 0.5 for s in BITES) else 0.0),
    brows=again(lambda t: -1 if 3.2 < t < 4.0 or CLANG < t < 13.3 else 0),
    squash=lambda t: times(squash(t, 1.9, 0.15), squash(t, CLANG + 0.6, 0.25), (1 + 0.04 * math.sin(math.tau * t * 3), 1, 1) if STUCK < t < KICK else 1),
    show=again(lambda t: -0.85 < t < KICK + 0.12))

flap = F.node(at=(DOOR, FLAP_Y - 0.09, FLAP_Z + 0.76),
              rot=again(lambda t: (keys(t, (-0.95, 0), (-0.65, -82), (1.7, -82), (1.95, 24), (2.2, -14), (2.45, 6), (2.7, 0)) if t < 5 else
                             keys(t, (13.45, 0), (13.7, 70), (KICK, 66), (KICK + 0.12, 80), (KICK + 0.5, -45), (KICK + 0.9, 28), (KICK + 1.3, -14), (KICK + 1.7, 5), (KICK + 2.0, 0)), 0, 0)),
              show=lambda t: not STUCK - 0.25 < t < KICK + 0.12)
flap.box((0, 0, -0.76), (1.32, 0.07, 1.46), "#bfe6ee", 0.03)
flap.ball((0, -0.05, -1.05), (0.13, 0.03, 0.11), "#5fa9bf")
for x, z in ((-0.17, -0.88), (0, -0.82), (0.17, -0.88)):
    flap.ball((x, -0.05, z), (0.06, 0.03, 0.07), "#5fa9bf", fine=3)


# ------------------------------------------------------------------ the pie: filled part and dish
def pie_place(t):
    if t < 4.75:
        return (*STOOL, TOP)
    if t < 8.9:
        x, y, _ = r_at(t)
        lift = max(max(0, 1 - abs(t - s) / 0.28) for s in BITES)
        a = math.radians(r_heading(t))
        out = 0.98 - 0.12 * lift
        spot = (x + out * math.sin(a), y - out * math.cos(a), 0.98 + 0.42 * lift)
        k = go(t, 4.75, 4.95)
        return tuple(p + (q - p) * k for p, q in zip((*STOOL, TOP), spot))
    if t < 20:
        return keys(t, (8.9, (0.1, -3.18, 0.98)), (CLANG, (1.15, -3.5, 0.06)), (30, (1.15, -3.5, 0.06)))
    return new_pie(t)


def new_pie(t):
    if t < 21.35:
        x, y, z = c_at(t)
        return (x + 0.75 * math.sin(math.radians(c_heading(t))), y - 0.75 * math.cos(math.radians(c_heading(t))), 1.25)
    return keys(t, (21.35, (STOOL[0] - 0.95, STOOL[1], 1.4)), (21.65, (*STOOL, TOP)))


rest = lambda t: 1.0 if t > 19.6 else (1.0, 0.8, 0.58, 0.34, 0.001)[sum(t > s for s in BITES)]          # noqa: E731
pie = F.node(at=pie_place, rot=lambda t: (0, 0, 0) if t < 8.9 or t > 19 else (0, 0, 360 * go(t, 8.9, CLANG)) if t < CLANG else (4 * wave(t, 0.22, 1) * max(0, 1 - (t - CLANG) / 0.8), 0, 0),
             size=2.0, show=lambda t: not 10.9 < t < 20.2)
pie.node().prop("pie_dish")
food = pie.node(at=(0, 0, 0.12), size=lambda t: rest(t), show=lambda t: rest(t) > 0.01).node(at=(0, 0, -0.12))
food.prop("pie_f"), food.prop("pie_l"), food.prop("pie_c")
for k, s in enumerate(BITES):
    crumbs(F, (0.1, -3.0, 1.5), s + 0.02, ("#e2a052", "#f2c06c", "#b8202f"), n=10, seed=k)
crumbs(F, (1.15, -3.5, 0.1), CLANG, ("#e2a052", "#f2c06c"), n=8, seed=9)


# ------------------------------------------------------------------ the cat
def c_at(t):
    if t < 14.5:
        x, y, z = keys(t, (CLANG + 0.5, (*BED, 0.2)), (10.35, (*BED, 0.2)), (10.9, (1.2, -3.5, 0)), (11.5, (0.2, -3.6, 0)), (12.1, (-2.3, -2.6, 0)), (12.7, (-1.9, -0.9, 0)), (13.3, (-0.2, -1.2, 0)), (13.9, (-0.05, -2.2, 0)))
        return x, y, z + hop(t, CLANG + 0.15, 0.35, 0.35)
    if t < 19.0:
        x, y, z = keys(t, (16.9, (-0.05, -2.2, 0)), (17.5, (DOOR - 0.1, -4.6, 0)), (18.0, (DOOR - 0.1, -4.8, 0)), (KICK, (DOOR, -2.15, 0)))
        return x, y, z
    return keys(t, (19.1, (DOOR, -2.15, 0)), (20.1, (-4.2, -2.0, 0)), (20.35, (-4.2, -1.7, 0)), (21.1, (-2.5, -1.5, 0)), (21.7, (-2.5, -1.5, 0)), (22.6, (*BED, 0.2)))


def c_heading(t):
    return keys(t, (CLANG + 0.4, 0), (10.3, 60), (10.8, 60), (11.0, -80), (11.9, -80), (12.1, -180), (12.5, -180), (12.7, -270), (13.8, -250), (14.0, -240), (15.0, -240), (15.2, -360),
                (16.0, -360), (16.2, -240), (16.8, -240), (17.0, -320), (17.45, -320), (17.7, -180), (19.0, -180), (19.2, -90), (20.1, -90), (20.3, 85), (21.75, 85), (21.95, 20), (22.6, 0))


asleep = lambda t: 1.0 if t < CLANG + 0.05 or t > 22.9 else 0.0          # noqa: E731
cat = Animal(
    F, "cat", at=c_at, heading=c_heading, seed=4,
    walk=lambda t: 3.6 if 10.35 < t < 13.9 or 18.0 < t < KICK else 2.4 if 16.95 < t < 17.5 or 19.1 < t < 20.1 or 20.35 < t < 21.1 or 21.8 < t < 22.6 else 0,
    lids=lambda t: 0.45 if 15.1 < t < 16.1 else asleep(t),
    look=lambda t: (0, 0) if 15.1 < t < 16.1 else (0.6, 0.3) if t < 14 else (0, 0),
    head=lambda t: (10 + 3 * math.sin(math.tau * t / 2.4), 7, 0) if asleep(t) else (0, 9 if 15.2 < t < 16 else 0, 0),
    brows=lambda t: 1 if CLANG + 0.2 < t < 14.2 or 17.6 < t < 18.8 else 0,
    mouth=lambda t: 0.9 if CLANG + 0.1 < t < 10.2 else 0.5 if 18.1 < t < 18.8 else 0,
    arms=lambda t: ((40, 5), (40, 5)) if asleep(t) else ((150 + wave(t, 0.25, 12), 5), (150 - wave(t, 0.25, 12), 5)) if 10.35 < t < 13.3 else ((85, -5), (85, -5)) if 18.0 < t < 18.9 or 20.3 < t < 21.6
    else ((90 + 25 * math.sin(math.tau * t * 2), 0), (0, 8)) if 16.3 < t < 16.85 else ((35, -30), (35, -30)) if 14.6 < t < 16.2 else ((0, 8), (0, 8)),
    squash=lambda t: times(squash(t, CLANG + 0.5, 0.2), squash(t, KICK, 0.2), (1, 1, 1 + 0.03 * math.sin(math.tau * t / 2.4)) if asleep(t) else 1, squash(t, 22.6, 0.18)))

snore = cat.head.node(at=(0.12, -0.78, -0.12), size=lambda t: max(0.02, 0.62 + 0.38 * math.sin(math.tau * t / 2.4)) * (1 if t < 12 else go(t, 22.9, 23.4)), show=lambda t: asleep(t) > 0.5)
snore.ball((0.16, -0.14, 0.08), 0.22, "#bfe6f5", shiny=True)
puff(F, (DOOR, -1.7, 1.2), KICK, size=1.3)
for k, (dx, dz) in enumerate(((-0.95, 0.5), (0.95, 0.6), (-1.0, -0.3), (1.0, -0.2))):          # strain marks around the stuck end
    m = F.node(at=(DOOR + dx, -0.6, FLAP_Z + dz), size=lambda t, k=k: max(0.05, 0.6 + 0.4 * math.sin(math.tau * (t * 2 + k / 4))), show=lambda t: STUCK + 0.1 < t < KICK)
    m.tube([(0, 0, 0), (0.22 * (1 if dx > 0 else -1), 0, 0.5 * dz)], 0.05, "#e8654f")

if __name__ == "__main__":
    F.main()
