"""Checks the acting of any scene without rendering (some seconds):
blender -b --factory-startup --python-exit-code 1 -P test_moves.py -- SCENE.py [joins=a>b,b>c]
Nothing jumps from one picture to the next (seen from the camera's room point of view), parts join, feet stay at the body, no mitten
turns over, he does not turn round in one picture, and no drawing with many strokes runs into the one that lies on top of it.
"""
import collections
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np

import acting as ac
import inkdraw
import poses as ps
import studio
from parts import RATE

a = sys.argv[sys.argv.index("--") + 1:]
scene = studio.load_scene(a[0])
LOG = []


def spot(P, xy):
    v = P.T @ (xy[0], xy[1], 1.0)
    return np.array([v[0] * P.s + P.at[0], v[1] * P.s + P.at[1]])


def note(name, where):
    old = getattr(ps, name)

    def f(P, M, *a, **k):
        if P.name in ("bubble",):               # the small Pysio in his thoughts does not count
            return old(P, M, *a, **k)
        for key, xy in where(*a, **k):
            LOG[-1][key] = spot(P, xy)
        LOG[-1]["size"] = float(np.linalg.norm(P.T[:2, 1]))
        return old(P, M, *a, **k)
    setattr(ps, name, f)


note("arm", lambda s, e, w, *a, **k: [("hand " + (k.get("name") or ("L" if s is ps.L else "R")), w)])
plain_arm, plain_mitten, plain_head, plain_turned = ps.arm, ps.mitten, ps.head, ac.turned
WHO = [None]


def arm(P, M, s, e, w, *a, **k):
    WHO[0] = None if P.name == "bubble" else k.get("name") or ("L" if s is ps.L else "R")
    if WHO[0]:
        x, y = np.subtract(e, s), np.subtract(w, e)
        LOG[-1]["elbow " + WHO[0]] = np.arctan2(x[0] * y[1] - x[1] * y[0], x @ y)
    return plain_arm(P, M, s, e, w, *a, **k)


def mitten(P, M, w, point, size=1.0, roll=1.0, front=True, side="L", parts="all", grip=0.0, tuck=0.0):
    if WHO[0] and P.name != "bubble":
        v = P.T[:2, :2] @ np.asarray(point, float)
        LOG[-1]["hand turn " + WHO[0]] = np.arctan2(v[1], v[0])
    if WHO[0] and P.name != "bubble" and tuck < .5 and ps.THUMB:          # a thumb that is tucked away cannot be seen turning
        t = max(-1, min(1, roll)) * (1 if side == "L" else -1)
        LOG[-1]["thumb " + WHO[0]] = np.arctan2(t, (1 - t * t) ** .5 * (1 if front else -1))


def turned(M, body, phi, *a, **k):
    LOG[-1]["turn"] = phi
    return plain_turned(M, body, phi, *a, **k)


ps.arm, ps.mitten, ac.turned = arm, mitten, turned
PAGES = []


class Page(inkdraw.Page):
    def __init__(self, *a, **k):
        super().__init__(*a, **k)
        PAGES.append(self)


ac.Page = Page
note("head", lambda rot=0, shift=(0, 0), *a, **k: [("head", (ps.NECK[0] + shift[0], ps.NECK[1] + shift[1]))])
note("back_head", lambda rot=0, shift=(0, 0), *a, **k: [("back of head", (ps.NECK[0] + shift[0], ps.NECK[1] + shift[1]))])
note("foot", lambda shape, shift=(0, 0), rot=0: [("foot L" if shape is ps.FOOT_L else "foot R", np.mean(shape, 0) + np.array(shift))])
note("lower", lambda *a, **k: [("belly", (378, 850))])


def higher(P, *a, **k):
    P.z += P.step


