"""Checks of the scene kit that need no Blender:   ../../.cache/venv/Scripts/python.exe test_kit.py"""
import json
import math
import pathlib
import re
import subprocess
import tempfile
import unittest

import numpy as np
from PIL import Image

import compose
import script
import hear_letters
import speech
import zzz
import title
import trial_sounds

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

    def test_mouth_follows_the_recording(self):
        """"Ma ... ma": open while one hears the vowel, shut before, on the "m" and after; in the long pause his own face comes back."""
        rate, x = 16000, np.zeros(int(16000 * 2.0), np.float32)
        for a, b, hz in ((.30, .40, 150), (.40, .70, 800), (1.30, 1.40, 150), (1.40, 1.70, 800)):          # "m" hums low, "a" is loud in the middle
            t = np.arange(int(rate * (b - a))) / rate
            x[int(rate * a):int(rate * a) + len(t)] = .4 * np.sin(2 * math.pi * hz * t)
        text = "Ma... ma!"
        at = [.30, .40, .70, .80, .90, 1.0, 1.30, 1.40, 1.70, 1.80]
        align = dict(characters=list(text), character_start_times_seconds=at[:-1], character_end_times_seconds=at[1:])
        with tempfile.TemporaryDirectory() as d:
            f = pathlib.Path(d) / "t.wav"
            subprocess.run(["ffmpeg", "-v", "error", "-f", "s16le", "-ar", str(rate), "-ac", "1", "-i", "-", str(f)], input=(x * 32767).astype(np.int16).tobytes(), check=True)
            f.with_suffix(".align.json").write_text(json.dumps(align), encoding="utf8")
            got = speech.listen(f, text, "de")
        high = lambda t: (got["mouth"][round(t / speech.STEP)] or (0, 0))[1]
        for t in (.50, .60, 1.50, 1.60):
            self.assertGreater(high(t), 10, t)
        for t in (.10, .33, 1.32, 1.90):
            self.assertLess(high(t), speech.SHUT, t)
        self.assertIsNone(got["mouth"][100])
        self.assertEqual([s for *_, s in got["sounds"]], ["a", "a"])

    def test_spelling_to_sounds(self):
        for word, lang, want in (("Möhre", "de", "more"), ("schläft", "de", "Cleft"), ("Hmm", "de", "m"), ("marchewka", "pl", "marhefta"), ("dziękuję", "pl", "tCetuie"), ("śpi", "pl", "Cpi")):
            self.assertEqual(hear_letters.sounds(word, lang), want, word)

    def test_lips_are_shut_on_the_m(self):
        """"ama": where the "m" was found the lips are shut for at least 50 ms, before and after it the mouth is wide open."""
        rate = 16000
        t = np.arange(int(rate * .9)) / rate
        x = .4 * np.where((t > .40) & (t < .50), np.sin(2 * math.pi * 150 * t), np.sin(2 * math.pi * 800 * t)) * ((t > .1) & (t < .8))
        with tempfile.TemporaryDirectory() as d:
            f = pathlib.Path(d) / "t.wav"
            subprocess.run(["ffmpeg", "-v", "error", "-f", "s16le", "-ar", str(rate), "-ac", "1", "-i", "-", str(f)], input=(x * 32767).astype(np.int16).tobytes(), check=True)
            f.with_suffix(".align.json").write_text(json.dumps(dict(alignment={}, phones=[["_", 0, .1], ["a", .1, .4], ["m", .4, .5], ["a", .5, .8], ["_", .8, .9]])), encoding="utf8")
            got = speech.listen(f, "Ama", "de")
        high = [(q or (0, 0))[1] for q in got["mouth"]]
        self.assertGreaterEqual(sum(h < speech.SHUT for h in high[36:54]), 5)
        self.assertGreater(min(high[25], high[65]), 18)
        self.assertEqual([s for *_, s in got["sounds"]], ["a", "a"])


