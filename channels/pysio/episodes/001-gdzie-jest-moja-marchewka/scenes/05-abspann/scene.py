"""Scene 05, the end (script beat 12): out through the bedroom window; behind the glass he cheers with his carrot, then the whole tree.

Uses the drawing of scene 00 and runs its camera backwards.
"""
# title: ../00-weihnachtsbaum/title comes back for the last 2.6 s
# needs: ../00-weihnachtsbaum/scene.py ../../../../tools/blender/poses.py ../../../../tools/blender/acting.py
import importlib.util
import math
import pathlib

import drawn_pysio as dp
import poses as ps
import speech
from inkdraw import Page, patch
from moves import mouth_at, shut
from parts import Part
from timing import ease, mix, tr

spec = importlib.util.spec_from_file_location("scene_tree_again", pathlib.Path(__file__).resolve().parents[1] / "00-weihnachtsbaum/scene.py")
tree = importlib.util.module_from_spec(spec)
spec.loader.exec_module(tree)

HOLD, BACK, REST = .4, 16.2, 2.9            # we go back all the time while he cheers and calls to us; then the whole tree, and the title comes back
LENGTH = HOLD + BACK + REST
there = tree.view
tree.view = lambda t: there(mix(tree.LENGTH, tree.HOLD, min(1.0, max(0.0, (t - HOLD) / BACK))))

GAP = {}


def warm_room(P, M):
    """Behind the glass there is only warm light now; leaves room for him between the lamp light and the glass."""
    GAP["z"] = P.z + .01
    P.z += 1.60
    patch(P, 0, 0, tree.R_GLASS - 3, tree.R_GLASS - 3, M["warm"])


tree.sleeper_behind_glass = warm_room


def mats(M):
    M = tree.mats(M)
    M["warm"] = tree.d.blob("warm", "#FFE4A6", .15, .02)
    return M


# all of him fits into the lower right pane: otherwise the bar cuts a mitten off on every bounce
UP_L, UP_R = (108, 560, 80, 418, -.16, -.99), (646, 554, 674, 412, .14, -.99)
LOW_L, LOW_R = (106, 618, 84, 510, -.22, -.98), (650, 610, 670, 502, .18, -.98)


def cheer(t, M):
    """He bounces with both arms up, claps his mittens, waves to us: nose on, happy."""
    P = Page("cheer", 1, seed=81)
    P.z = GAP["z"]
    beat = t * 2.1
    up = abs(math.sin(math.pi * beat))
    land = max(0.0, 1 - 6 * min(beat % 1, 1 - beat % 1))
    side = math.sin(math.pi * beat * .5)
    arms = .5 + .5 * math.sin(math.pi * beat)
    l, r = mix(LOW_L, UP_L, arms), mix(LOW_R, UP_R, arms)
    eyes = "happy" if (t % 3.2) > 1.7 else "shut" if shut(t % 3.2, (.8,), .13) else "open"
    s = .36
    with P.move((0, 0), tree.WIN, scale=tree.NEAR):
        with P.move((378, 660), (152 + 4 * side, 226 - 16 * up + 5 * land), .04 * side, (s * (1 + .05 * land), s * (1 - .07 * land))):
            for a, sh, th in ((l, ps.L, -1), (r, ps.R, 1)):
                ps.arm(P, M, sh, a[:2], a[2:4], a[4:], th, .94, "open")
            ps.chest(P, M)
            ps.buttons(P, M, (0,))
            ps.head(P, M, .07 * math.sin(math.pi * beat * .5 - .5), (0, -6 * up), eyes=eyes, gaze=(0, -1), brows="up", mouth=mouth_at(t, TALK, "laugh"), nose=.05 * math.sin(math.pi * beat))
            dp.scarf(P, M, .10 * math.sin(math.pi * beat - .6))
            if "z" in GAP and P.z > GAP["z"] + 1.58:
                raise ValueError("he sticks out through the glass")


TALK = speech.line(__file__, "12-1", .50, "hinaus")
TALK += speech.line(__file__, "12-2", 3.70, "hinaus")
speech.narrator("12-3", "hinaus", 6.4)


def draw(t, M):
    tree.draw(t, M)
    cheer(t, M)


PARTS = {"hinaus": Part(LENGTH, draw, still=tree.still)}
