"""Bought recordings -> one file per line, cut so that every sentence starts when the film needs it.

cut_voices.py de [EPISODE]     reads voices.<lang>.json of the episode, writes scenes/*/voice/<lang>/<line>.wav and <line>.align.json
Then: trial_sounds.py de (sounds), kit.py voice SCENE, kit.py preview SCENE --voice de

One recording holds several lines: they sound like one conversation, and it takes fewer orders.
voices.<lang>.json: {"lines": {"08-1": {"from": "<recording without ending>", "tempo": 1.05, "db": 0, "pieces": [[from, to, at], ...]}}}
A piece may name another recording as its fourth value.
from, to: seconds in the recording. at: where the piece starts in the line (0 = the cue in scene.py). The pauses are ours, no word is cut.
Next to every <recording>.mp3 lies <recording>.words.json: {"words": [{text, start, end}, ...]}, words in [brackets] are directions.
"""
import json
import pathlib
import subprocess
import sys
import wave

import numpy as np

import script

HERE = pathlib.Path(__file__).resolve().parent
RATE = 48000
SPEECH = -17.5                              # how loud every line is while somebody speaks, in dB
TOP = .80
BEFORE, AFTER = .015, .06                   # soft edges of a piece, seconds


def heard(f, tempo=1.0):
    more = ["-af", f"atempo={tempo}"] if tempo != 1 else []
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), *more, "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"], stdout=subprocess.PIPE, check=True).stdout
    return np.frombuffer(raw, "<f4").astype(float)


def speaking(x):
    """Loudness of the parts in which somebody speaks, in dB."""
    n = RATE // 50
    r = np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1) + 1e-12)
    return 20 * np.log10(np.sqrt((r[r > .15 * np.percentile(r, 95)] ** 2).mean()))


def cut(sound, pieces, tempo):
    """pieces: [(from, to, at, recording), ...]"""
    out = np.zeros(round(RATE * max(at + (b - a) / tempo for a, b, at, _ in pieces)) + 1)
    end = 0.0
    for a, b, at, rec in pieces:
        x = sound[rec]
        assert at >= end - 1e-6, f"a piece starts at {at}, the one before it ends at {end:.2f}"
        y = x[round(a / tempo * RATE):round(b / tempo * RATE)].copy()
        n, m = round(BEFORE * RATE), round(AFTER * RATE)
        y[:n] *= np.linspace(0, 1, n) ** 2
        y[-m:] *= np.linspace(1, 0, m) ** 2
        i = round(at * RATE)
        out[i:i + len(y)] += y[:len(out) - i]
        end = at + (b - a) / tempo
    return out


def letters(words, pieces, tempo):
    """When which letter is spoken, on the clock of the line (speech.from_letters reads this)."""
    ch, t0, t1 = [], [], []
    for p, w in ((p, w) for p in pieces for w in words[p[3]]):
        if w["text"].startswith("[") or w["text"].endswith("]") or not p[0] <= (w["start"] + w["end"]) / 2 <= p[1]:
            continue
        a, b = (p[2] + (min(max(s, p[0]), p[1]) - p[0]) / tempo for s in (w["start"], w["end"]))
        n = len(w["text"])
        ch += [*w["text"], " "]
        t0 += [a + (b - a) * i / n for i in range(n)] + [b]
        t1 += [a + (b - a) * (i + 1) / n for i in range(n)] + [b]
    return dict(characters=ch, character_start_times_seconds=t0, character_end_times_seconds=t1)


def main(lang, episode="001"):
    ep = next((HERE.parents[1] / "episodes").glob(f"{episode}*"))
    info = json.loads((ep / f"voices.{lang}.json").read_text(encoding="utf8"))
    todo = dict(info["lines"])
    for scene in sorted((ep / "scenes").iterdir()):
        if not (scene / "script.md").exists():
            continue
        for q in script.lines(scene / "script.md"):
            if q["lang"] != lang:
                continue
            k = todo.pop(q["name"])                          # a line without a recording: stop
            tempo, pieces = k.get("tempo", 1.0), [(*p, k["from"])[:4] for p in k["pieces"]]
            recs = {r: ep / info["folder"] / f"{r}.mp3" for *_, r in pieces}
            words = {r: json.loads(f.with_suffix(".words.json").read_text(encoding="utf8"))["words"] for r, f in recs.items()}
            x = cut({r: heard(f, tempo) for r, f in recs.items()}, pieces, tempo)
            x *= 10 ** ((SPEECH + k.get("db", 0) - speaking(x)) / 20)
            top = np.abs(x).max()
            x = np.where(np.abs(x) > .5, np.sign(x) * (.5 + (TOP - .5) * np.tanh((np.abs(x) - .5) / (TOP - .5))), x)          # single loud syllables are pressed softly
            out = scene / "voice" / lang / f"{q['name']}.wav"
            out.parent.mkdir(parents=True, exist_ok=True)
            with wave.open(str(out), "wb") as w:
                w.setnchannels(1)
                w.setsampwidth(2)
                w.setframerate(RATE)
                w.writeframes((x * 32767).astype("<i2").tobytes())
            got = letters(words, pieces, tempo)
            out.with_suffix(".align.json").write_text(json.dumps(dict(alignment=got), ensure_ascii=False), encoding="utf8")
            said = "".join(got["characters"]).strip()
            print(f"{q['name']}  {len(x) / RATE:5.2f} s  top {top:.2f}  {said}")
            plain = ["".join(c for c in s.lower() if c.isalpha()) for s in (said, q["text"])]
            if plain[0] != plain[1]:
                print(f"   NOT the text of script.md: {q['text']}")
    if todo:
        print("in no script.md:", *todo)


if __name__ == "__main__":
    main(*sys.argv[1:])
