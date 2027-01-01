"""Music and sounds of the four silent films, computed with the instruments of One Bench One Life. No voice, no samples, no rights to clear.

make.py sound <film> starts this with Blender's own Python (numpy 1.17 or newer): sound.py <film> <shots as json> <out.wav>

flower  a small tune that belongs to her; in winter only its first note is left
shadow  a waltz for two hands; while she waits only the left hand plays
ball    four notes; the last one is missing whenever he has forgotten
nine    every life sounds one step lower, and the first note comes back at the end
two     a happy waltz on the piano (the owner's choice, HARP=1 is the other version); while she waits only its bass goes on; the boy brings the whole tune back, and the end runs into the beginning
"""
import json
import math
import os
import pathlib
import sys

import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parents[2] / "onebenchonelife/tools/audio")]
import score as A  # noqa: E402

RATE = A.RATE


def harp(m, long, loud=.5):
    """A gut string plucked with a soft finger: round, few overtones, no noise, long in the bass."""
    f0, ring = A.hz(m), min(7.0, long + 1.5)
    t = np.arange(int(ring * RATE)) / RATE
    rs, w = np.random.default_rng(m), 0
    for k in range(1, int(max(3, min(9, 5000 / f0))) + 1):
        a = abs(math.sin(math.pi * k * .38)) / k ** 1.7          # plucked a good third along the string
        w = w + a * np.exp(-t * (1.05 + .55 * (k - 1)) * 2 ** ((m - 60) / 20)) * np.sin(2 * math.pi * f0 * k * (1 + 4e-5 * k * k) * t + rs.uniform(0, .6))
    w = w * (1 - np.exp(-t / .006)) * np.clip((ring - t) / .6, 0, 1)
    pan = np.clip((m - 62) / 50, -.35, .35)
    return w[:, None] * np.array([1 - pan, 1 + pan]) * loud ** 1.2 * .34


PLAYS = [A.piano]


class Track:
    def __init__(self, seconds):
        self.long = seconds
        n = int((seconds + 4) * RATE)
        self.music, self.place = np.zeros((n, 2)), np.zeros((n, 2))

    def tune(self, at, beat, notes, loud=.5, long=None):
        """Notes on a beat, '.' is a rest, a+b sounds together; every note a little late or early, as hands are."""
        rs = np.random.default_rng(int(at * 100))
        for i, word in enumerate(notes.split()):
            if word == ".":
                continue
            for k, name in enumerate(word.split("+")):
                A.put(self.music, PLAYS[0](A.midi(name), long or beat * 2.6, loud * rs.uniform(.90, 1.06)), max(0, at + i * beat + rs.normal(0, .010) + k * .014))

    def bow(self, at, long, chord, loud=.35, rise=1.4, fall=1.8):
        for name in chord.split():
            A.put(self.music, A.strings(A.midi(name), long, loud, rise, fall), at)

    def air(self, kind, a, b, gain, edge=.35):
        """The sound of the place between two cuts, with soft edges."""
        x = getattr(A, kind)(b - a + 2 * edge) if kind != "purr" else purr(b - a + 2 * edge)
        t = np.arange(len(x)) / RATE
        k = np.clip(np.minimum(t, (len(x) / RATE - t)) / (2 * edge), 0, 1)
        A.put(self.place, x * np.sin(k * math.pi / 2)[:, None] ** 2, a - edge, gain)

    def hit(self, kind, at, gain=.5, **more):
        A.put(self.place, getattr(A, kind)(**more), at, gain)

    def birds(self, a, b, gain=.35, seed=1):
        rs = np.random.default_rng(seed)
        t = a + rs.uniform(.2, .7)
        while t < b - .6:
            A.put(self.place, A.bird(rs.uniform(.5, 1.1), int(rs.integers(1, 900))), t, gain * rs.uniform(.4, 1))
            t += rs.uniform(1.2, 2.6)


