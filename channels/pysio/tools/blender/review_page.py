"""The page on which the user watches the preview: stops, writes a note, moves the faders, copies everything into the chat.

review_page.py de [EPISODE]     after trial_music.py de -> anmerken.html beside the film

trial_music.py hands over every group of sounds on its own (work/stems.npz). In the page the picture is silent and the groups play beside it,
so a fader is heard at once. What the user copies has a line "Regler: schritte -4, musik +2": dB, to be added to "levels" in episode.json.
"""
import base64
import json
import pathlib
import subprocess
import sys
import time

import numpy as np

import kit

RATE = 48000
NAMES = dict(musik="Musik", oma="Oma", tuli="Tulis Stimme", schritte="Schritte", treppe="Schritte auf der Treppe", boing="Springen und Boing", decke="Bettdecke",
             blasen="Gedankenblasen", schnarchen="Schnarchen", tropfen="Wassertropfen", rest="Alle übrigen Geräusche")


def pieces(x, gap=.4, edge=.02):
    """Only the stretches in which something is heard: [(second in the film, second in the short sound, how long)], short sound."""
    n = RATE // 100
    size = x.shape[1] // n * n
    on = np.where(np.abs(x[:, :size]).max(0).reshape(-1, n).max(1) > 2e-4)[0]
    spans = []
    for i in on:
        if spans and i - spans[-1][1] <= gap * 100:
            spans[-1][1] = i + 1
        else:
            spans.append([i, i + 1])
    out, parts, at = [], [], 0.0
    for a, b in spans:
        a, b = max(0, int(a * n - edge * RATE)), min(x.shape[1], int(b * n + edge * RATE))
        parts += [x[:, a:b], np.zeros((x.shape[0], RATE // 10))]
        out.append((round(a / RATE, 4), round(at, 4), round((b - a) / RATE, 4)))
        at += (b - a) / RATE + .1
    return out, np.concatenate(parts, 1) if parts else np.zeros((x.shape[0], RATE // 10))


def opus(x):
    cmd = ["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", str(x.shape[0]), "-i", "-", "-c:a", "libopus", "-b:a", "128k" if x.shape[0] == 2 else "80k", "-f", "ogg", "-"]
    return subprocess.run(cmd, input=x.T.astype("<f4").tobytes(), stdout=subprocess.PIPE, check=True).stdout


def main(voice, episode="001"):
    ep = kit.Episode(episode)
    film = ep.dir / f"film.preview.{voice}.mp4"
    stems = np.load(str(ep.dir / "work/stems.npz"))
    about = json.loads((ep.dir / "work/stems.json").read_text(encoding="utf8"))
    groups = []
    for g in NAMES:
        if g in stems.files:
            where, x = pieces(stems[g] / 32768)
            groups.append(dict(id=g, name=NAMES[g], pieces=where, heard=about["heard"].get(g) or [a for a, _, _ in where], sound=base64.b64encode(opus(x)).decode()))
    data = dict(title=ep.info["title"][voice], film=film.name, build=time.strftime("%d.%m. %H:%M", time.localtime(film.stat().st_mtime)), seconds=about["seconds"], scenes=about["scenes"], groups=groups)
    page = pathlib.Path(__file__).with_suffix(".html").read_text(encoding="utf8")
    out = ep.dir / "anmerken.html"
    out.write_text(page.replace("/*DATA*/", json.dumps(data, ensure_ascii=False).replace("</", "<\\/")), encoding="utf8")
    print(f"ok {out}  {out.stat().st_size / 1e6:.1f} MB, {len(groups)} faders")


if __name__ == "__main__":
    main(*sys.argv[1:])
