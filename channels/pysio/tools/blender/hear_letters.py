"""When exactly he says which sound: finds the sounds of the text in his recordings (normal Python, numpy only).

hear_letters.py de pl [--episode 001]     after cut_voices.py; adds "phones": [[sound, from, to], ...] to <line>.align.json of every line he speaks

ElevenLabs only tells when a word is spoken, and inside a word the letters were spread evenly: the lips closed next to the "m", not on it.
Here a small model of his voice learns from all his lines together how every sound of his looks in the spectrum (a hiss for "s", a hum for "m" ...),
then it lays the sounds of the text over the recording so that they fit best. A few rounds of that and the borders sit where one hears them.
speech.measured() draws the mouth from it.
"""
import argparse
import json
import pathlib
import re
import subprocess

import numpy as np

import script

HERE = pathlib.Path(__file__).resolve().parent
STEP, ROUNDS = .01, 12
TIGHT = .07                                 # seconds a word may start away from the time ElevenLabs gives before it costs something
SHORTEST = dict(a=4, e=4, i=4, o=4, u=4, m=4, p=3, S=4, C=4)          # in steps; everything else 2
LONGEST = dict(r=8, l=14, h=16, t=22, f=22)

# spelling -> sounds. a e i o u vowels; m hum with closed lips, p closed lips and a pop; n; l; r; t tongue; S hiss (s z), C (sch ch); f; h
RULES = {
    "de": [("tsch", "tC"), ("sch", "C"), ("chs", "tS"), ("ch", "C"), ("ck", "t"), ("ei", "ai"), ("ai", "ai"), ("eu", "oi"), ("äu", "oi"), ("au", "au"), ("ie", "i"), ("aa", "a"), ("ee", "e"), ("oo", "o"), ("ah", "a"), ("äh", "e"), ("eh", "e"), ("ih", "i"), ("oh", "o"), ("öh", "o"), ("uh", "u"),
           ("üh", "u"), ("ng", "n"), ("qu", "tf"), ("st", "St"), ("sp", "Sp"), ("z", "tS"), ("ß", "S"), ("s", "S"), ("v", "f"), ("w", "f"), ("x", "tS"), ("y", "u"), ("ä", "e"), ("ö", "o"), ("ü", "u"), ("j", "i"), ("b", "p"), ("d", "t"), ("g", "t"), ("k", "t"), ("c", "t")],
    "pl": [("dzi", "tCi"), ("dź", "tC"), ("dż", "tC"), ("dz", "tS"), ("ch", "h"), ("cz", "tC"), ("rz", "C"), ("sz", "C"), ("ż", "C"), ("ź", "C"), ("ś", "C"), ("ć", "tC"), ("c", "tS"), ("z", "S"), ("s", "S"), ("ł", "u"), ("w", "f"), ("ó", "u"), ("y", "i"), ("j", "i"), ("ą", "on"), ("ę", "e"), ("ń", "n"),
           ("b", "p"), ("d", "t"), ("g", "t"), ("k", "t")],
}
SOFT = re.compile(r"(dzi|ci|si|zi|ni)(?=[aąeęoóu])")          # Polish: here the i only makes the letter before it soft


def sounds(word, lang):
    word = re.sub(r"(.)\1+", r"\1", word.lower())
    if re.fullmatch(r"h?m", word):
        return "m"
    if lang == "pl":
        word = SOFT.sub(lambda m: {"ci": "ć", "si": "ś", "zi": "ź", "ni": "ń", "dzi": "dź"}[m[1]], word)
    if lang == "de":
        word = re.sub(r"er$", "ea", word)
    out, i = "", 0
    while i < len(word):
        for a, b in RULES[lang]:
            if word.startswith(a, i):
                out, i = out + b, i + len(a)
                break
        else:
            out, i = out + (word[i] if word[i] in "aeioumnlrtfhp" else ""), i + 1
    return re.sub(r"(.)\1+", r"\1", out)


