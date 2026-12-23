"""Finds room layers that were rendered broken (empty or with holes, e.g. when the computer ran out of memory).

../../.cache/venv/Scripts/python.exe check_layers.py [--remove]        --remove: kit.py renders the broken ones again
"""
import concurrent.futures as cf
import pathlib
import sys

from PIL import Image

SETS = pathlib.Path(__file__).resolve().parents[2] / "sets"


def broken(ok):
    """Why the room of this view cannot be used, or nothing. A room fills the picture up to its edges."""
    for name in ok.read_text().split():
        f = ok.with_name(f"{ok.stem}_{name}.png")
        try:
            with Image.open(f) as im:
                a = im.convert("RGBA").getchannel("A")
        except (OSError, SyntaxError) as e:
            return f"{name}: {e}"
        if name == "room":
            w, h = a.size
            small = a.resize((96, 54), Image.BOX)
            full = sum(v > 250 for v in small.getdata()) / (96 * 54)
            if a.getbbox() != (0, 0, w, h) or full < .80:
                return f"room only {full:.0%} filled"
    return ""


def main():
    files = sorted(SETS.glob("layers-*/*.ok"))
    bad = 0
    with cf.ThreadPoolExecutor(3) as ex:
        for f, why in zip(files, ex.map(broken, files)):
            if why:
                bad += 1
                print(f"{f.parent.name} {f.stem}: {why}")
                if "--remove" in sys.argv:
                    f.unlink()                       # without this note the view counts as not rendered
    print(f"{len(files)} views, {bad} broken")
    return bool(bad) and "--remove" not in sys.argv


if __name__ == "__main__":
    sys.exit(main())
