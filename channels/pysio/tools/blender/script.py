"""Reads the lines out of scenes/<scene>/script.md. The script is the only place where texts are written down.

A line stands in a table of its beat:   | **PYSIO PL** | Hm? ... Gdzie jest moja marchewka?! | 0:48.3-0:51.8 |
Its name is beat and running number per language: "03-2" is the second line of beat 03, in every language.
"""
import json
import re

import speech

NAME = "Tuli"                               # what he is called in the films
HEAD = {"pl": ("Odcinek", "Tekst mówiony (PL)"), "de": ("Folge", "Sprechtext (DE)"), "en": ("Episode", "Spoken text (EN)")}


def lines(path):
    """[{name, who, lang, text, time}] in the order of the script."""
    out, beat, count = [], None, {}
    for row in path.read_text(encoding="utf8").splitlines():
        m = re.match(r"## Beat (\d+)", row)
        if m:
            beat, count = m[1], {}
        m = re.match(r"\| \*\*(NARRATOR|PYSIO) (PL|DE|EN)\*\* \| (.+?) \| (.+?) \|", row)
        if m and beat:
            lang = m[2].lower()
            count[lang] = count.get(lang, 0) + 1
            out.append(dict(name=f"{beat}-{count[lang]}", who=m[1], lang=lang, text=m[3], time=m[4]))
    return out


def write_texts(episode, info):
    """spoken.<lang>.md: all lines of the episode in order, written from the scenes."""
    rows = [q for s in info["scenes"] for q in lines(episode / "scenes" / s["folder"] / "script.md")]
    for lang in ("pl", "de", "en"):
        own = [q for q in rows if q["lang"] == lang]
        head = f"# {NAME} — {HEAD[lang][0]} {info['number']}: {info['title'][lang]} — {HEAD[lang][1]}\n\n<!-- Written by `kit.py texts` from scenes/*/script.md. Change the text there, not here. -->\n\n"
        with open(episode / f"spoken.{lang}.md", "w", encoding="utf8", newline="\n") as f:
            f.write(head + "".join(f"{q['who']}: {q['text']}\n" for q in own))
        print(f"ok spoken.{lang}.md, {len(own)} lines")


def listen_all(scene):
    text = {(q["lang"], q["name"]): q["text"] for q in lines(scene / "script.md")}
    n = 0
    for rec in sorted((scene / "voice").glob("*/*")):
        if rec.suffix.lower() not in (".mp3", ".wav", ".m4a", ".ogg", ".flac"):
            continue
        if rec.stem.startswith("fx-"):
            continue
        key = (rec.parent.name.split("-")[-1], rec.stem)          # "probe-de": trial voices
        if key not in text:
            print("   no such line in script.md:", rec)
            continue
        d = speech.listen(rec, text[key], key[0])
        rec.with_suffix(".json").write_text(json.dumps(d, ensure_ascii=False), encoding="utf8")
        print(f"ok {key[0]} {key[1]}  {d['seconds']:.1f} s, {len(d['sounds'])} sounds (from {d['how']}): {d['text']}")
        n += 1
    print(n, "recordings")
