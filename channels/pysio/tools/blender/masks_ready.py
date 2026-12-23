"""Turns the raw masks of plate_move.py into the see-through maps that scene_drawn.py loads.

../../.cache/venv/Scripts/python.exe masks_ready.py GLIDEDIR
NNN_hole.png    black where one looks out of the window (3 px smaller, so the ink line at the frame stays)
NNN_front.png, NNN_pillow.png   3 px larger, so that their ink line belongs to them
"""
import concurrent.futures as cf
import pathlib
import sys

from PIL import Image, ImageFilter, ImageOps


def ready(p):
    n = p.name[:3]
    hole = ImageOps.invert(Image.open(p).convert("L")).point(lambda v: 255 if v > 127 else 0).filter(ImageFilter.MaxFilter(7))
    hole.save(p.with_name(f"{n}_hole.png"))
    for kind in ("front", "pillow"):
        q = p.with_name(f"{n}_{kind}.png")
        im = Image.open(q)
        if im.mode != "L":                              # raw picture from Blender: not done yet
            im.convert("L").filter(ImageFilter.MaxFilter(7)).save(q)


if __name__ == "__main__":
    files = sorted(pathlib.Path(sys.argv[1]).glob("*_window.png"))
    with cf.ThreadPoolExecutor(3) as ex:
        list(ex.map(ready, files))
    print("ok", len(files))
