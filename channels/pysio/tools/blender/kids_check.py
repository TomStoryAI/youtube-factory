"""Can very small children see and hear this film? Measures what can be measured; the pictures and the texts still need a pair of eyes.

kids_check.py FILM.mp4 [VOICES.wav MUSIC.wav SPOKEN.json]     exit 1 if something is over a limit

flashes   light and dark in turn: at most 3 in one second over a quarter of the picture (rule for photosensitive epilepsy, WCAG 2.3.1)
cuts      how long a picture stays before the next hard cut
loudness  whole film, loudest point, and sudden jumps: how much louder it gets within half a second, compared with the 3 s before
shrill    share of the sound energy above 4 kHz
voices    how far they are above the music while somebody speaks
music     how far it stays below the voices while nobody speaks: it must not push to the front
"""
import json
import re
import subprocess
import sys
import wave

import numpy as np

W, H, FPS = 64, 36, 15
bad = []


def report(name, value, ok, limit):
    print(f"{'ok ' if ok else 'BAD'} {name:34}{value:32} {limit}")
    if not ok:
        bad.append(name)


def clock(t):
    return f"{int(t // 60)}:{t % 60:04.1f}"


def pictures(film):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", film, "-vf", f"fps={FPS},scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE, check=True).stdout
    x = np.frombuffer(raw, np.uint8).reshape(-1, H * W, 3) / 255
    lin = np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4)
    light = lin @ np.array([.2126, .7152, .0722])
    red = np.maximum(0, (lin[..., 0] - lin[..., 1] - lin[..., 2])) * 320
    n = len(x)
    turns = {"light": np.zeros((n, H * W), bool), "red": np.zeros((n, H * W), bool)}
    for name, v, step in (("light", light, .10), ("red", red, 20)):
        low, high, way = v[0].copy(), v[0].copy(), np.zeros(H * W, int)
        for i in range(1, n):
            low, high = np.minimum(low, v[i]), np.maximum(high, v[i])
            up, down = (v[i] - low >= step) & (way <= 0), (high - v[i] >= step) & (way >= 0)
            turns[name][i] = up | down
            way = np.where(up, 1, np.where(down, -1, way))
            low, high = np.where(up | (way < 0) & (v[i] < low + 1e-9) | down, v[i], low), np.where(down | up, v[i], high)
        c = np.cumsum(np.vstack([np.zeros((1, H * W), int), turns[name]]), 0)
        many = np.array([((c[min(n, i + FPS)] - c[i]) // 2 > 3).mean() for i in range(n)])          # there and back is one flash
        some = np.array([((c[min(n, i + FPS)] - c[i]) // 2 >= 1).mean() for i in range(n)])
        report(f"flashes ({name})", f"{100 * many.max():.0f} % of the picture", many.max() < .25, f"under 25 %; one flash or more: {100 * some.max():.0f} % at {clock(some.argmax() / FPS)}")
    d = np.abs(np.diff(x.reshape(n, -1), axis=0)).mean(1)
    cuts = [0] + [i + 1 for i in range(n - 1) if d[i] > .07 and d[i] > 3 * np.median(d[max(0, i - 8):i + 9])] + [n]
    long = np.diff(cuts) / FPS
    report("cuts", f"{len(long) - 1}, shortest picture {long.min():.1f} s", long.min() >= 2.5, f"at least 2.5 s; on average {long.mean():.0f} s; at " + " ".join(clock(c / FPS) for c in cuts[1:-1]))


def sound(film):
    log = subprocess.run(["ffmpeg", "-hide_banner", "-i", film, "-map", "0:a", "-af", "ebur128=peak=true", "-f", "null", "-"], stderr=subprocess.PIPE, check=True).stderr.decode("utf8", "replace")
    m = np.array([[float(a), float(b)] for a, b in re.findall(r"t:\s*([\d.]+)\s.*?M:\s*(-?[\d.]+)", log)])
    end = log[log.rindex("Summary"):]
    whole, peak = float(re.search(r"I:\s*(-?[\d.]+)", end)[1]), float(re.search(r"Peak:\s*(-?[\d.]+)", end)[1])
    report("loudness of the film", f"{whole:.1f} LUFS", -23 <= whole <= -14, "-23 to -14")
    report("loudest point", f"{peak:.1f} dB", peak <= -2, "at most -2 dB")
    t, v = m[:, 0], np.maximum(m[:, 1], -50)
    report("loudest moment (0.4 s)", f"{v.max():.1f} LUFS at {clock(t[v.argmax()])}", v.max() <= whole + 9, "at most 9 above the film")
    jump = np.array([v[i:i + 5].max() - max(v[max(0, i - 30):i].max(), whole - 8) if i > 5 else 0 for i in range(len(v))])
    report("sudden jump", f"{jump.max():.1f} dB at {clock(t[jump.argmax()])}", jump.max() <= 10, "at most 10 dB")
    quiet, run, longest, where = v < -45, 0, 0, 0
    for i, q in enumerate(quiet[:-15]):
        run = run + 1 if q else 0
        if run > longest:
            longest, where = run, t[i]
    report("longest silence", f"{longest / 10:.1f} s, until {clock(where)}", longest <= 40, "at most 4 s: a small child thinks it is over")
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", film, "-ac", "1", "-ar", "48000", "-f", "f32le", "-"], stdout=subprocess.PIPE, check=True).stdout
    x = np.frombuffer(raw, "<f4")
    p = np.abs(np.fft.rfft(x, 1 << len(x).bit_length())) ** 2
    f = np.linspace(0, 24000, len(p))
    share = 100 * p[f > 4000].sum() / p.sum()
    report("shrill", f"{share:.1f} % above 4 kHz", share < 8, "under 8 %")


def voices(said, music, spoken):
    def levels(path):
        with wave.open(path) as w:
            x = np.frombuffer(w.readframes(w.getnframes()), "<i2").reshape(-1, w.getnchannels()).mean(1) / 32768
            n = w.getframerate() // 2
        x = x[:len(x) // n * n].reshape(-1, n)
        return 10 * np.log10((x ** 2).mean(1) + 1e-9)
    a, b = levels(said), levels(music)
    t = (np.arange(len(a)) + .5) / 2
    talk = np.any([(t - .25 >= x) & (t + .25 <= y) for x, y in json.load(open(spoken))], 0) & (a > -40)          # words, not steps and pops
    d = (a - b)[talk]
    report("voices above the music", f"{np.median(d):.0f} dB, 9 of 10 over {np.percentile(d, 10):.0f} dB", np.percentile(d, 10) >= 8, "9 of 10 half seconds at least 8 dB")
    alone = np.all([(t + .25 <= x - .3) | (t - .25 >= y + .3) for x, y in json.load(open(spoken))], 0)
    d = np.median(a[talk]) - b[alone]
    report("music alone, below the voices", f"{np.median(d):.0f} dB, 9 of 10 over {np.percentile(d, 10):.0f} dB", np.percentile(d, 10) >= 8, "9 of 10 half seconds at least 8 dB")


if __name__ == "__main__":
    pictures(sys.argv[1])
    sound(sys.argv[1])
    if len(sys.argv) > 4:
        voices(*sys.argv[2:5])
    print("all within the limits" if not bad else f"over the limit: {', '.join(bad)}")
    sys.exit(bool(bad))