def purr(seconds, seed=21):
    """A cat purrs: 25 soft beats a second, darker while she breathes in, a short turn between the breaths."""
    t = np.arange(int(seconds * RATE)) / RATE
    rs = np.random.default_rng(seed)
    breath = 1.42
    u = (t / breath) % 2
    inside = u >= 1
    f = np.where(inside, 27.5, 24.5) + .7 * np.sin(2 * math.pi * .37 * t)
    ph = np.cumsum(f) / RATE
    beat = np.exp(-((ph % 1) / .20))          # every beat starts at once and dies
    w = A.band(rs.normal(0, 1, len(t)), 55, 330) * 1.5 + A.band(rs.normal(0, 1, len(t)), 330, 1300) * np.where(inside, .22, .40)
    shape = np.sin(math.pi * np.clip((u % 1) * 1.05, 0, 1)) ** .6 * np.where(inside, .70, 1.0)
    return A.stereo(A.lowpass(w * beat * shape, 1500)) * .9


def flower(T, s, e):
    dawn, finds, rain, autumn, before, none, prints, coat, two = (s[k] for k in ("dawn", "finds", "rain", "autumn", "before", "none", "prints", "coat", "two"))
    T.air("water", 0, rain, .10)
    T.birds(.3, rain, .22, 3)
    T.hit("wood", dawn + 1.98, .10)          # the flower lies on the wood
    T.tune(dawn + .9, .42, "f#5 . a5 . f#5 e5 . d5", .34)
    T.tune(finds + .1, .46, "d4+f#4 . a4 . b4 . a4 f#4 .", .38)
    T.hit("cloth", finds + 1.5, .35)
    T.air("rain", rain, autumn, .40, .12)
    T.hit("wood", rain + 1.48, .10)
    T.tune(rain + .1, .46, "b3+d4 . f#4 . e4 . d4", .34)
    T.air("wind", autumn, before, .30)
    T.hit("wood", autumn + 1.48, .10)
    T.tune(autumn + .1, .46, "g3+b3 . d4 . e4 . f#4", .36)
    # years ago: her whole tune
    T.birds(before, none, .30, 8)
    T.tune(before + .05, .44, "f#5 . a5 . f#5 e5 d5 . e5 . f#5", .50)
    T.tune(before + .05, .88, "d3+a3 f#4 b2+f#3 d4 g2+d3 a2+e3", .40)
    T.bow(before + .1, 3.7, "d3 a3 f#4", .42, .8, .6)
    T.hit("cloth", before + 1.0, .30)
    # winter: two seconds of nothing but wind, then one single note
    T.air("wind", none, two, .34)
    T.hit("cloth", none + 1.5, .30)
    T.tune(none + 2.6, 1, "f#4", .30, 5)
    T.tune(prints + 1.0, 1.25, "d3 a2+e3", .30, 4)
    T.hit("step", prints + .05, .25)
    T.tune(coat + .1, .62, "f#4 . a4 . f#4 e4 . d4", .42)
    T.tune(coat + .1, 1.24, "b2+f#3 g2+d3 d3+a3 a2+e3", .36)
    T.bow(coat + 1.2, 4.3, "d3 f#3 a3", .44, 2.2, 1.2)
    T.bow(coat + 2.8, 2.7, "d4 f#4", .34, 1.6, 1.2)
    T.air("purr", coat + 2.4, e, .30, .6)
    # spring: the tune is complete, and ends where the film begins
    T.birds(two, e, .30, 15)
    T.tune(two + .05, .46, "f#5 . a5 . f#5 e5 d5 . . a5", .50)
    T.tune(two + .05, .92, "g2+d3 b3 d3+a3 f#4 d3", .40)
    T.bow(two, 4.2, "g3 b3 d4", .32, .8, 1.0)
    T.hit("wood", two + 1.6, .10)