class Picture(unittest.TestCase):
    def test_title_comes_back_at_the_end_and_stays(self):
        self.assertEqual([round(title.seen(t, 10.0), 3) for t in (9.9, 10.0, 10.6, 14.0)], [0, 0, 1, 1])

    def test_zzz_only_while_he_snores(self):
        im = Image.new("RGB", (960, 540), "#806040")

        def changed(t):
            return int((np.abs(np.asarray(zzz.over(im, t, (870, 455), [1.0])).astype(int) - np.asarray(im)).sum(2) > 0).sum())
        self.assertEqual((changed(.9), changed(1.01 + zzz.END)), (0, 0))
        self.assertGreater(changed(2.6), 300)

    def test_light_and_back_gives_the_same_pixel(self):
        v = np.arange(256)
        got = compose.TO_PIXEL[(compose.TO_LIGHT[v] * 8191 + .5).astype(np.uint16)]
        self.assertLessEqual(int(np.abs(got.astype(int) - v).max()), 1)

    def test_camera_never_leaves_the_picture(self):
        for x, y, z in ((0, 0, 1.2), (1920, 1080, 1.5), (960, 540, 1.0), (100, 1000, 3)):
            a, b, c, d = compose.window_of([(0, (x, y, z))], 0)
            self.assertTrue(0 <= a < c <= 1920 and 0 <= b < d <= 1080)
            self.assertAlmostEqual((c - a) / (d - b), 16 / 9, places=6)


@unittest.skipUnless((trial_sounds.SFX / trial_sounds.SNOW.format(1)).exists(), "the recordings lie on another computer")
class Sounds(unittest.TestCase):
    def high(self, x, above=3000):
        e = np.abs(np.fft.rfft(x)) ** 2
        return e[np.fft.rfftfreq(len(x), 1 / trial_sounds.RATE) > above].sum() / e.sum()

    def test_steps_are_soft_and_no_two_alike(self):
        steps = [f(i) for f in (trial_sounds.step, trial_sounds.tup) for i in range(1, 6)]
        for x in steps:
            self.assertLess(self.high(x), .06)
            self.assertLess(np.abs(x[:240]).max(), .6 * np.abs(x).max())          # no hard beginning
        self.assertEqual(len({round(float(np.abs(x).sum()), 3) for x in steps}), 10)

    def test_thought_bubbles_do_not_tinkle(self):
        for x in (trial_sounds.pop(), trial_sounds.burst()):
            tail = x[int(.30 * trial_sounds.RATE):]
            self.assertLess(np.sqrt((tail ** 2).mean()), .05)          # loudest moment: 1

    def test_the_scenes_use_only_sounds_with_a_level(self):
        for f in sorted((pathlib.Path(title.__file__).resolve().parents[2] / "episodes").glob("001*/scenes/*/scene.py")):
            for kind in re.findall(r'speech\.effect\("fx-([a-z]+)-', f.read_text(encoding="utf8")):
                self.assertIn(kind, trial_sounds.LEVEL)
                self.assertTrue(callable(getattr(trial_sounds, kind)))


class TitleAtTheBeginning(unittest.TestCase):
    def test_it_fades_in_rests_and_fades_out(self):
        self.assertEqual(title.seen(0), 0)
        self.assertEqual(title.seen(title.END), 0)
        for t in (title.IN[1], 2.5, title.OUT[0]):
            self.assertEqual(title.seen(t), 1)
        v = [title.seen(i / 60) for i in range(round(title.END * 60) + 1)]
        self.assertLess(max(abs(a - b) for a, b in zip(v, v[1:])), .03)          # calm, no jump

    def test_the_way_to_the_window_begins_after_the_title(self):
        scene = (pathlib.Path(title.__file__).resolve().parents[2] / "episodes/001-gdzie-jest-moja-marchewka/scenes/00-weihnachtsbaum/scene.py").read_text(encoding="utf8")
        self.assertGreaterEqual(float(re.search(r"^HOLD = ([0-9.]+)", scene, re.M)[1]), title.END)


class Tap(unittest.TestCase):
    def test_a_drop_hangs_under_the_tap_and_falls_into_the_tub(self):
        src = (pathlib.Path(title.__file__).resolve().parent / "props_bathroom.py").read_text(encoding="utf8")
        self.assertIn("MOUTH, INTO = -347, -268", src)


if __name__ == "__main__":
    unittest.main()
