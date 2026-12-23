"""Drives Blender from normal Python: contact sheets and the finished clip.

python render.py --build                     build the .blend
python render.py --sheet 0 5.5 24            24 pictures between two times as one sheet
python render.py --at 6.3,12.5               single pictures
python render.py --video [--range 3.5 7]     clip (frames that already exist are rendered again)
"""
import argparse
import concurrent.futures as cf
import pathlib
import shutil
import subprocess

from PIL import Image, ImageDraw

import guard

HERE = pathlib.Path(__file__).resolve().parent
ART = HERE.parents[1] / "episodes/001-gdzie-jest-moja-marchewka/work/art/schlafzimmer-aufstehen"
BLEND = ART / "blender/scene_bedroom.blend"
FPS, LAST = 24, 732


def run(jobs):
    with cf.ThreadPoolExecutor(guard.HEAVY.places) as ex:
        for r in ex.map(lambda j: guard.blender("-b", *j), jobs):
            if r.returncode or "Error" in r.stdout or "Traceback" in r.stdout:
                raise SystemExit(r.stdout[-3000:])


def render(frames, out, workers=3):
    out.mkdir(parents=True, exist_ok=True)
    workers = min(workers, len(frames))
    size = -(-len(frames) // workers)
    parts = [frames[i:i + size] for i in range(0, len(frames), size)]
    run([[BLEND, "--python-exit-code", 1, "-P", HERE / "render_frames.py", "--", out,
          f"{p[0]}-{p[-1]}" if len(p) > 2 and p[-1] - p[0] == len(p) - 1 else ",".join(map(str, p))] for p in parts])


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--build", action="store_true")
    a.add_argument("--sheet", nargs=3, type=float)
    a.add_argument("--at")
    a.add_argument("--video", action="store_true")
    a.add_argument("--range", nargs=2, type=float)
    a.add_argument("--cols", type=int, default=4)
    a.add_argument("--out", type=pathlib.Path)
    o = a.parse_args()
    if o.build:
        run([["--factory-startup", "--python-exit-code", 1, "-P", HERE / "scene_bedroom.py", "--", "--blend", BLEND]])
        print("built", BLEND)
    tmp = ART / "blender/frames"
    if o.sheet or o.at:
        ts = [float(x) for x in o.at.split(",")] if o.at else [o.sheet[0] + (o.sheet[1] - o.sheet[0]) * i / (o.sheet[2] - 1) for i in range(int(o.sheet[2]))]
        fr = [min(LAST, round(t * FPS) + 1) for t in ts]
        render(sorted(set(fr)), tmp)
        w, h = 640, 360
        sheet = Image.new("RGB", (w * o.cols, h * -(-len(fr) // o.cols)))
        for i, f in enumerate(fr):
            im = Image.open(tmp / f"f_{f:04d}.png").resize((w, h), Image.LANCZOS)
            ImageDraw.Draw(im).text((8, 6), f"{(f - 1) / FPS:.2f}s", fill=(160, 0, 0))
            sheet.paste(im, (i % o.cols * w, i // o.cols * h))
        dst = o.out or ART / "blender/sheet.jpg"
        sheet.save(dst, quality=90)
        print("sheet", dst)
    if o.video:
        r = o.range or (0, (LAST - 1) / FPS)
        f0, f1 = round(r[0] * FPS) + 1, min(LAST, round(r[1] * FPS) + 1)
        render(list(range(f0, f1 + 1)), tmp)
        dst = o.out or ART / ("blender/range.mp4" if o.range else "out/scene_bedroom.mp4")
        subprocess.run([shutil.which("ffmpeg"), "-y", "-v", "error", "-framerate", str(FPS), "-start_number", str(f0), "-i", str(tmp / "f_%04d.png"),
                        "-frames:v", str(f1 - f0 + 1), "-c:v", "libx264", "-crf", "15", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(dst)], check=True)
        print("video", dst)


if __name__ == "__main__":
    main()