def look(path):
    """The spectrum every STEP seconds: 11 numbers for its shape and loudness, as the ear hears it, and how they change."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], stdout=subprocess.PIPE, check=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    hop, win = int(16000 * STEP), 400
    n = -(-len(x) // hop)
    x = np.pad(np.append(x[:1], np.diff(x) + .1 * x[1:]), (win // 2, win + hop))
    pic = np.abs(np.fft.rfft(np.stack([x[i * hop:i * hop + win] for i in range(n)]) * np.hanning(win), 512, axis=1)) ** 2
    f = np.fft.rfftfreq(512, 1 / 16000)
    mel = lambda v: 2595 * np.log10(1 + v / 700)
    edge = np.linspace(mel(120), mel(7800), 26)
    bank = np.stack([np.clip(np.minimum((mel(f) - a) / (b - a), (c - mel(f)) / (c - b)), 0, 1) for a, b, c in zip(edge, edge[1:], edge[2:])])
    e = np.log(pic @ bank.T + 1e-7)
    e = np.maximum(e, e.max() - 12)
    c = e @ np.cos(np.pi * np.outer(np.arange(24) + .5, np.arange(11)) / 24) / 24
    c[:, 0] -= np.percentile(c[:, 0], 95)
    d = np.gradient(np.pad(c[:, :5], ((2, 2), (0, 0)), "edge"), axis=0)[2:-2]
    return np.hstack([c, d])


class Line:
    def __init__(self, wav, lang):
        self.file = wav.with_suffix(".align.json")
        self.data = json.loads(self.file.read_text(encoding="utf8"))
        al = self.data["alignment"]
        text = "".join(c if len(c) == 1 else " " for c in al["characters"])
        self.x = look(wav)
        self.names, self.start = ["_"], [None]                # "_" silence, may be left out; start: when the word should begin
        for m in re.finditer(r"[^\W\d_]+", text):
            for i, s in enumerate(sounds(m[0], lang)):
                self.names.append(s)
                self.start.append(al["character_start_times_seconds"][m.start()] / STEP if i == 0 else None)
            self.names.append("_")
            self.start.append(None)
        self.first(al, text, lang)

    def first(self, al, text, lang):
        """The first guess: the sounds of a word evenly over its time, vowels longer."""
        self.at = np.zeros(len(self.x), int)
        k = 1
        for m in re.finditer(r"[^\W\d_]+", text):
            n = len(sounds(m[0], lang))
            a, b = al["character_start_times_seconds"][m.start()] / STEP, al["character_end_times_seconds"][m.end() - 1] / STEP
            w = [1.8 if s in "aeiou" else 1.0 for s in self.names[k:k + n]]
            e = a + (b - a) * np.concatenate([[0], np.cumsum(w)]) / sum(w)
            for i in range(n):
                self.at[int(e[i]):max(int(e[i]) + 1, int(e[i + 1]))] = k + i
            k += n + 1
        self.at[self.x[:, 0] < -3.2] = 0

    def fit(self, model):
        """The best way through the sounds: every step belongs to one sound, in order, each at least as long as SHORTEST."""
        cost = np.stack([model.cost(n, self.x) for n in self.names], 1)
        T, N = cost.shape
        total = np.vstack([np.zeros(N), np.cumsum(cost, 0)])
        best = np.full((T + 1, N), np.inf)                     # best[t, k]: the first t steps are done, the last of them belongs to sound k
        came = np.zeros((T + 1, N, 2), int)
        for k in range(N):
            low = SHORTEST.get(self.names[k], 1 if self.names[k] == "_" else 2)
            enter, frm = np.full(T + 1, np.inf), np.zeros(T + 1, int)          # the cheapest way to begin sound k at step t
            for j in ([k - 1, k - 2] if k > 1 and self.names[k - 1] == "_" else [k - 1] if k else []):
                better = best[:, j] < enter
                enter[better], frm[better] = best[better, j], j
            if k < 2:                                          # the line may begin with silence or with the first sound
                enter[0], frm[0] = 0, -1
            if self.start[k] is not None:
                enter = enter + 2 * np.clip(np.abs(np.arange(T + 1) - self.start[k]) * STEP / TIGHT - .6, 0, None) ** 2
            v, high = enter - total[:, k], LONGEST.get(self.names[k], T)
            where = 0
            for t in range(low, T + 1):
                if v[t - low] < v[where]:
                    where = t - low
                if where < t - high:
                    where = t - high + int(np.argmin(v[t - high:t - low + 1]))
                best[t, k] = v[where] + total[t, k]
                came[t, k] = frm[where], where
        k = N - 1 if best[T, N - 1] <= best[T, N - 2] else N - 2
        self.score, t, self.phones, self.at = best[T, k] / T, T, [], np.zeros(T, int)
        while k >= 0 and t > 0:
            j, s = came[t, k]
            self.at[s:t] = k
            self.phones.append([self.names[k], round(int(s) * STEP, 3), round(int(t) * STEP, 3)])
            k, t = j, s
        self.phones.reverse()


class Model:
    """How each of his sounds looks: middle and spread."""

    def __init__(self, lines):
        x = np.vstack([q.x for q in lines])
        name = np.concatenate([np.array(q.names)[q.at] for q in lines])
        self.all = x.mean(0), x.var(0)
        self.of = {}
        for n in set(name):
            y = x[name == n]
            k = len(y) / (len(y) + 12.0)                       # rare sounds stay close to the average
            self.of[n] = k * y.mean(0) + (1 - k) * self.all[0], np.maximum(k * y.var(0) + (1 - k) * self.all[1], .12 * self.all[1])

    def cost(self, n, x):
        def one(m, v):
            return (.5 * ((x - m) ** 2 / v + np.log(v))).sum(1) * .5
        here = one(*self.of.get(n, self.all))
        return np.minimum(here, one(*self.all) + .8) if n == "_" else here          # between two words there may also be a gasp or a breath


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("lang", nargs="+")
    ap.add_argument("--episode", default="001")
    a = ap.parse_args()
    ep = next((HERE.parents[1] / "episodes").glob(f"{a.episode}*"))
    lines = []
    for scene in sorted((ep / "scenes").iterdir()):
        if (scene / "script.md").exists():
            for q in script.lines(scene / "script.md"):
                wav = scene / "voice" / q["lang"] / f"{q['name']}.wav"
                if q["lang"] in a.lang and q["who"] == "PYSIO" and wav.with_suffix(".align.json").exists():
                    lines.append(Line(wav, q["lang"]))
    for i in range(ROUNDS):
        model = Model(lines)
        for q in lines:
            q.fit(model)
        print(f"round {i + 1}: {np.mean([q.score for q in lines]):.3f}", flush=True)
    for q in lines:
        q.data["phones"] = q.phones
        q.file.write_text(json.dumps(q.data, ensure_ascii=False), encoding="utf8")
        print(q.file.parent.name, q.file.name[:-11], " ".join(f"{n}{b - a:.2f}" for n, a, b in q.phones))


if __name__ == "__main__":
    main()
