"""All sounds that are not speech: real recordings (free, CC0) made soft, and a few computed here (duck, bird, horn, dino, nose, straw).

trial_sounds.py probe-de [EPISODE]     writes scenes/*/voice/probe-de/fx-<kind>-<nr>.wav for every speech.effect("fx-<kind>-<nr>", ...) in the scenes
"""
import pathlib
import re
import subprocess
import sys
import wave

import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
RATE = 48000
SFX = HERE.parents[1] / "episodes/001-gdzie-jest-moja-marchewka/work/audio/sfx"          # SOURCES.md there says who recorded what
HARP = "../music-instruments/harp/EWHarp_Normal_{}_v2_RR1.wav"
SNOW = "snow-steps/Corsica_S-Walking_in_Snow/Corsica_S-Walking_on_snow_covered_gravel_{:02d}.flac"
CLOTH = "kenney-rpg/OGG/cloth{}.ogg"
LEFT, RIGHT = (1, 3, 6, 8, 10), (2, 7, 9, 11, 12)          # which steps in the snow

VARIED = {"step": 5, "tup": 5, "nose": 4, "drip": 3, "snore": 2, "stair": 5, "bounce": 4}          # so many variations take turns: fx-step-1.wav, fx-step-1~2.wav ...
# How loud each sound is: its loudest twentieth of a second in dB. A voice has -17, the music about -35, his steps are only just there (user, 2026-12-31). Nothing may frighten a small child.
LEVEL = dict(snore=-29, stair=-33, bounce=-34, bird=-33, harp=-29, nose=-27, pop=-28, burst=-29, cloth=-34, pull=-38, spring=-30, thud=-31, step=-39, tup=-40, horn=-27, dino=-25, sit=-28, slurp=-27,
             squeak=-22, fwip=-28, wiggle=-31, drip=-36, hop=-36, whoosh=-28, plump=-25, gliss=-27, boop=-23)


def clock(sec):
    return np.arange(int(sec * RATE)) / RATE


def tone(t, f0, f1, bend=1.0):
    """A sine that glides from f0 to f1 Hz."""
    f = f0 + (f1 - f0) * (t / t[-1]) ** bend
    return np.sin(2 * np.pi * np.cumsum(f) / RATE)


def air(t, low, seed=1):
    """Soft noise; low: how many samples are averaged, more is duller."""
    n = np.random.default_rng(seed).standard_normal(len(t) + low)
    n = np.convolve(n, np.ones(low) / low, "same")[:len(t)]
    return n / np.abs(n).max()


def fade(t, up, down):
    """Comes in `up` seconds, dies away with `down`."""
    return np.minimum(1, t / up) * np.exp(-t / down) * np.minimum(1, (t[-1] - t) / .02)


