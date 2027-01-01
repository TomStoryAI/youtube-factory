"""Checks of the acting of scene 01 without rendering (a few seconds):
blender -b --factory-startup --python-exit-code 1 -P test_drawn.py
"""
import collections
import os
import pathlib
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np

import inkdraw
import poses as ps
import studio
from parts import RATE

sd = studio.load_scene(next((pathlib.Path(__file__).resolve().parents[2] / "episodes").glob("001*")) / "scenes/01-schlafzimmer/scene.py")

LOG = []


def spot(P, xy):
    v = P.T @ (xy[0], xy[1], 1.0)
    return np.array([v[0] * P.s + P.at[0], v[1] * P.s + P.at[1]])


def note(name, where):
    old = getattr(ps, name)

    def f(P, M, *a, **k):
        for key, xy in where(*a, **k):
            LOG[-1][key] = spot(P, xy)
        return old(P, M, *a, **k)
    setattr(ps, name, f)


note("arm", lambda s, e, w, *a, **k: [("hand " + (k.get("name") or ("L" if s is ps.L else "R")), w)])
note("head", lambda rot=0, shift=(0, 0), *a, **k: [("head", (ps.NECK[0] + shift[0], ps.NECK[1] + shift[1]))])
note("back_head", lambda rot=0, shift=(0, 0), *a, **k: [("back of head", (ps.NECK[0] + shift[0], ps.NECK[1] + shift[1]))])
note("foot", lambda shape, shift=(0, 0), rot=0: [("foot L" if shape is ps.FOOT_L else "foot R", np.mean(shape, 0) + np.array(shift))])
inkdraw.Page._mesh = lambda *a, **k: None               # nothing is painted, only the places are written down
inkdraw.Page.fill = lambda *a, **k: None
ps._snow_arm = lambda *a: ([], [], [])
inkdraw.Page.stroke = lambda *a, **k: None

M = collections.defaultdict(lambda: None)
RUN = {}
for part, p in sd.PARTS.items():
    LOG = []
    for n in range(p.pictures):
        LOG.append({})
        p.draw(n / RATE, M)
    RUN[part] = LOG
LOG = [{}]                              # what the tests below draw belongs to no part


FACES = sd.WAY.facing(0.0, None)


class Motion(unittest.TestCase):
    LIMIT = {"head": 42, "back of head": 42, "hand L": 95, "hand R": 95, "foot L": 70, "foot R": 70}         # per picture, 24 a second

    def test_nothing_jumps(self):
        bad = []
        for part, log in RUN.items():
            for n in range(1, len(log)):
                for k, limit in self.LIMIT.items():
                    if k in log[n] and k in log[n - 1]:
                        d = float(np.linalg.norm(log[n][k] - log[n - 1][k]))
                        hop = part == "aufbruch" and sd.HOP[0] <= n / RATE - sd.BEGIN <= sd.HOP[1] + .1          # a real little drop
                        if d > limit * (1.3 if hop else 1):
                            bad.append(f"{part} {n / RATE:.2f} s: {k} moves {d:.0f} px")
        self.assertFalse(bad, "\n" + "\n".join(bad))

    def test_parts_in_bed_join_without_a_jump(self):
        for a, b in (("schlaf", "aufwachen"), ("aufwachen", "nase"), ("nase", "frage"), ("frage", "idee"), ("idee", "aufbruch")):
            for k in ("head", "hand L", "hand R") if a != "schlaf" else ("head",):
                d = float(np.linalg.norm(RUN[a][-1][k] - RUN[b][0][k]))
                self.assertLess(d, 24, f"{k} from {a} to {b}")

    def test_standing_foot_does_not_slide(self):
        for q in range(1, sd.WAY.steps - 2):
            t0 = round((sd.BEGIN + sd.GO + (q + .10) * sd.WAY.time) * RATE) + 1
            if t0 + 6 >= len(RUN["aufbruch"]):          # the picture cuts to the stairs before he is there
                break
            foot = "foot R" if q % 2 else "foot L"
            here = [RUN["aufbruch"][n][foot] for n in (t0, t0 + 6)]
            turns = abs(np.diff([np.interp((q + x) * 20, np.arange(len(FACES)), FACES) for x in (0, .8)])[0])          # while he turns, his foot turns on the spot
            self.assertLess(float(np.linalg.norm(here[1] - here[0])), 7 + 60 * turns, f"step {q}: {foot} slides")
        self.assertGreater(q, 3, "too few steps to tell")

    def test_feet_stay_under_the_body(self):
        old = ps.foot
        bad = []

        def f(P, M, shape, shift=(0, 0), rot=0.0):
            x = np.mean(shape, 0)[0] + shift[0] - 378                 # from his middle; seen from behind the left foot is on the right
            if abs(x) > 232 or shift[1] > 64:
                bad.append((round(now[0], 2), "L" if shape is ps.FOOT_L else "R", [round(v) for v in shift]))
        ps.foot = f
        now = [0]
        try:
            LOG.append({})
            for n in range(round(sd.OFF_LEN * RATE)):
                now[0] = n / RATE
                sd.off(now[0], M)
        finally:
            ps.foot = old
        self.assertFalse(bad)

    def test_pupils_stay_inside_the_eyes(self):
        seen = []
        old, ps.ellipse = ps.ellipse, lambda *a, **k: (seen.append(a), old(*a, **k))[1]
        try:
            for gaze in ((0, 13), (12, 10), (-14, 14), (9, -20), (30, 30)):
                for wide in (.8, 1.0, 1.2):
                    seen.clear()
                    ps.face(inkdraw.Page("t", 1), M, gaze=gaze, wide=wide)
                    whites, pupils = [e for e in seen if len(e) == 5 and 18 < e[2] < 45 and e[4] == -.04][1::2], [e for e in seen if len(e) == 5 and e[4] == -.06]
                    self.assertEqual((len(whites), len(pupils)), (2, 2))
                    for (cx, cy, rx, ry, _), (x, y, a, b, _) in zip(whites, pupils):
                        self.assertLess(abs(x - cx) + a, rx + 2.5, (gaze, wide))
                        self.assertLess(abs(y - cy) + b, ry + 2.5, (gaze, wide))
        finally:
            ps.ellipse = old

    def test_he_never_covers_the_carrot_in_bed(self):
        for part in ("aufwachen", "nase", "frage", "idee"):
            for n, q in enumerate(RUN[part]):
                for k in ("hand L", "hand R"):
                    if k in q:
                        x, y = q[k]
                        self.assertFalse(515 < x < 625 and 630 < y < 730, f"{part} {n / RATE:.2f} s: {k} on the carrot")


unittest.main(argv=["test_drawn"], verbosity=2)
