"""When his mouth makes which sound: from the recording if there is one, else from a guess.

Used by scene.py:      TALK += speech.line(__file__, "04-1", 19.50, "nase")
Used by kit.py voice:  listen(recording, text, lang) -> [(from, to, sound), ...], written next to the recording as <line>.json

sounds: a e i o u and m (lips closed, "Hm").
mouth: how wide and how high it is open, a hundred times a second, measured in the recording (class Curve).
"""
import bisect
import json
import os
import pathlib
import re
import subprocess

VOICE = os.environ.get("PYSIO_VOICE", "")               # "pl", "de" ... or empty: no recording, use the guess

SOUNDS = {"a": "a", "ą": "o", "ä": "e", "e": "e", "ę": "e", "i": "i", "y": "i", "o": "o", "ó": "u", "ö": "o", "u": "u", "ü": "u"}
PAIRS = {"de": {"ie": "i", "ei": "a", "ai": "a", "au": "a", "eu": "o", "äu": "o", "aa": "a", "ee": "e", "oo": "o"},
         "en": {"ee": "i", "ea": "i", "oo": "u", "ou": "a", "ai": "e", "ay": "e", "oa": "o"}, "pl": {}}


def scene_folder(file):
    return pathlib.Path(file).resolve().parent


CUES = {}                                              # line of the script -> (part whose clock counts, second)


def narrator(name, clock, start):
    """The narrator speaks: nothing moves, but the recording is laid in here."""
    CUES[name] = (clock, start)


def effect(name, clock, *starts):
    """A sound that is not speech, "fx-<kind>-<nr>": heard if there is a recording of this name, see trial_sounds.py. Several starts: heard every time."""
    CUES[name] = (clock, starts[0] if len(starts) == 1 else list(starts))


def guessed(file, name, long=.21, pause=.40):
    """Sounds of the Polish line in script.md, as long as nobody has spoken it."""
    import script
    rows, t = [], 0.0
    for sounds in syllables(next(q["text"] for q in script.lines(scene_folder(file) / "script.md") if q["name"] == name and q["lang"] == "pl"), "pl"):
        for s in sounds:
            rows.append((round(t, 3), round(t + long - .03, 3), s))
            t += long
        t += pause
    return rows


def line(file, name, start, clock=None):
    """Sounds of one line of the script, starting at `start` seconds on the clock of part `clock` (None: the first part)."""
    CUES[name] = (clock, start)
    rows, more = guessed(file, name), []
    if VOICE:
        f = scene_folder(file) / "voice" / VOICE / f"{name}.json"
        if f.exists():
            d = json.loads(f.read_text(encoding="utf8"))
            rows = d["sounds"]
            if d.get("mouth"):
                more = [(start, start + len(d["mouth"]) * STEP, Curve(start, d["mouth"]))]
    return more + [(start + a, start + b, v) for a, b, v in rows]


# ------------------------------------------------------------------ the mouth, measured
STEP = .01
LEAD = .035                                             # lips move a little before one hears them
WIDTH_HEIGHT = {"a": (24, 25), "e": (26, 17), "i": (27, 11), "o": (17, 21), "u": (12, 14)}          # half width and height of the open mouth, per vowel
LIPS = set("mbp")                                       # nobody can say these with an open mouth


class Curve:
    """The mouth during one line: rows of (half width, half height) every STEP seconds, None where he is silent for a moment."""

    def __init__(self, start, rows):
        self.start, self.rows = start, rows

    def at(self, t):
        i = int((t - self.start + LEAD) / STEP)
        return self.rows[i] if 0 <= i < len(self.rows) else None