inkdraw.Page._mesh = inkdraw.Page.fill = inkdraw.Page.stroke = higher
ps._snow_arm = lambda *a: ([], [], [])          # shape and shadow of the arm take long and are not needed here
M = collections.defaultdict(lambda: None)
LIMIT = {"head": 70, "back of head": 70, "hand L": 155, "hand R": 155, "foot L": 112, "foot R": 112, "belly": 60}          # units of his drawing per picture, at 24 pictures per second
SLOWER = 24 / RATE
LIMIT = {k: v * SLOWER for k, v in LIMIT.items()}
FINE = [{"shadow", "engineshadow"}, {"shine", "stars"}, {"flakes", "drop"}]          # may lie in each other
MIXED = {}
bad, RUN = [], {}
for name, p in scene.PARTS.items():
    LOG = []
    for n in range(p.pictures):
        LOG.append({})
        PAGES.clear()
        p.draw(n / RATE, M)
        for i, x in enumerate(PAGES):
            for y in PAGES[i + 1:]:
                lo, hi = sorted((x, y), key=lambda q: q.first)
                if lo.first < hi.first < lo.z and {lo.name, hi.name} not in FINE:
                    MIXED.setdefault((lo.name, hi.name), f"{name} {n / RATE:.2f} s: the drawing '{lo.name}' reaches up into '{hi.name}' ({lo.z:.3f} > {hi.first:.3f}); give it a smaller P.step or more distance")
    RUN[name] = LOG
    for n, q in enumerate(LOG):
        if "belly" not in q:
            continue
        for k in ("foot L", "foot R"):
            if k in q:
                dx, dy = (q[k] - q["belly"]) / q["size"]
                if abs(dx) > 265 or dy > 190:
                    bad.append(f"{name} {n / RATE:.2f} s: {k} is off his body ({dx:.0f}, {dy:.0f})")
        if n:
            for k, limit in LIMIT.items():
                if k in q and k in LOG[n - 1]:
                    d = float(np.linalg.norm(q[k] - LOG[n - 1][k])) / q["size"]
                    if d > limit:
                        bad.append(f"{name} {n / RATE:.2f} s: {k} moves {d:.0f}")
        if n:
            old = LOG[n - 1]
            for k in ("thumb L", "thumb R", "turn"):
                if k in q and k in old:
                    d = abs((q[k] - old[k] + np.pi) % (2 * np.pi) - np.pi)
                    if d > (.62 if k == "turn" else 1.45) * SLOWER:
                        bad.append(f"{name} {n / RATE:.2f} s: {k} jumps by {np.degrees(d):.0f} degrees")
# A twist: within a fifth of a second the thumb goes round the hand, or the elbow folds through to the other side. Each picture alone looks fine.
SHORT = round(RATE / 5)
TWIST = {"thumb": 85, "elbow": 150, "hand turn": 125}          # hand turn: the direction of the fingers
for name, log in RUN.items():
    for kind, limit in TWIST.items():
        for side in "LR":
            k, last = f"{kind} {side}", -99
            if (name, k) in getattr(scene, "QUICK", ()):
                continue
            for n in range(SHORT, len(log)):
                p, q = log[n - SHORT], log[n]
                if k not in p or k not in q or abs(q.get("turn", 0) - p.get("turn", 0)) > .25:          # while he turns round we see his hands from another side
                    continue
                d = float(np.degrees(abs((q[k] - p[k] + np.pi) % (2 * np.pi) - np.pi)))
                if d > limit:
                    if n - last > SHORT:
                        bad.append(f"{name} {(n - SHORT) / RATE:.2f} s: {k} twists by {d:.0f} degrees in {SHORT / RATE:.1f} s")
                    last = n
bad += MIXED.values()
names = list(scene.PARTS)
for x, y in zip(names, names[1:]):
    p, q = RUN[x][-1], RUN[y][0]
    a, b = (scene.PARTS[n].view and scene.PARTS[n].view(t).split("/")[0] for n, t in ((x, (scene.PARTS[x].pictures - 1) / RATE), (y, 0)))
    if a != b:                              # another room: a cut
        continue
    for k in LIMIT:
        if k in p and k in q:
            d = float(np.linalg.norm(p[k] - q[k])) / q["size"]
            if d > LIMIT[k]:
                bad.append(f"from {x} to {y}: {k} jumps {d:.0f}")
print(f"{sum(len(v) for v in RUN.values())} pictures, {sum(p.seconds for p in scene.PARTS.values()):.1f} s: " + (f"{len(bad)} FAULTS" if bad else "OK"))
print("\n".join(bad[:60]))
sys.exit(bool(bad))
