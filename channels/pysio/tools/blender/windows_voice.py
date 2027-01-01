"""Trial voices from Windows for a sound preview: free, offline, robotic. Never for the finished film.

windows_voice.py de [EPISODE]      reads scenes/*/script.md, writes scenes/*/voice/probe-de/<line>.wav
Then: kit.py voice SCENE, kit.py preview SCENE --voice probe-de, kit.py film --preview --voice probe-de

The folder is called probe-<lang>, so that the real recordings (voice/pl, voice/de) are never mixed up with it.
"""
import json
import pathlib
import re
import subprocess
import sys
import tempfile
import wave
from xml.sax.saxutils import escape

import numpy as np

import script
import trial_sounds

HERE = pathlib.Path(__file__).resolve().parent
LOCALE = {"de": "de-DE", "en": "en-US"}                   # Windows has no Polish voice here
WHO = {"de": {"NARRATOR": ("Katja", -9, -8, .915), "PYSIO": ("Katja", 2, 8, 1.30)},          # voice, speed in %, pitch in %, how much smaller he sounds (under 1: bigger, older)
       "en": {"NARRATOR": ("Zira", -9, -8, .915), "PYSIO": ("Zira", 2, 8, 1.30)}}
# after the voice: grandma warm, a little shaky, no hiss, in a small room; the child clear
COLOUR = {"NARRATOR": "vibrato=f=5.2:d=.09,equalizer=f=230:t=q:w=.9:g=3,equalizer=f=3000:t=q:w=1.2:g=1.5,highshelf=f=6000:g=-5,aecho=.9:.5:23|37:.10|.06,",
          "PYSIO": "equalizer=f=300:t=q:w=1:g=-2,highshelf=f=7500:g=-4,"}


def lively(text, rate, pitch):
    """Every sentence with its own tune, so that it does not sound read out: questions go up, calls are quick and high, thinking is slow."""
    out = []
    for piece in re.split(r"(?<=[.!?>]) ", text.replace("<break time", "<break~time")):
        r, p = rate, pitch
        if re.match(r"(Hihi|Juhu|Oho|Aha|Hauruck)", piece):
            r, p = rate - 4, pitch + 16
        elif "jaa" in piece:
            r, p = rate - 14, pitch + 9
        elif piece.startswith("Meinst du wirklich"):          # small and hopeful
            r, p = rate - 9, pitch + 14
        elif "?" in piece:
            r, p = rate - 3, pitch + 7
        elif "!" in piece:
            r, p = rate + 3, pitch + 6
        elif "<break" in piece:
            r, p = rate - 8, pitch - 2
        out.append(f'<prosody rate="{r:+d}%" pitch="{p:+d}%">{piece}</prosody>'.replace("~", " "))
    return out


FASTER = {"03-1": .36, "04-1": 1.10, "05-4": 1.10, "06-3": 1.15, "07-3": 1.10, "08-2": 1.12, "10-6": 1.15, "10-8": 1.10}          # German lines that do not fit into their place; under 1: slower (he yawns)


WHISPER_REST = 7.8          # seconds between "Psssst" and what follows


def tempo(x):
    """One atempo of ffmpeg goes down to .5 only."""
    n = 1 if x >= .5 else 2
    return ",".join([f"atempo={x ** (1 / n):.4f}"] * n)


HOLD = {"02-1": (.30,), "03-3": (.10, 1.70), "04-4": (.10, .45), "07-2": (.55,), "08-5": (.01, .01), "10-4": (.01, 1.50, .01)}          # longer pauses between the pieces of a German line, in seconds: he does it when he hears it


def main(lang, episode="001"):
    ep = next((HERE.parents[1] / "episodes").glob(f"{episode}*"))
    rows, small = [], []
    tmp = pathlib.Path(tempfile.mkdtemp())
    for scene in sorted((ep / "scenes").iterdir()):
        if not (scene / "script.md").exists():
            continue
        for q in script.lines(scene / "script.md"):
            if q["lang"] != lang:
                continue
            voice, rate, pitch, k = WHO[lang][q["who"]]
            whisper = q["text"].startswith("Psss")
            text = escape((q["text"].split("... ", 1)[1] if whisper else q["text"]).replace("*", "")).replace("...", '<break time="350ms"/>').replace("…", '<break time="350ms"/>')
            waits = [f'<break time="{round(1000 * x)}ms"/>' for x in HOLD.get(q["name"], ())] if lang == "de" else []
            text = "".join(b + (waits[i] if i < len(waits) else " ") for i, b in enumerate(lively(text, rate, pitch)))
            ssml = f'<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="{LOCALE[lang]}">{text}</speak>'
            raw = tmp / f"{scene.name}-{q['name']}.wav"
            rows.append(dict(voice=voice, ssml=ssml, out=str(raw)))
            small.append((whisper, raw, scene / "voice" / f"probe-{lang}" / f"{q['name']}.wav", k, COLOUR[q["who"]]))
    (tmp / "list.json").write_text(json.dumps(rows, ensure_ascii=False), encoding="utf8")
    subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(HERE / "windows_voice.ps1"), str(tmp / "list.json")], check=True)
    for whisper, raw, out, k, colour in small:
        out.parent.mkdir(parents=True, exist_ok=True)
        cut = "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af", f"aresample=48000,asetrate={round(48000 * k)},aresample=48000,{tempo(FASTER.get(out.stem, 1.0) / k)},{cut},{colour}loudnorm=I=-18:TP=-2", "-ar", "48000", str(out)], check=True)
        if whisper:                             # he sleeps on for a while, then the rest is said
            with wave.open(str(out)) as w:
                said = np.frombuffer(w.readframes(w.getnframes()), "<i2")
            first = (trial_sounds.psst() * 32767).astype("<i2")
            with wave.open(str(out), "wb") as w:
                w.setnchannels(1)
                w.setsampwidth(2)
                w.setframerate(48000)
                w.writeframes(np.concatenate([first, np.zeros(round(WHISPER_REST * 48000), "<i2"), said]).tobytes())
        sec = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out)], stdout=subprocess.PIPE, text=True, check=True).stdout.strip()
        print(f"{out.parents[2].name:24}{out.stem:6}{float(sec):5.1f} s")


if __name__ == "__main__":
    main(*sys.argv[1:])