def shadow(T, s, e):
    hand, fades, real, grey, white, again, old, empty, both = (s[k] for k in ("hand", "fades", "real", "grey", "white", "again", "old", "empty", "both"))

    def waltz(at, bars, loud):
        for i, bar in enumerate(bars):
            T.tune(at + i * 1.38, .46, bar, loud)
    left = ["a2 e3+c4 e3+c4", "f2 c3+a3 c3+a3", "c3 g3+e4 g3+e4", "g2 d3+b3 d3+b3"]
    T.air("purr", hand, fades + .2, .26)
    T.birds(hand, fades, .14, 4)
    waltz(hand + .25, left[:3], .30)
    T.tune(hand + .25, .46, "e5 . d5 c5 . a4 g4 . .", .42)
    T.air("wind", fades + .3, real, .26)
    T.tune(fades + 1.5, 1, "e4", .26, 3)
    T.air("purr", real, grey, .30)
    T.birds(real, grey, .28, 9)
    waltz(real + .05, left[:3], .36)
    T.tune(real + .05, .46, "e5 . d5 c5 . a4 c5 d5 e5", .50)
    T.bow(real, 4.0, "a3 c4 e4", .30, .7, .5)
    T.air("rain", grey, white, .38, .1)
    T.tune(grey + .1, .46, left[0], .28)
    T.air("wind", white, again + .4, .36)
    T.tune(white + .1, .46, left[1], .28)
    T.tune(again + 1.25, .46, "e5 . d5 c5 . a4 .", .42)
    waltz(again + 1.25, left[:2], .32)
    T.air("purr", again + 2.3, old + 3.6, .24, .5)
    T.tune(old + .2, .60, "e4 . d4 c4 . a3 . g3", .36)          # the same, slower and lower
    T.tune(old + .2, 1.8, "a2+e3 f2+c3", .30, 4)
    T.bow(old + .3, 3.7, "a2 e3 c4", .36, 1.6, 2.2)
    T.air("wind", old + 4.4, both + .4, .30, .7)
    T.tune(both + 1.1, .50, "e5 . d5 c5 . a4 g4 . c5", .48)
    T.tune(both + 1.1, 1.5, "f2+c3+a3 c3+g3+e4 c3+g3+e4", .36)
    T.bow(both + .6, 4.9, "c3 g3 e4", .44, 1.3, .9)
    T.bow(both + 2.4, 3.1, "c4 g4", .30, 1.6, .9)
    T.air("purr", both + 1.6, e, .26, .5)


def ball(T, s, e):
    n = [s[k] for k in ("stranger", "knows", "glad", "autumn", "glad2", "dusk", "tired", "blank", "gives", "home")]
    stranger, knows, glad, autumn, glad2, dusk, tired, blank, gives, home = n

    def rolls(at, long, gain=.16):
        """A rubber ball on planks: a dark rumble with the gaps of the seat in it."""
        t = np.arange(int(long * RATE)) / RATE
        w = A.band(A.noise(long, 31), 70, 420) * (.5 + .5 * np.sin(2 * math.pi * 9 * t) ** 4) * np.sin(math.pi * t / long) ** .7
        A.put(T.place, A.stereo(w), at, gain)
    T.air("water", 0, tired, .10)
    T.birds(.2, autumn, .26, 6)
    T.tune(stranger + .35, .50, "g4 b4 a4", .36, 2.4)          # three notes, he does not know how it goes on
    rolls(stranger + 1.7, 1.1)
    T.hit("drop", stranger + 2.8, .05)
    T.tune(stranger + 2.9, .50, "g4 b4 a4", .38, 2.4)
    T.tune(knows + 1.0, .50, "g4 b4 a4 d5 . b4", .48)          # there it is
    T.tune(knows + 2.5, 1.0, "g2+d3+b3 c3+g3+e4 g2+d3+b3", .38)
    T.bow(knows + 2.3, 2.9, "g3 b3 d4", .36, 1.0, .8)
    T.air("purr", glad, autumn, .26, .3)
    T.tune(autumn + .25, .46, "g4 b4 a4", .34, 2.0)
    rolls(autumn + 1.3, 1.0)
    T.tune(autumn + 2.35, .42, "g4 b4 a4 d5", .44)
    T.tune(glad2 + .4, .9, "c3+g3+e4 g2+d3+b3", .34)
    T.air("purr", glad2, dusk, .26, .2)
    T.air("wind", autumn, tired, .14)
    T.tune(dusk + .3, .56, "g3 b3 a3", .34, 2.4)
    rolls(dusk + 1.5, 1.3, .13)
    T.tune(dusk + 2.9, .5, "d4", .30, 2.0)
    T.air("wind", tired, e, .32)
    T.tune(tired + .7, .85, "g3 b3", .28, 3)          # now even the third note is missing
    rolls(tired + 1.45, 1.9, .09)
    # blank: nothing but wind
    T.tune(gives + .2, 1, "g2", .24, 4)
    T.hit("cloth", gives + .6, .30)
    rolls(gives + 2.2, 1.1, .16)
    T.tune(gives + 2.3, .55, "g4 b4 a4", .36, 2.6)          # he plays it for her
    T.tune(gives + 4.35, 1, "d5+g4", .50, 4)
    T.bow(gives + 4.2, home - gives + .6, "g3 d4 b4", .38, 1.0, 1.6)
    T.tune(home + .5, .66, "g4 b4 a4 d5 . b4 g4", .46)
    T.tune(home + .5, 1.32, "e3+b3 c3+g3 g2+d3+b3", .38)
    T.bow(home + .9, 4.2, "g2 d3 g3 b3", .36, 1.8, 1.2)
    T.air("purr", home + .8, e, .32, .6)


