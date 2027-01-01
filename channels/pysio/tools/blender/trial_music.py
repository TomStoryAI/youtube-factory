"""Happy music, composed here: no foreign tune, nothing to pay. Played by real instruments, single notes recorded by Versilian Studios
(VCSL and VSCO 2 CE, CC0) in work/audio/music-instruments of the episode. Without these files the computed instruments play.

trial_music.py probe-de [EPISODE]     takes film.preview.probe-de.mp4, lays the music under it -> film.preview.probe-de.musik.mp4
trial_music.py de --fine               the same for the finished film: film.de.mp4 -> film.de.musik.mp4

Which mood begins when stands in episode.json: "music": [[scene, part, second, mood], ...]. The bars are stretched a little,
so that every mood ends with a full bar. Under a voice the music gets softer by itself.

"levels" in episode.json: {group: dB}, louder or softer than composed here, as the user set it with the faders of review_page.py. Groups: musik, oma, tuli and GROUPS.
"""
import hashlib
import json
import math
import pathlib
import re
import subprocess
import sys
import wave

import numpy as np

import guard
import kit
import script
import speech

RATE = 48000
DUCK = 10 ** (-7 / 20)                      # so much softer under a voice
MUSIC, VOICES = .20, 1.0                    # the music stays in the background, also while nobody speaks (user, 2026-12-31)
BEGIN = 5.0                                 # seconds in which it comes in at the start of the film

# ------------------------------------------------------------------ instruments: all soft, nothing shrill
SHAPES = {  # overtone: (loudness, seconds until it has died away to a third)
    "box": {1: (1, .55), 2: (.22, .30), 5.4: (.05, .05)},                  # music box
    "glock": {1: (1, .40), 2.76: (.14, .08)},
    "marimba": {1: (1, .24), 3.9: (.22, .05)},
    "pluck": {1: (1, .30), 2: (.45, .19), 3: (.22, .12), 4: (.10, .08), 5: (.05, .05)},          # plucked strings
    "bass": {1: (1, .36), 2: (.28, .18), 3: (.08, .08)},
}
LOUD = dict(box=.30, glock=.17, marimba=.36, pluck=.22, bass=.42, flute=.13, shaker=.05)
PAN = dict(box=-.15, glock=.30, marimba=.20, pluck=-.35, bass=0, flute=.10, shaker=.40)
SOUNDS = {}
REAL = kit.HERE.parents[1] / "episodes/001-gdzie-jest-moja-marchewka/work/audio/music-instruments"
# computed instrument -> real ones: (folder, which files, how many notes higher, how much of it, seconds until it is damped)
PLAYED_BY = {
    "box": (("harp", "_v2_", 0, .85, 2.4), ("glock", "_soft_", 0, .42, 2.0)),          # harp and a soft glockenspiel together: a music box, but warm
    "glock": (("glock", "_soft_", 0, .75, 1.6), ("harp", "_v2_", 0, .45, 1.8)),
    "marimba": (("marimba", "_med_", 0, 1.0, 2.0),),
    "pluck": (("harp", "_v2_", 0, 1.0, 1.4),),
    "bass": (("bass", "_v1_", 0, 1.0, 2.2),),
    "flute": (("flute", "_v1_", 0, 1.0, 0),),
    "shaker": (("shaker", "HighFaster", 0, 1.0, .12),),
}
OCTAVE = 12                                 # the files are named an octave too low
LETTER = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)


def pitch(x, note):
    """How many cents a recording is beside its note: where do its overtones ring loudest?"""
    f0, y = 440 * 2 ** ((note - 69) / 12), x[int(.05 * RATE):int(1.05 * RATE)]
    size = 1 << 18
    s, f = np.abs(np.fft.rfft(y * np.hanning(len(y)), size)), np.fft.rfftfreq(size, 1 / RATE)
    s = s / s.max()
    cents = np.arange(-45, 46)
    return int(cents[np.argmax(sum(np.interp(f0 * k * 2 ** (cents / 1200), f, s) for k in (1, 2, 3)))])