def opening(path):
    """How far the mouth is open, 0 to 1, every STEP seconds. It hears only the band in which an open mouth is loud: "m" and "n" hum below it, "s" hisses above."""
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], stdout=subprocess.PIPE, check=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    hop, win = int(16000 * STEP), 400
    n = -(-len(x) // hop)
    x = np.pad(x, (win // 2, win + hop))
    pic = np.abs(np.fft.rfft(np.stack([x[i * hop:i * hop + win] for i in range(n)]) * np.hanning(win), axis=1))
    f = np.fft.rfftfreq(win, 1 / 16000)
    band = np.sqrt((pic[:, (f > 400) & (f < 3200)] ** 2).sum(1)) + 1e-9
    db = 20 * np.log10(band / max(np.percentile(band[band > .05 * band.max()], 90), 1e-6))
    k = np.exp(-(np.arange(-4, 5) / 1.7) ** 2 / 2)
    return np.convolve(np.clip((db + 24) / 19, 0, 1), k / k.sum(), "same")


# half width and height for every sound hear_letters.py finds; None: as open as what comes next. m and p: lips closed
SHAPE = {**WIDTH_HEIGHT, "n": (23, 9), "l": (23, 11), "r": (21, 10), "t": (23, 8), "S": (25, 6), "C": (15, 8), "f": (22, 6), "h": None, "m": (22, 0), "p": (22, 0)}


def smooth(v, much):
    import numpy as np
    n = round(3 * much)
    k = np.exp(-(np.arange(-n, n + 1) / much) ** 2 / 2)
    return np.convolve(np.pad(v, n, mode="edge"), k / k.sum(), "valid")


def by_sounds(path, phones):
    """(sounds, mouth) from the exact times of all sounds: the shape comes from the sound, how far it opens from the loudness."""
    import numpy as np
    up = opening(path)
    n = len(up)
    size, rows, closed, talk = np.full((n, 2), np.nan), [], [], np.zeros(n, bool)
    for k, (s, a, b) in enumerate(phones):
        i, j = round(a / STEP), min(n, round(b / STEP))
        if s == "_":                                       # he gasps: nothing of the text, but one hears it for more than a tenth of a second
            edge = np.flatnonzero(np.diff(np.concatenate([[0], up[i:j] > .25, [0]])))
            c, d = max(zip(edge[::2], edge[1::2]), key=lambda r: r[1] - r[0], default=(0, 0))
            if d - c < 12:
                continue
            i, j, s = i + c, i + d, "o"
        talk[i:j] = True
        if s in "mp":
            while j - i > 4 and up[j - 1] > .45:           # already the vowel: there the lips are open
                j -= 1
            while j - i > 4 and up[i] > .45:
                i += 1
            closed.append((i, j if s == "m" else min(j, i + 7)))          # "p" pops after a short stop
        if SHAPE[s]:
            size[i:j] = SHAPE[s]
        if s in "aeiou" or (s == "m" and b - a > .24 and all(q[0] == "_" for q in phones[max(0, k - 1):k] + phones[k + 1:k + 2])):
            rows.append((a, round(max(a + .05, b - .03), 3), s))
    known = np.where(~np.isnan(size[:, 0]))[0]
    if not len(known):
        return rows, []
    nxt = known[np.minimum(np.searchsorted(known, np.arange(n)), len(known) - 1)]
    size = np.where(np.isnan(size), size[nxt], size)
    w, h = smooth(size[:, 0], 3.0), smooth(size[:, 1], 2.0)
    for i, j in closed:                                    # shut all through the hum, at least 50 ms: at 60 pictures a second one sees it
        m, half = (i + j) / 2, max(2.5, (j - i) / 2 - 1)
        q = np.arange(max(0, int(m - half) - 4), min(n, int(m + half) + 6))
        h[q] *= np.clip((np.abs(q + .5 - m) - half) / 3, 0, 1)
    o = smooth(up, 1.2)
    # inside a word the mouth never falls shut only because a sound is soft; outside it follows what one hears
    o = np.maximum(o, .45 * smooth(talk.astype(float), 1.5))
    out = [[round(float(a * (.80 + .20 * c)), 1), round(float(b * c ** .7), 1)] for a, b, c in zip(w, h, o)]
    i = 0
    while i < n:                                            # silent for longer than a quarter of a second: there his own face comes back
        j = i
        while j < n and not talk[j]:
            j += 1
        if j - i > 25:
            for q in range(i + (4 if i else 0), j - (4 if j < n else 0)):
                out[q] = None
        i = j + 1
    return rows, out


def measured(path, align, lang):
    """(sounds, mouth) from a recording and the times of its letters. The times of the words are good, inside a word they are only a guess
    that also counts the full stops: the letters are laid over the stretch in which one really hears the word."""
    import numpy as np
    up = opening(path)
    ch, t0 = align["characters"], align["character_start_times_seconds"]
    text = "".join(c if len(c) == 1 else " " for c in ch)
    words = [m.span() for m in re.finditer(r"[^\W\d_]+", text)]
    size = np.full((len(up), 2), np.nan)
    rows, closed = [], []
    for k, (a, b) in enumerate(words):
        i, j = int(t0[a] / STEP), min(len(up), int((t0[words[k + 1][0]] if k + 1 < len(words) else len(up) * STEP) / STEP))
        heard = np.where(up[i:j] > .08)[0]
        word = text[a:b].lower()
        if re.fullmatch(r"h?m+", word):
            size[i:j] = 0
            rows.append((round(i * STEP, 3), round(j * STEP - .03, 3), "m"))
            continue
        if not len(heard):
            continue
        # the word ends where one hears nothing for a tenth of a second
        gaps = np.where(np.diff(heard) > 12)[0]
        i, j = i + heard[0], i + (heard[gaps[0]] if len(gaps) and heard[gaps[0]] > 8 else heard[-1]) + 1
        weight = [1.8 if c in SOUNDS else .8 for c in word]
        edge = i + (j - i) * np.concatenate([[0], np.cumsum(weight)]) / sum(weight)
        got = [q for p in syllables(word, lang) for q in p]
        # which letters belong to which vowel: runs of vowels, as many as there are sounds
        spots = [q for q in range(len(word)) if word[q] in SOUNDS]
        spots = [spots[round(q * len(spots) / len(got))] for q in range(len(got))] if got and spots else []
        for q, (spot, v) in enumerate(zip(spots, got)):
            u, w = int(edge[spot]), int(edge[spots[q + 1]] if q + 1 < len(spots) else j)
            size[i if q == 0 else u:w] = WIDTH_HEIGHT[v]
            rows.append((round(u * STEP, 3), round(max(u + 5, w - 3) * STEP, 3), v))
        for q, c in enumerate(word):
            if c in LIPS and not (c == "p" and word[q + 1:q + 2] in ("f", "h")):
                m = int((edge[q] + edge[q + 1]) / 2)
                lo, hi = max(i, m - 8), min(j, m + 9)
                if hi > lo:
                    closed.append(lo + int(np.argmin(up[lo:hi])))
    # shapes flow into each other
    known = np.where(~np.isnan(size[:, 0]))[0]
    if not len(known):
        return rows, []
    k = np.exp(-(np.arange(-7, 8) / 2.6) ** 2 / 2)
    k /= k.sum()
    shape = np.stack([np.convolve(np.pad(np.interp(np.arange(len(up)), known, size[known, c]), 7, mode="edge"), k, "valid") for c in (0, 1)], 1)
    for m in closed:
        q = np.arange(max(0, m - 7), min(len(up), m + 8))
        up[q] *= np.clip((np.abs(q - m) - 1.5) / 4, 0, 1)
    out, quiet = [], 0
    for (w, h), o in zip(shape, up):
        out.append([round(float(w * (.78 + .22 * o)), 1), round(float(h * o ** .85), 1)])
    # silent for longer than a quarter of a second: that is a pause, there his own face comes back
    loud = [n for n, (_, h) in enumerate(out) if h >= SHUT] + [n for n in range(len(out)) if any(a <= n * STEP < b for a, b, v in rows if v == "m")]
    loud = sorted(set(loud))
    for n in range(len(out)):
        q = bisect.bisect_left(loud, n)
        before, after = (loud[q - 1] if q else -99), (loud[q] if q < len(loud) else len(out) + 99)
        if before != n != after and after - before > 25 and n - before > 3 and after - n > 3:
            out[n] = None
    return rows, out


SHUT = 3.0                                              # flatter than this the lips are closed


# ------------------------------------------------------------------ text -> syllables
def syllables(text, lang):
    """Text -> pieces between pauses, each a list of sounds."""
    pieces = []
    for piece in re.split(r"\.\.\.|…|[.,!?;:–—]+", text.lower()):
        sounds = []
        for word in re.findall(r"[^\W\d_]+", piece):
            if re.fullmatch(r"h?m+", word):
                sounds.append("m")
                continue
            i = 0
            while i < len(word):
                two = word[i:i + 2]
                if two in PAIRS.get(lang, {}):
                    sounds.append(PAIRS[lang][two])
                    i += 2
                    continue
                c = word[i]
                if c in SOUNDS:
                    soft = lang == "pl" and c == "i" and i + 1 < len(word) and word[i + 1] in SOUNDS          # "nie": the i only softens
                    silent = lang == "en" and c == "e" and i == len(word) - 1 and len(sounds) > 0
                    if not soft and not silent:
                        sounds.append(SOUNDS[c])
                i += 1
        if sounds:
            pieces.append(sounds)
    return pieces


def spread(pieces, spans):
    """Lays the pieces of the text over the stretches in which somebody speaks."""
    if len(pieces) != len(spans):                       # pauses do not match the commas: one long text over all stretches
        total = sum(b - a for a, b in spans)
        flat = [s for p in pieces for s in p]
        cuts, done, out = [], 0.0, []
        for a, b in spans:
            cuts.append((a, b, done / total, (done + b - a) / total))
            done += b - a
        for a, b, k0, k1 in cuts:
            out.append(flat[round(k0 * len(flat)):round(k1 * len(flat))])
        pieces = out
    rows = []
    for sounds, (a, b) in zip(pieces, spans):
        if not sounds:
            continue
        step = (b - a) / len(sounds)
        rows += [(round(a + i * step, 3), round(a + (i + 1) * step - min(.04, step * .15), 3), s) for i, s in enumerate(sounds)]
    return rows


# ------------------------------------------------------------------ recording -> stretches of speech
def loudness(path, step=.01):
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], stdout=subprocess.PIPE, check=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    n = int(16000 * step)
    x = x[:len(x) // n * n].reshape(-1, n)
    return np.sqrt((x ** 2).mean(1) + 1e-12), step


def stretches(path, pause=.16):
    import numpy as np
    v, step = loudness(path)
    v = np.convolve(v, np.ones(5) / 5, "same")
    on = v > max(.004, .10 * np.percentile(v, 95))
    spans = []
    for i in np.where(on)[0]:
        if spans and (i - spans[-1][1]) * step <= pause:
            spans[-1][1] = i + 1
        else:
            spans.append([i, i + 1])
    return [(a * step, b * step) for a, b in spans if (b - a) * step > .06], len(v) * step


def from_letters(align, lang):
    """ElevenLabs delivers the time of every letter (characters, character_start_times_seconds, character_end_times_seconds)."""
    ch, t0, t1 = align["characters"], align["character_start_times_seconds"], align["character_end_times_seconds"]
    text = "".join(c if len(c) == 1 else " " for c in ch)
    rows = []
    for m in re.finditer(r"[^\W\d_]+", text):
        a, b = m.span()
        got = [s for p in syllables(text[a:b], lang) for s in p]
        if not got:
            continue
        spots = [i for i in range(a, b) if text[i].lower() in SOUNDS] if got != ["m"] else [a]
        spots = spots[:len(got)] if len(spots) >= len(got) else [a + round(k * (b - a) / len(got)) for k in range(len(got))]
        edge = [t0[i] for i in spots] + [t1[b - 1]]
        rows += [(round(x, 3), round(max(x + .05, y - .03), 3), s) for x, y, s in zip(edge, edge[1:], got)]
    return rows


def listen(path, text, lang):
    """All that scene.py needs to know about a recording."""
    path = pathlib.Path(path)
    align = path.with_suffix(".align.json")
    spans, seconds = stretches(path)
    mouth = []
    if align.exists():
        a = json.loads(align.read_text(encoding="utf8"))
        if a.get("phones"):
            (rows, mouth), how = by_sounds(path, a["phones"]), "sounds and loudness"
        else:
            (rows, mouth), how = measured(path, a.get("alignment") or a, lang), "letters and loudness"
    else:
        rows, how = spread(syllables(text, lang), spans), "loudness"
    return dict(text=text, seconds=round(seconds, 3), how=how, sounds=rows, mouth=mouth)