def nine(T, s, e):
    steps = dict(nine="e5", eight="d5", seven="c5", six="b4", five="a4", four="g4", three="f4", two="e4", one="d4")
    under = dict(nine="c3+g3", eight="g2+d3", seven="a2+e3", six="e3+g3", five="f2+c3", four="c3+e3", three="d3+a3", two="a2+e3", one="g2+d3")
    for k, note in steps.items():
        late = dict(nine=.0, eight=.0, three=.35, one=.75).get(k, 0)
        T.tune(s[k] + late, .5, f"{note}+{under[k]} . " + dict(nine="g5 . e5 . c5", eight="g5 b4", three="a4 c5", two="c5 . e4 . a4", one="g4 b4 . d5").get(k, {"seven": "e5", "six": "g5", "five": "c5", "four": "e5"}.get(k, "")), .44 if k not in ("one",) else .40)
    for k, at in (("nine", 1.05), ("eight", .15), ("three", .15), ("one", .35), ("again", 1.0)):
        T.hit("wood", s[k] + at + .46, .09)
    T.air("water", 0, s["gone2"], .09)
    T.birds(.1, s["sleeps"], .26, 2)
    T.birds(s["eight"], s["gone2"], .22, 12)
    T.air("purr", s["sleeps"] - .6, s["sleeps"] + 1.4, .24, .6)
    T.tune(s["sleeps"] + .1, .8, "a3+c4 . e4", .32, 3)
    T.tune(s["gone1"] + .4, 1, "a2", .26, 3)
    T.bow(s["eight"], s["gone2"] - s["eight"] - .7, "c3 g3", .22, 1.0, .7)
    T.air("rain", s["gone2"], s["two"], .36, .15)
    T.air("purr", s["two"], s["gone3"] - .2, .28, .2)
    T.air("wind", s["gone3"], s["rest"], .34)
    T.air("purr", s["one"] + 1.4, s["rest"] + 1.9, .26, .5)
    T.tune(s["rest"] + .3, .74, "c4+e3 . b3 . a3", .32, 3)
    T.bow(s["rest"] + .2, 2.6, "a2 e3 c4", .28, 1.4, 2.0)
    T.air("wind", s["rest"] + 2.2, s["again"], .30, 1.0)
    T.tune(s["alone"] + 1.2, 1.4, "c4 b3", .26, 4)
    # silence, and then the first note again
    T.tune(s["again"] + .05, .5, "e5+c3+g3 . g5 . e5 . c5", .48)
    T.bow(s["again"] + .2, 2.7, "c3 g3 e4", .34, .9, .7)
    T.birds(s["again"], e, .30, 2)
    T.air("water", s["again"], e, .09)


