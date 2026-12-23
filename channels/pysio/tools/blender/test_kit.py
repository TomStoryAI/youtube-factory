"""Checks of the scene kit that need no Blender:   ../../.cache/venv/Scripts/python.exe test_kit.py"""
import math
import pathlib
import subprocess
import tempfile
import unittest

import numpy as np

import compose
import script
import speech

EPISODE = next((pathlib.Path(__file__).resolve().parents[2] / "episodes").glob("001*"))


class Text(unittest.TestCase):
    def test_syllables_of_polish_and_german(self):
        self.assertEqual(speech.syllables("Hm? ... Gdzie jest moja marchewka?!", "pl"), [["m"], ["e", "e", "o", "a", "a", "e", "a"]])
        self.assertEqual(speech.syllables("Wo ist meine Karotte?!", "de"), [["o", "i", "a", "e", "a", "o", "e"]])
        self.assertEqual(speech.syllables("Nie ma!", "pl"), [["e", "a"]])

    def test_every_line_exists_in_polish_and_german(self):
        for f in sorted((EPISODE / "scenes").glob("*/script.md")):
            rows = script.lines(f)
            names = {x: [(q["name"], q["who"]) for q in rows if q["lang"] == x] for x in ("pl", "de")}
            self.assertTrue(rows, f)
            self.assertEqual(names["pl"], names["de"], f)


class Voice(unittest.TestCase):
    def test_pauses_and_sounds_are_found_in_a_recording(self):
        """Two bursts of tone with a pause: two pieces of text."""
        rate = 16000
        x = np.zeros(int(rate * 2.4), np.float32)
        for a, b in ((.30, .80), (1.20, 2.10)):
            t = np.arange(int(rate * (b - a))) / rate
            x[int(rate * a):int(rate * a) + len(t)] = .4 * np.sin(2 * math.pi * 180 * t)
        with tempfile.TemporaryDirectory() as d:
            f = pathlib.Path(d) / "t.wav"
            subprocess.run(["ffmpeg", "-v", "error", "-f", "s16le", "-ar", str(rate), "-ac", "1", "-i", "-", str(f)], input=(x * 32767).astype(np.int16).tobytes(), check=True)
            got = speech.listen(f, "Aha! Łazienka!", "pl")
        self.assertEqual([s for *_, s in got["sounds"]], ["a", "a", "a", "e", "a"])
        self.assertAlmostEqual(got["sounds"][0][0], .30, delta=.04)
        self.assertAlmostEqual(got["sounds"][2][0], 1.20, delta=.04)
        self.assertAlmostEqual(got["sounds"][-1][1], 2.10, delta=.08)

    def test_letters_from_elevenlabs(self):
        text = "Nie ma!"
        align = dict(characters=list(text), character_start_times_seconds=[i * .1 for i in range(len(text))], character_end_times_seconds=[(i + 1) * .1 for i in range(len(text))])
        rows = speech.from_letters(align, "pl")
        self.assertEqual([s for *_, s in rows], ["e", "a"])
        self.assertTrue(all(b > a for a, b, _ in rows))


class Picture(unittest.TestCase):
    def test_light_and_back_gives_the_same_pixel(self):
        v = np.arange(256)
        got = compose.TO_PIXEL[(compose.TO_LIGHT[v] * 8191 + .5).astype(np.uint16)]
        self.assertLessEqual(int(np.abs(got.astype(int) - v).max()), 1)

    def test_camera_never_leaves_the_picture(self):
        for x, y, z in ((0, 0, 1.2), (1920, 1080, 1.5), (960, 540, 1.0), (100, 1000, 3)):
            a, b, c, d = compose.window_of([(0, (x, y, z))], 0)
            self.assertTrue(0 <= a < c <= 1920 and 0 <= b < d <= 1080)
            self.assertAlmostEqual((c - a) / (d - b), 16 / 9, places=6)


if __name__ == "__main__":
    unittest.main()
