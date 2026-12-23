"""When his mouth makes which sound: from the recording if there is one, else from a guess.

Used by scene.py:      TALK += speech.line(__file__, "04-1", 19.50, [(0.0, .24, "i"), ...])
Used by kit.py voice:  listen(recording, text, lang) -> [(from, to, sound), ...], written next to the recording as <line>.json

sounds: a e i o u and m (lips closed, "Hm").
"""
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


def line(file, name, start, guess, clock=None):
    """Sounds of one line of the script, starting at `start` seconds on the clock of part `clock` (None: the first part)."""
    CUES[name] = (clock, start)
    rows = guess
    if VOICE:
        f = scene_folder(file) / "voice" / VOICE / f"{name}.json"
        if f.exists():
            rows = json.loads(f.read_text(encoding="utf8"))["sounds"]
    return [(start + a, start + b, v) for a, b, v in rows]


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
    if align.exists():
        a = json.loads(align.read_text(encoding="utf8"))
        rows, how = from_letters(a.get("alignment") or a, lang), "letters"
    else:
        rows, how = spread(syllables(text, lang), spans), "loudness"
    return dict(text=text, seconds=round(seconds, 3), how=how, sounds=rows)