def two(T, s, e):
    BAR, beat = 1.2, .4
    at = lambda bar: bar * BAR          # noqa: E731

    def bass(first, chords, loud, full=True):
        """Low note, then two soft ones; while she waits only the low one is left."""
        low = dict(F="f2 a3+c4 a3+c4", C="c3 g3+e4 g3+e4", Bb="bb2 f3+d4 f3+d4", Dm="d3 a3+f4 a3+f4", Am="a2 e3+c4 e3+c4", Gm="g2 d3+bb3 d3+bb3")
        for i, c in enumerate(chords.split()):
            T.tune(at(first + i), beat, low[c] if full else low[c].split()[0], loud, 2.6)

    def sing(first, bars, loud, long=1.9):
        for i, b in enumerate(bars):
            T.tune(at(first + i), beat, b, loud, long)
    song = ["a4 c5 f5", "e5 . c5", "d5 f5 a5", "g5 . ."]
    home = ["a5 . f5", "g5 e5 c5", "d5 e5 g5", "f5 . ."]
    # happy
    bass(0, "F C Bb C F C Bb F", .42)
    sing(0, song + home, .58)
    # the evening: the same step, calmer; he goes
    bass(8, "Dm Bb F C Dm", .34)
    sing(8, ["f5 . e5", "d5 . .", "c5 . a4", "g4 . .", ". . ."], .44, 2.6)
    T.bow(at(8), 6.2, "d3 a3", .26, 2.0, 2.0)
    bass(13, "Dm Am", .28, False)
    # only the wall waves back: her tune, an octave lower
    bass(15, "F C Bb C", .32)
    sing(15, ["a3 c4 f4", "e4 . c4", "d4 f4 a4", "g4 . ."], .50, 2.4)
    T.bow(at(16), 3.6, "f3 a3", .24, 1.4, 1.6)
    # the seasons: she begins the tune, nobody goes on with it
    bass(19, "Dm Am Dm Bb F C Dm", .30, False)
    sing(19, ["a4 c5 f5", "e5 . .", ". . .", "a4 . c5", ". . .", "a4 c5 .", ". . ."], .38, 2.6)
    # she lies down
    bass(26, "Bb F Gm C", .30, False)
    sing(26, ["d5 . c5", "a4 . .", "bb4 . g4", "e4 . ."], .36, 3.0)
    T.bow(at(26), 5.4, "f3 a3", .28, 2.0, 2.0)
    # she becomes a shadow, and gets up
    bass(30, "F", .28, False)
    T.bow(at(30.2), 7.0, "f3 c4", .32, 2.4, 1.4)
    bass(32, "Bb C F", .36)
    sing(32, [". . d4", "e4 g4 .", "a4 c5 f5"], .46, 2.6)
    bass(35, "C", .38)
    sing(35, ["g5 . ."], .46, 2.4)
    # the boy: everything is back; the last bar asks, and the first bar of the film answers
    bass(36, "F C Bb C F C", .46)
    sing(36, ["a5 . f5", "g5 e5 c5", "d5 f5 a5", "g5 . e5", "f5 . c5", "e5 g5 ."], .62)
    T.bow(at(36), 6.2, "f3 a3 c4", .36, 1.0, 1.6)
    # the place
    for a, b, k in ((0, s["turn"], .22), (s["spring"], s["rests"], .18), (s["hope"], e, .24)):
        T.birds(a + .2, b, k, int(a) + 4)
    T.hit("step", s["play"] + 2.80, .16)          # she lands on the bench
    T.hit("cloth", s["brings"] + .55, .16)
    T.hit("cloth", s["rests"] + 1.3, .16)
    T.air("wind", s["alone"], s["answer"], .12, .7)
    T.air("wind", s["brings"], s["snow"], .16, .5)
    T.air("wind", s["snow"], s["spring"], .22, .5)


if __name__ == "__main__":
    film, shots, goal = sys.argv[1], json.loads(sys.argv[2]), pathlib.Path(sys.argv[3])
    s = {x["id"]: x["start"] for x in shots[0]}
    e = shots[1]
    T = Track(e)
    if film == "two" and os.environ.get("HARP") == "1":
        PLAYS[0] = harp
    dict(flower=flower, shadow=shadow, ball=ball, nine=nine, two=two)[film](T, s, e)
    x = A.hall(T.music, 3.0, .34) * 1.0 + A.hall(T.place, 1.2, .08) * .62
    n = int(e * RATE)
    if film == "two":          # a circle: what still rings at the end sounds on under the beginning
        rest = x[n:2 * n]
        x = x[:n].copy()
        x[:len(rest)] += rest
    else:
        x = x[:n]
        t = np.arange(len(x)) / RATE
        x *= (np.clip(t / .03, 0, 1) * np.clip((e - t) / .30, 0, 1))[:, None]
    A.save(x, goal, .89)
    second = np.array([np.sqrt((x[i:i + RATE // 2] ** 2).mean()) for i in range(0, len(x) - RATE // 2, RATE // 2)]) * .89 / np.abs(x).max()
    print(film, "level of every half second in dB:", " ".join(f"{20 * math.log10(q + 1e-6):.0f}" for q in second))