def recordings(folder, which):
    """{note: stereo sound}, tuned, without the silence before it."""
    key = folder, which
    if key not in SOUNDS:
        SOUNDS[key] = got = {}
        for i, f in enumerate(sorted((REAL / folder).glob(f"*{which}*.wav"))):
            raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-t", "4", "-ac", "2", "-ar", str(RATE), "-f", "f32le", "-"], stdout=subprocess.PIPE, check=True).stdout
            x = np.frombuffer(raw, "<f4").reshape(-1, 2).T.astype(float)
            on = np.abs(x).max(0)
            x = x[:, max(0, np.argmax(on > .06 * on.max()) - RATE // 400):]
            name = re.search(r"_([A-G])(#?)(\d)_", f.name)
            if not name:
                got[i] = x
                continue
            note = LETTER[name[1]] + len(name[2]) + 12 * (int(name[3]) + 1) + OCTAVE
            off = pitch(x.mean(0), note)
            got[note + off / 100] = x
    return SOUNDS[key]


def loudest(x):
    return np.sqrt(np.convolve((x ** 2).mean(0), np.ones(RATE // 10) / (RATE // 10), "same").max())


def real(kind, note, long):
    """The same note, as loud as the computed one, but played by real instruments. Stereo, or None."""
    if not REAL.exists():
        return None
    key = "real", kind, note, round(long, 2)
    if key not in SOUNDS:
        out = np.zeros((2, 1))
        for folder, which, up, much, damp in PLAYED_BY[kind]:
            got = recordings(folder, which)
            if kind == "shaker":
                x = got[sorted(got)[note % len(got)]]
            else:
                n = min(got, key=lambda q: abs(q - note - up))
                faster = 2 ** ((note + up - n) / 12)
                x = got[n]
                at = np.arange(0, x.shape[1] - 2, faster)
                x = np.stack([np.interp(at, np.arange(x.shape[1]), c) for c in x])
            t = np.arange(x.shape[1]) / RATE
            if kind == "flute":                 # as long as the note, then she takes a breath
                x = x * np.clip((long + .06 - t) / .10, 0, 1) * np.minimum(1, t / .03)
            else:
                x = x * np.exp(-np.maximum(0, t - max(long, .25)) / (damp / 2)) * np.clip((t[-1] - t) / .2, 0, 1)
            x = x[:, :int(3.2 * RATE)] * much / loudest(x)
            if x.shape[1] > out.shape[1]:
                out = np.pad(out, ((0, 0), (0, x.shape[1] - out.shape[1])))
            out[:, :x.shape[1]] += x
        SOUNDS[key] = out * loudest(np.stack([sound(kind, note, long)] * 2)) / loudest(out)
    return SOUNDS[key]


def sound(kind, note, long):
    key = kind, note, round(long, 2)
    if key not in SOUNDS:
        f = 440 * 2 ** ((note - 69) / 12)
        if kind == "shaker":
            t = np.arange(int(.09 * RATE)) / RATE
            x = np.convolve(np.random.default_rng(note).standard_normal(len(t)), np.ones(5) / 5, "same") * np.sin(np.pi * t / t[-1]) ** 2
        elif kind == "flute":
            t = np.arange(int((long + .12) * RATE)) / RATE
            wave_ = 2 * np.pi * f * t + .035 * f / 440 * np.sin(2 * np.pi * 5 * t) * np.minimum(1, t / .4) * 6
            x = (np.sin(wave_) + .12 * np.sin(2 * wave_)) * np.minimum(1, t / .05) * np.minimum(1, (t[-1] - t) / .12)
        else:
            t = np.arange(int(2.2 * RATE)) / RATE
            x = sum(a * np.sin(2 * np.pi * f * n * t) * np.exp(-t / (d * (440 / f) ** .3)) for n, (a, d) in SHAPES[kind].items())
            x = x * np.minimum(1, t / .004) * np.minimum(1, (t[-1] - t) / .1)
        SOUNDS[key] = x * LOUD[kind]
    return SOUNDS[key]


class Band:
    def __init__(self, seconds):
        self.out = np.zeros((2, int((seconds + 4) * RATE)))
        self.hands = np.random.default_rng(12)          # nobody plays like a machine: a little early or late, a little louder or softer

    def play(self, kind, note, at, long=.5, loud=1.0):
        x = real(kind, note, long)
        if x is not None:
            late, touch = self.hands.normal(0, .006), 1 + self.hands.normal(0, .07)
            n = max(0, int((at + np.clip(late, -.012, .012) - (.03 if kind == "flute" else 0)) * RATE))
            x = x[:, :self.out.shape[1] - n] * loud * np.clip(touch, .85, 1.15)
            p = PAN[kind]
            self.out[0, n:n + x.shape[1]] += x[0] * min(1, 1 - p)
            self.out[1, n:n + x.shape[1]] += x[1] * min(1, 1 + p)
            return
        x, n = sound(kind, note, long), int(at * RATE)
        x = x[:self.out.shape[1] - n]
        p = (PAN[kind] + 1) * math.pi / 4
        self.out[0, n:n + len(x)] += x * loud * math.cos(p) * 1.414
        self.out[1, n:n + len(x)] += x * loud * math.sin(p) * 1.414


# ------------------------------------------------------------------ the tune, own work. (note, beats), None: rest
C, D, E, F, G, A, B = 60, 62, 64, 65, 67, 69, 71
CHORDS = {"C": (48, (55, 60, 64)), "F": (41, (57, 60, 65)), "G": (43, (55, 59, 62)), "Am": (45, (57, 60, 64)), "Dm": (50, (57, 62, 65))}

THEME = ("C F G C C F G C".split(), [
    [(G, 1), (E + 12, 1), (D + 12, .5), (C + 12, .5), (G, 1)],
    [(A, 1), (C + 12, .5), (A, .5), (F + 12, 1), (E + 12, 1)],
    [(D + 12, 1), (B, .5), (D + 12, .5), (G + 12, 1), (F + 12, 1)],
    [(E + 12, 1.5), (D + 12, .5), (E + 12, 2)],
    [(G, 1), (E + 12, 1), (D + 12, .5), (C + 12, .5), (G, 1)],
    [(A, 1), (C + 12, .5), (A, .5), (F + 12, 1), (A + 12, 1)],
    [(G + 12, 1), (F + 12, .5), (D + 12, .5), (B, 1), (D + 12, 1)],
    [(C + 12, 1.5), (G, .5), (C + 12, 2)]])
WALK = ("C C F G Am F G C".split(), [
    [(C + 12, .5), (None, .5), (E + 12, .5), (None, .5), (G + 12, .5), (E + 12, .5), (C + 12, 1)],
    [(D + 12, .5), (None, .5), (E + 12, .5), (None, .5), (C + 12, 1), (G, 1)],
    [(A, .5), (None, .5), (C + 12, .5), (None, .5), (F + 12, .5), (E + 12, .5), (C + 12, 1)],
    [(D + 12, .5), (E + 12, .5), (D + 12, .5), (B, .5), (G, 1), (None, 1)],
    [(C + 12, .5), (None, .5), (E + 12, .5), (None, .5), (A + 12, .5), (G + 12, .5), (E + 12, 1)],
    [(F + 12, .5), (None, .5), (A + 12, .5), (F + 12, .5), (C + 12, 1), (A, 1)],
    [(B, .5), (C + 12, .5), (D + 12, .5), (E + 12, .5), (F + 12, .5), (D + 12, .5), (B, 1)],
    [(C + 12, .5), (None, .5), (G, .5), (None, .5), (C + 12, 1), (None, 1)]])
SLEEP = ("C F C G".split(), [
    [(E + 12, 2), (G, 2)], [(A, 2), (C + 12, 2)], [(G, 2), (E + 12, 2)], [(D + 12, 3), (None, 1)]])
WONDER = ("C Am F G".split(), [
    [(G, 1), (None, 1), (C + 12, 1), (None, 1)], [(A, 1), (None, 1), (E + 12, 1), (None, 1)],
    [(A, 1), (None, .5), (C + 12, .5), (D + 12, 1), (None, 1)], [(B, .5), (None, .5), (D + 12, 1), (G + 12, 1), (None, 1)]])

# mood: beats per minute, tune, who plays it, what goes along with it, how loud
MOODS = {
    "theme": (92, THEME, "box", ("low",), .75),          # the film opens with it: only the tune and one low note a bar
    "sleep": (66, SLEEP, "box", (), 1.25),
    "morning": (92, THEME, "glock", ("bass", "roll"), .80),
    "wonder": (84, WONDER, "marimba", ("low",), 1.15),
    "walk": (112, WALK, "marimba", ("bass", "hop", "shaker"), .62),
    "think": (100, WONDER, "box", ("tick",), .85),
    "still": (60, None, None, (), 0),
    "joy": (116, THEME, "flute", ("bass", "hop", "shaker", "glock"), .85),
    "end": (84, THEME, "box", ("bass", "roll", "close"), .85),
}


def section(band, begin, end, mood, begun):
    bpm, tune, lead, along, loud = MOODS[mood]
    if not tune:
        return 0
    bars = max(1, round((end - begin) * bpm / 240))
    beat = (end - begin) / bars / 4
    chords, lines = tune
    for i in range(bars):
        j, t = (begun + i) % len(lines), begin + 4 * i * beat
        last = "close" in along and i == bars - 1
        low, chord = CHORDS["C" if last else chords[j]]
        if last:                                    # the last chord, spread out softly
            for n, note in enumerate((48, 55, 60, 64, 67, 72, 76)):
                band.play("box", note, t + .11 * n, loud=loud * .8)
            continue
        q = 0.0
        for note, long in lines[j]:
            if note is not None:
                band.play(lead, note, t + q * beat, long * beat * .92, loud)
                if "glock" in along and q % 1 == 0:
                    band.play("glock", note + 12 if note < 74 else note, t + q * beat, loud=loud * .55)
            q += long
        if "bass" in along:
            band.play("bass", low, t, loud=loud)
            band.play("bass", low + 7 if low < 48 else low - 5, t + 2 * beat, loud=loud * .85)
        if "low" in along:
            band.play("bass", low, t, loud=loud * .8)
        if "hop" in along:                          # um-pah
            for q in (1, 3):
                for n, note in enumerate(chord):
                    band.play("pluck", note, t + q * beat + .012 * n, loud=loud * .7)
        if "roll" in along:
            for q, note in enumerate((chord[0], chord[1], chord[2], chord[1]) * 2):
                band.play("pluck", note, t + q * beat / 2, loud=loud * .5)
        if "tick" in along:
            for q in (0, 1, 2, 3):
                band.play("marimba", chord[q % 2], t + q * beat, loud=loud * .5)
        if "shaker" in along:
            for q in range(4):
                band.play("shaker", q % 2, t + (q + .5) * beat, loud=loud)
    return begun + bars


def room(x, sec=1.5, much=.30):
    """A small wooden hall: first the walls answer, then a soft tail in which the high notes die away sooner than the low ones."""
    n = int(sec * RATE)
    size = 1 << (x.shape[1] + n).bit_length()
    f = np.maximum(np.fft.rfftfreq(size, 1 / RATE), 1)
    t = np.arange(n) / RATE
    out = x.copy()
    for side in (0, 1):
        r = np.random.default_rng(70 + side)
        noise = np.fft.rfft(r.standard_normal(n))
        g = np.fft.rfftfreq(n, 1 / RATE)
        tail = sum(np.fft.irfft(noise * ((g >= lo) & (g < hi)), n) * np.exp(-6.9 * t / long) for lo, hi, long in ((150, 700, 1.3), (700, 2500, 1.0), (2500, 6500, .55)))
        tail *= np.clip((t - .018) / .02, 0, 1)
        tail /= np.sqrt((tail ** 2).sum())
        for at in r.uniform(.009, .045, 7):          # the walls
            tail[int(at * RATE)] += .16 * r.choice((-1, 1))
        wet = np.fft.irfft(np.fft.rfft(.8 * x[side] + .2 * x[1 - side], size) * np.fft.rfft(tail, size), size)[:x.shape[1]]
        out[side] += much * wet
        out[side] = np.fft.irfft(np.fft.rfft(out[side], size) / (1 + (45 / f) ** 4) / (1 + (f / 9000) ** 2), size)[:x.shape[1]]          # warm, no hiss
    return out


def wind(seconds, spans):
    """Very soft snow wind while we are outside. spans: [(from, to)]"""
    n = int(seconds * RATE)
    f = np.fft.rfftfreq(n, 1 / RATE)
    x = np.fft.irfft(np.fft.rfft(np.random.default_rng(3).standard_normal(n)) * np.exp(-((f - 320) / 220) ** 2), n)
    x /= np.sqrt((x ** 2).mean())
    t = np.arange(n) / RATE
    on = sum(np.clip(np.minimum(t - a + .3, b - t) / 1.5, 0, 1) for a, b in spans)
    return .007 * x * on * (1 + .4 * np.sin(2 * np.pi * t / 5.3))


def softer(seconds, spoken):
    """How loud the music may be at every moment: already soft when a voice begins, back slowly afterwards."""
    step = .01
    v = np.ones(int(seconds / step) + 2)
    for a, b in spoken:
        v[max(0, int((a - .25) / step)):int((b + .15) / step)] = DUCK
    w = np.hanning(61)
    v = np.convolve(np.pad(v, 30, mode="edge"), w / w.sum(), "valid")
    return np.interp(np.arange(int(seconds * RATE)) / RATE, np.arange(len(v)) * step, v)


GROUPS = dict(schritte=("step", "tup"), treppe=("stair",), boing=("spring", "bounce", "hop", "nose"), decke=("pull", "cloth"), blasen=("pop", "burst"),
              schnarchen=("snore",), tropfen=("drip",))          # everything else: rest


def even(x, above=-24, much=.65, louder=3):
    """Voices and noises closer together: what is louder than `above` dB is turned down softly, then all of it a little up. Nobody gets a fright.
    Returns how much every moment is turned up or down."""
    n = RATE // 100
    p = (x[:, :x.shape[1] // n * n] ** 2).mean(0).reshape(-1, n).mean(1)
    w = np.hanning(31)
    level = 10 * np.log10(np.convolve(p, w / w.sum(), "same") + 1e-9)
    gain = np.convolve(np.pad(-much * np.maximum(0, level - above), 7, mode="edge"), np.ones(15) / 15, "valid") + louder
    return 10 ** (np.interp(np.arange(x.shape[1]) / n, np.arange(len(gain)) + .5, gain) / 20)


def gently(size, spoken, pause=2.5, less=3, sec=1.2):
    """After a long quiet stretch a voice begins `less` dB softer and is back to normal within `sec` seconds: no fright."""
    t, last = np.arange(size) / RATE, -pause
    gain = np.zeros(size)
    for a, b in sorted(spoken):
        if a - last >= pause:
            gain -= less * np.clip((t - a + .3) / .2, 0, 1) * np.clip(1 - (t - a - .5) / (sec - .5), 0, 1)
        last = max(last, b)
    return 10 ** (gain / 20)


def heard(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"], stdout=subprocess.PIPE, check=True).stdout
    return np.frombuffer(raw, "<f4").astype(float)


def tracks(ep, voice, scenes, size, quality):
    """{group: its sound for the whole film}, {group: seconds at which it begins}: the same recordings at the same places as in the film."""
    out, begins, files = {}, {}, {}
    for s in ep.info["scenes"]:
        sc = ep.scene(s["folder"], voice)
        plan = json.loads((sc.build / f"plan.{voice}.json").read_text(encoding="utf8"))
        who = {q["name"]: "tuli" if q["who"] == "PYSIO" else "oma" for q in script.lines(sc.dir / "script.md")}
        at, end = scenes[s["folder"][:2]]
        for f, x in sc.recordings(plan, kit.QUALITY[quality]["every"]):
            kind = re.match(r"fx-([a-z]+)", f.name)
            group = next((g for g, kinds in GROUPS.items() if kind[1] in kinds), "rest") if kind else who[f.name.split(".")[0]]
            if f not in files:
                files[f] = heard(f)
            n = int(round((at + x) * RATE))
            y = files[f][:max(0, min(int(end * RATE), size) - n)]
            out.setdefault(group, np.zeros(size))[n:n + len(y)] += y
            begins.setdefault(group, []).append(round(at + x, 2))
    return out, {g: sorted(b) for g, b in begins.items()}


def timeline(ep, voice, quality):
    """{(scene, part): second in the film}, [(from, to)] of all spoken lines, [(from, to)] outside, length."""
    at, parts, spoken, scenes = 0.0, {}, [], {}
    for s in ep.info["scenes"]:
        sc = ep.scene(s["folder"], voice)
        plan = json.loads((sc.build / f"plan.{voice}.json").read_text(encoding="utf8"))
        t = at
        for name, p in plan["parts"].items():
            parts[s["folder"][:2], name] = t
            t += sc.lasts(p, kit.QUALITY[quality]["every"])
        for f, x in sc.recordings(plan, kit.QUALITY[quality]["every"]):
            if not f.name.startswith("fx-"):
                for a, b in speech.stretches(f, .7)[0]:          # in a long pause the music comes back
                    spoken.append((at + x + a, at + x + b))
        scenes[s["folder"][:2]] = (at, t)
        at = t - s.get("dissolve", 0)
    return parts, spoken, scenes, t


def apart(said, heard, most=.001):
    """How much two sounds differ (0 = the same). Joining clips moves their sound by fractions of a millisecond.
    Nobody hears that, so in every second up to `most` seconds are forgiven."""
    k, wrong = int(most * RATE), 0
    for i in range(k, len(heard) - RATE - k, RATE):
        x = heard[i:i + RATE]
        wrong += min(((said[i + s:i + s + RATE] - x) ** 2).sum() for s in range(-k, k + 1))
    return float(np.sqrt(wrong / (heard ** 2).sum()))


def main(voice, episode="001", quality="rough"):
    ep = kit.Episode(episode)
    fine = quality == "fine"
    film = ep.dir / (f"film.{voice}.mp4" if fine else f"film.preview.{voice}.mp4")
    join = f"kit.py film {'' if fine else '--preview '}--voice {voice}"
    parts, spoken, scenes, planned = timeline(ep, voice, quality)
    seconds = kit.Episode.probe(film)[0]
    if abs(planned - seconds) > .15:
        raise SystemExit(f"the film lasts {seconds:.2f} s, the scenes {planned:.2f} s: join it again first ({join})")
    cues = [(parts[s, p] + x, mood) for s, p, x, mood in ep.info["music"]] + [(seconds, None)]
    work = ep.dir / "work"
    work.mkdir(exist_ok=True)
    # the played music is kept: if only voices, sounds or levels have changed, nobody has to play it again
    sign = hashlib.sha1(json.dumps([pathlib.Path(__file__).read_text(encoding="utf8"), cues, seconds]).encode()).hexdigest()
    kept = work / f"stems-band-{voice}-{quality}.npz"
    played = np.load(str(kept)) if kept.exists() else None
    if played is not None and str(played["sign"]) == sign:
        played = played["music"].astype(float)
    else:
        band, n = Band(seconds), {}
        for (a, mood), (b, _) in zip(cues, cues[1:]):
            n[mood] = section(band, a, b - (.9 if mood == "end" else 0), mood, 0 if mood in ("joy", "end") else n.get(mood, 0))
            print(f"{int(a // 60)}:{a % 60:04.1f}  {mood}")
        played = room(band.out)
        np.savez(str(kept), sign=sign, music=played.astype("f4"))
    size = int(seconds * RATE)
    music = played[:, :size] * softer(seconds, spoken) * MUSIC + wind(seconds, [scenes[s] for s in ep.info.get("outside", [])])
    music *= np.clip(.25 + .75 * np.arange(size) / RATE / BEGIN, 0, 1)
    music *= np.minimum(1, (seconds - np.arange(size) / RATE) / 1.2)
    single, begins = tracks(ep, voice, scenes, size, quality)
    said = sum(single.values())
    film_sound = np.pad(heard(film), (0, size))[:size]          # it must be the same as in the film, else picture and sound have come apart
    rest = apart(said, film_sound)
    if rest > .40:                              # a few per cent are the coding of the film's sound; 10 ms apart would be over 100
        raise SystemExit(f"the sound of the film differs from the recordings ({100 * rest:.0f} %): join it again first ({join})")
    gain = VOICES * even(said[None]) * gently(size, spoken)
    level = lambda g: 10 ** (ep.info.get("levels", {}).get(g, 0) / 20)
    single = {g: x * gain * level(g) for g, x in single.items()}
    music *= level("musik")
    said = np.stack([sum(single.values())] * 2)
    both = music + said
    top = np.abs(both).max()
    both *= min(1, .70 / top)                       # never near the limit
    for name, y in (("music", music), ("voices", said), ("mix", both)):
        with wave.open(str(work / f"trial-{name}.wav"), "wb") as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(RATE)
            w.writeframes((np.clip(y, -1, 1).T * 32767).astype("<i2").tobytes())
    np.savez_compressed(str(work / "stems.npz"), **{g: (np.clip(x, -1, 1) * 32767).astype("<i2") for g, x in dict(musik=music, **{g: x[None] for g, x in single.items()}).items()})          # for review_page.py
    (work / "stems.json").write_text(json.dumps(dict(seconds=round(seconds, 3), heard=begins, scenes=[{"name": s["title"], "from": round(scenes[s["folder"][:2]][0], 2), "to": round(scenes[s["folder"][:2]][1], 2)} for s in ep.info["scenes"]]), ensure_ascii=False), encoding="utf8")
    (work / "trial-spoken.json").write_text(json.dumps(spoken), encoding="utf8")
    out = film.with_name(film.stem + ".musik.mp4")
    guard.run(["ffmpeg", "-v", "error", "-y", "-i", str(film), "-i", str(work / "trial-mix.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy", *kit.AAC, "-movflags", "+faststart", str(out)], guard.LIGHT, check=True)
    print(f"ok {out}  {seconds:.1f} s, loudest point {20 * math.log10(min(top, .70)):.1f} dB")


if __name__ == "__main__":
    main(*[a for a in sys.argv[1:] if a != "--fine"], quality="fine" if "--fine" in sys.argv else "rough")
