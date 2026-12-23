"""Checks of the acting maths, run inside Blender (about 10 s):
blender -b --factory-startup --python-exit-code 1 -P test_scene.py
"""
import math
import os
import pathlib
import re
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector

import pysio_rig as pr
import scene_bedroom as sc
import set_bedroom as sb

N = round(sc.LENGTH * sc.FPS)
P = [sc.pose(f / sc.FPS) for f in range(N)]
SEG = [pr.Rig.frames(p) for p in P]


class Motion(unittest.TestCase):
    def assert_steps(self, pts, limit, what):
        for f in range(1, N):
            d = (pts[f] - pts[f - 1]).length
            hop = sc.HOP[0] <= f / sc.FPS <= sc.HOP[1] + .2      # a real drop from the bed reaches 4 m/s
            self.assertLess(d, max(limit, .165 if hop else 0), f"{what} jumps {d:.3f} m at {f / sc.FPS:.2f} s")

    def test_head_and_body_never_jump(self):
        self.assert_steps([s[2] @ pr.HEAD_C for s in SEG], .13, "head")
        self.assert_steps([s[0] @ pr.LOW_C for s in SEG], .13, "body")

    def test_hands_and_feet_never_jump(self):
        for i, n in enumerate(("right", "left")):
            self.assert_steps([p["hands"][i] for p in P], .19, n + " hand")
            self.assert_steps([p["feet"][i] for p in P], .19, n + " foot")

    def test_arms_keep_a_believable_length(self):
        for f, (p, s) in enumerate(zip(P, SEG)):
            for i, sg in enumerate((-1, 1)):
                d = (p["hands"][i] - s[1] @ Vector((pr.SHOULDER.x * sg, pr.SHOULDER.y, pr.SHOULDER.z))).length
                self.assertTrue(.12 < d < .80, f"arm {i} is {d:.2f} m long at {f / sc.FPS:.2f} s")

    def test_standing_foot_does_not_slide(self):
        q = 0.0
        while q < sc.Q_WAVE + 9:
            k = round(q)
            a, b = sc.foot(k - .4, k % 2)[0], sc.foot(k + .4, k % 2)[0]
            self.assertLess((a - b).length, 1e-4, f"step {k} slides")
            q += 1

    def test_every_stair_step_lands_on_its_tread(self):
        for k in range(sc.N_FLOOR, sc.N_FLOOR + 11):
            p = sc.at(k) - sb.SHAFT
            phi = math.atan2(p.y, p.x)
            i = k - sc.N_FLOOR
            want = sb.FIRST - (i + .5) * sb.STEP_A
            self.assertLess(abs((phi - want + math.pi) % (2 * math.pi) - math.pi), .02)
            self.assertAlmostEqual(sc.tread(k), sb.stair_floor(want))

    def test_he_gets_up_and_climbs(self):
        lying, standing = (SEG[0][0].to_quaternion() @ Vector((0, 0, 1))).z, (SEG[round(12.8 * 24)][0].to_quaternion() @ Vector((0, 0, 1))).z
        self.assertLess(lying, .4)
        self.assertGreater(standing, .99)
        self.assertGreater(P[-1]["pos"].z, 1.8)
        zs = [p["pos"].z for p in P[round(25.5 * 24):]]
        self.assertGreater(min(b - a for a, b in zip(zs, zs[1:])), -.02)

    def test_blanket_only_moves_with_body_or_hands(self):
        a, b = [sc.blanket_point(t, .02, .1) for t in (5.4, 8.2)]
        self.assertLess((a - b).length, .01)

    def test_never_touches_the_bed_post_on_the_way(self):
        post = sb.BED @ Vector((sb.BED_L / 2 + .06, -(sb.BED_W / 2 + .05), 0))
        for f in range(round(sc.T_WALK * 24), N):
            self.assertGreater((P[f]["pos"].to_2d() - post.to_2d()).length, .44, f"{f / 24:.2f} s")


class Assets(unittest.TestCase):
    def test_everything_is_made_in_blender(self):
        here = os.path.dirname(os.path.abspath(__file__))
        for n in ("paintkit.py", "set_bedroom.py", "pysio_rig.py", "scene_bedroom.py", "render_frames.py"):
            src = pathlib.Path(here, n).read_text(encoding="utf8")
            self.assertIsNone(re.search(r"images\.load|open\(|\.(png|jpe?g|webp)[\"']\s*\)\s*$|https?://", src.replace('f_{f:04d}.png"', "")), n)


r = unittest.main(argv=["x"], exit=False, verbosity=1).result
sys.exit(0 if r.wasSuccessful() else 1)