def loud(x, n=RATE // 20):
    """The loudest twentieth of a second (root mean square)."""
    return np.sqrt(np.convolve(x ** 2, np.ones(n) / n, "same").max())


# ------------------------------------------------------------------ real recordings, made soft
def rec(name, a=0.0, b=None, faster=1.0):
    """Seconds a to b of a recording, without the silence before it. faster: also higher, like a tape."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(SFX / name), "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"], stdout=subprocess.PIPE, check=True).stdout
    x = np.frombuffer(raw, "<f4").astype(float)
    x = x[int(a * RATE):None if b is None else int(b * RATE)]
    x = x[max(0, np.argmax(np.abs(x) > .04 * np.abs(x).max()) - RATE // 200):]
    if faster != 1:
        x = np.interp(np.arange(0, len(x) - 1, faster), np.arange(len(x)), x)
    return x / loud(x)


def band(x, low, high):
    """Only what lies between low and high Hz, with soft edges: no rumble, no hard click."""
    f = np.maximum(np.fft.rfftfreq(len(x), 1 / RATE), 1)
    return np.fft.irfft(np.fft.rfft(x) / (1 + (low / f) ** 4) / (1 + (f / high) ** 4), len(x))


def shape(x, up=.008, hold=.1, down=.1):
    """Comes in within `up` seconds, dies away after `hold`."""
    t = np.arange(len(x)) / RATE
    return x * np.minimum(1, t / up) * np.exp(-np.maximum(0, t - hold) / down) * np.clip((t[-1] - t) / .03, 0, 1)


def together(*sounds):
    """[(sound, how much of it, second), ...] in one."""
    out = np.zeros(max(len(x) + int(at * RATE) for x, _, at in sounds))
    for x, much, at in sounds:
        n = int(at * RATE)
        out[n:n + len(x)] += much * x
    return out


def thump(f0, f1, sec=.30, fall=.06):
    """The soft weight in a sound."""
    x = tone(clock(sec), f0, f1, .5) * fade(clock(sec), .010, fall)
    return x / loud(x)


def snow(nr, faster, hold):
    return shape(band(rec(SNOW.format(nr), faster=faster), 160, 2300), .012, hold, .09)


def step(nr=1):
    """A small snowman stamps along: real steps in snow, dull and quiet, with a little weight. No two alike."""
    return together((snow(LEFT[nr - 1], 1.12, .13), 1, 0), (thump(125 + 4 * nr, 80), .45, .01))


def tup(nr=1):
    """The other foot."""
    return together((snow(RIGHT[nr - 1], 1.20, .11), 1, 0), (thump(142 + 4 * nr, 92), .40, .01))


def stair(nr=1):
    """A foot on a wooden step: bare feet on a staircase (the user's choice I3, "noch was hart"), so only its dull half, with his snow on top."""
    a = (4.22, .62, 6.02, 1.56, 9.50)[nr - 1]
    return together((shape(band(rec("barefoot-stairs-s0181.wav", a, a + .34), 90, 850), .016, .07, .07), 1, 0), (snow(LEFT[nr - 1], 1.15, .08), .30, .01))


def sit():
    """He sits down: the snow of his belly gives way, soft and heavy."""
    return together((snow(3, .80, .22), .8, 0), (snow(7, .72, .18), .6, .05), (thump(112, 62, .45, .10), .7, .01))


def thud():
    """He lands on the floor: both feet in one, soft."""
    return together((snow(6, .85, .10), .8, 0), (thump(128, 62, .40, .08), 1, 0))


def hop():
    """The mattress gives way under him."""
    return together((shape(band(rec(CLOTH.format(3), faster=.9), 90, 1100), .015, .10, .08), .6, 0), (thump(135, 90), .8, 0))


def snore(nr=1):
    """A baby that sleeps deeply (chosen by the user: E2)."""
    a, b = ((17.45, 18.62), (42.0, 43.12))[nr - 1]
    return shape(band(rec("baby-snoring-s0929.wav", a, b), 90, 5000), .05, .85, .12)


def cloth():
    """His hand taps the blanket, it slides into his lap."""
    return together((shape(band(rec(CLOTH.format(2), faster=.92), 140, 4200), .01, .3, .1), .8, 0),
                    (shape(band(rec(CLOTH.format(1), faster=.80), 140, 3800), .04, .6, .12), 1, .16))


def pull():
    """The blanket goes away: a long soft rustle."""
    return together((shape(band(rec(CLOTH.format(1), faster=.78), 130, 2000), .14, .60, .16), 1, 0),
                    (shape(band(rec(CLOTH.format(3), faster=.80), 130, 1800), .10, .4, .14), .8, .45),
                    (shape(band(rec(CLOTH.format(2), faster=.85), 130, 1600), .10, .3, .14), .55, .80))


def fwip():
    """The bath mat is lifted."""
    return shape(band(rec(CLOTH.format(2), faster=.95), 150, 4200), .02, .30, .1)


def wiggle():
    """Something moves under the mat."""
    x = shape(band(rec(CLOTH.format(4)), 200, 3200), .02, .22, .06)
    return together((x, .8, 0), (x, 1, .36))


def plump():
    """The pillow falls on the blanket."""
    return together((shape(band(rec(CLOTH.format(3), faster=.75), 70, 1500), .008, .2, .12), 1, 0), (thump(105, 65, .45, .09), .8, 0))


def spring():
    """The mattress throws him up: a soft boing (chosen by the user: G2), without its boom and its hard beginning."""
    return shape(band(rec("boing-cartoon-3-s2279.wav"), 230, 1900), .018, .25, .22)


def bounce(nr=1):
    """The same soft boing, short and small, for hopping again and again. No two alike."""
    return shape(band(rec("boing-cartoon-3-s2279.wav", faster=(1.0, 1.07, .95, 1.12)[nr - 1]), 230, 1700), .020, .12, .11)


def pop():
    """A thought bubble comes: a small round bubble, no bell (user: no tinkling there)."""
    return shape(band(rec("micro-pop.mp3", faster=.94), 150, 2600), .004, .10, .05)


def burst():
    """The thought bubble is gone."""
    return shape(band(rec("bubble-burst.mp3"), 180, 3000), .004, .12, .05)


def drip(nr=1):
    """A drop falls into the tub, far away and very quiet."""
    return shape(band(rec("water-drip.mp3", faster=(1, .92, 1.07)[nr - 1]), 250, 3500), .003, .30, .15)


def string(note):
    """One string of a real harp. note: MIDI number; the files are named an octave too low."""
    names = {60: "C3", 62: "D3", 64: "E3", 66: "F#3", 68: "G#3", 70: "A#3", 72: "C4", 74: "D4", 76: "E4", 78: "F#4", 80: "G#4", 82: "A#4", 84: "C5", 86: "D5", 88: "E5", 90: "F#5", 92: "G#5"}
    n = min(names, key=lambda q: abs(q - note))
    return shape(rec(HARP.format(names[n]), 0, 2.6, faster=2 ** ((note - n) / 12)), .002, .5, .45)


def harp():
    """The carrot peeps out: two quiet strings."""
    return together((string(72), .8, 0), (string(79), 1, .16))


def gliss():
    """There it is! Up the strings, softly."""
    notes = (60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84)
    return together(*((string(n), .55 + .045 * i, .062 * i) for i, n in enumerate(notes)))


# ------------------------------------------------------------------ computed
def whoosh():
    t = clock(.60)
    return .5 * air(t, 22) * np.sin(np.pi * t / t[-1]) ** 2


def boop():
    t = clock(.22)
    return .55 * tone(t, 520, 760, .4) * fade(t, .006, .07)


def squeak():
    t = clock(.17)
    a = tone(t, 760, 1180, .7) + .4 * tone(t, 1520, 2360, .7)
    a = .28 * a * np.sin(np.pi * t / t[-1]) ** .6
    return np.concatenate([a, np.zeros(int(.07 * RATE)), a * .9])


def bird():
    """Morning: a small bird far away, two calls."""
    t = clock(1.5)
    out = np.zeros(len(t))
    for a, f0 in ((.05, 1500), (.22, 1750), (.39, 1500), (.95, 1500), (1.12, 1850)):
        q = np.clip((t - a) / .13, 0, 1)
        out += np.sin(np.pi * q) ** 2 * np.sin(2 * np.pi * np.cumsum(f0 + 260 * np.sin(np.pi * q)) / RATE)
    return .07 * out


def horn():
    """Tut-tut: the toy fire engine, not a siren."""
    t = clock(.75)
    out = np.zeros(len(t))
    for a, f0 in ((.02, 392.0), (.36, 523.3)):
        e = np.interp(t, [a, a + .03, a + .22, a + .30], [0, 1, .8, 0])
        out += e * (np.sin(2 * np.pi * f0 * t) + .35 * np.sin(4 * np.pi * f0 * t) + .15 * np.sin(6 * np.pi * f0 * t))
    return .13 * out


def dino():
    """A very small roar, more a question."""
    t = clock(.62)
    f0 = np.interp(t, [0, .18, .40, .62], [210, 330, 290, 420])
    x = 2 * np.pi * np.cumsum(f0) / RATE
    return .20 * np.interp(t, [0, .05, .45, .60], [0, 1, .8, 0]) * (np.sin(x) + .4 * np.sin(2 * x) + .2 * np.sin(3 * x)) * (.75 + .25 * np.sin(2 * np.pi * 21 * t))


def nose(nr=1):
    """He pats the empty spot: a very small, soft boing, a little higher every time."""
    t = clock(.55)
    f = (300 + 28 * nr) * (1 + .16 * np.exp(-t / .16) * np.sin(2 * np.pi * 11 * t))
    x = np.sin(2 * np.pi * np.cumsum(f) / RATE)
    return .18 * (x + .18 * np.sin(2 * np.pi * np.cumsum(2 * f) / RATE)) * fade(t, .010, .15)


def slurp():
    """Juice through a straw: small bubbles."""
    out = np.zeros(int(.75 * RATE))
    for i in range(6):
        n, q = int(i * .105 * RATE), clock(.09)
        out[n:n + len(q)] += .24 * tone(q, 300 + 35 * i, 520 + 45 * i, .7) * np.sin(np.pi * q / q[-1])
    return out


def main(voice, episode="001"):
    ep = next((HERE.parents[1] / "episodes").glob(f"{episode}*"))
    for scene in sorted((ep / "scenes").iterdir()):
        if not (scene / "scene.py").exists():
            continue
        names = re.findall(r'speech\.effect\("(fx-([a-z]+)-\d+)"', (scene / "scene.py").read_text(encoding="utf8"))
        made = set()
        for name, kind in names:
            for nr in range(1, VARIED.get(kind, 1) + 1):
                x = globals()[kind](nr) if kind in VARIED else globals()[kind]()
                x = 3.5 * np.tanh(x / loud(x) / 3.5)          # a single click never sticks out
                x = x * 10 ** (LEVEL[kind] / 20) / loud(x)
                f = scene / "voice" / voice / (name + (f"~{nr}" if nr > 1 else "") + ".wav")
                f.parent.mkdir(parents=True, exist_ok=True)
                made.add(f.name)
                with wave.open(str(f), "wb") as w:
                    w.setnchannels(1)
                    w.setsampwidth(2)
                    w.setframerate(RATE)
                    w.writeframes((x * 32767).astype("<i2").tobytes())
        for f in (scene / "voice" / voice).glob("fx-*.wav"):          # sounds that are not in the scene any more
            if f.name not in made:
                f.unlink()
        print(f"{scene.name:24}{len(names)} sounds")


if __name__ == "__main__":
    main(*sys.argv[1:])
