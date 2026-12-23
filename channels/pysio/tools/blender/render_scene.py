"""Renders the drawn bedroom scene in several Blenders at once. Run with ../../.cache/venv/Scripts/python.exe

python render_scene.py stills OUT.jpg COLS part:t,t,t part:t ...     single drawings (times in seconds) on one sheet
python render_scene.py parts [NAME ...]                              moving clips -> out/teil_NAME.mp4 (all parts if none is named)
python render_scene.py film OUT.mp4                                  joins the clips of all parts
"""
import concurrent.futures as cf
import json
import re
import subprocess
import sys

from PIL import Image

import guard
from render_drawn import ART, HERE
from scene_camera import window

RATE = 24
WORKERS = guard.HEAVY.places
FRAMES = ART / "scene-frames"
TREE = "baum"                               # scene 0 has its own file
DISSOLVE = .8                               # seconds from the glowing window into the bedroom


def blender(part, which):
    r = guard.blender("-b", "--factory-startup", "--python-exit-code", "1", "-P", HERE / ("scene_tree.py" if part == TREE else "scene_drawn.py"), "--", ART / "plates", FRAMES, part, which)
    if r.returncode or "Traceback" in r.stdout:
        raise RuntimeError(r.stdout[-3000:])


def run(jobs):
    FRAMES.mkdir(exist_ok=True)
    with cf.ThreadPoolExecutor(WORKERS) as ex:
        list(ex.map(lambda j: blender(*j), jobs))


def rim():
    if not (FRAMES / "rim.png").exists():
        FRAMES.mkdir(exist_ok=True)
        blender("rim", "0")
    return Image.open(FRAMES / "rim.png").convert("RGBA")


def picture(part, t, border):
    """Finished picture at time t: the drawing of that moment, seen by the camera, under the paper border."""
    im = Image.open(FRAMES / f"{part}_{int(t * RATE + 1e-6):04d}.png").convert("RGB")
    k = im.width / 1920
    im = im.resize((1920, 1080), Image.LANCZOS, box=tuple(v * k for v in window(part, t)))
    im.paste(border, (0, 0), border)
    return im


def stills(out, cols, specs):
    want = []
    for sp in specs:
        part, ts = sp.split(":")
        want += [(part, round(float(t) * RATE)) for t in ts.split(",")]
    size = max(1, -(-len(want) // WORKERS))
    jobs = []
    for part in dict.fromkeys(p for p, _ in want):
        ns = [n for p, n in want if p == part]
        jobs += [(part, ",".join(map(str, ns[i:i + size]))) for i in range(0, len(ns), size)]
    run(jobs)
    border = rim()
    w = 1920 // cols if cols < 3 else 640
    h = w * 9 // 16
    sheet = Image.new("RGB", (w * cols, h * -(-len(want) // cols)), "#F3E7C9")
    for i, (p, n) in enumerate(want):
        sheet.paste(picture(p, n / RATE, border).resize((w, h), Image.LANCZOS), (i % cols * w, i // cols * h))
    sheet.save(out, quality=92)
    print("ok", out)


def lengths():
    r = guard.blender("-b", "--factory-startup", "-P", HERE / "scene_drawn.py", "--", "x", "x", "laengen", "0").stdout
    tree = float(re.search(r"^LENGTH = ([\d.]+)", (HERE / "scene_tree.py").read_text(encoding="utf8"), re.M)[1])
    return {TREE: round(tree * RATE), **json.loads(next(q for q in r.splitlines() if q.startswith("LENGTHS"))[8:])}


def clip(part, drawings, border):
    """One drawing per picture, 24 per second."""
    out = ART / "out" / f"teil_{part}.mp4"
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1920x1080", "-r", "24", "-i", "-", "-c:v", "libx264", "-crf", "15", "-preset", "fast", "-threads", "2",
                          "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)], stdin=subprocess.PIPE)
    for f in range(drawings):
        p.stdin.write(picture(part, f / 24, border).tobytes())
    p.stdin.close()
    if p.wait():
        raise RuntimeError(f"ffmpeg failed for {part}")
    print("ok", out, flush=True)


def parts(names):
    n = lengths()
    names = names or list(n)
    border = rim()
    for part in names:
        for f in FRAMES.glob(f"{part}_*.png"):
            f.unlink()
    with cf.ThreadPoolExecutor(WORKERS) as ex, cf.ThreadPoolExecutor(2) as films:
        wait = []
        for part in names:
            k = 5 if part == TREE else max(1, round(n[part] / 45))          # the tree takes a minute to set up
            cut = [round(i * n[part] / k) for i in range(k + 1)]
            wait.append((part, [ex.submit(blender, part, f"{a}-{b - 1}") for a, b in zip(cut, cut[1:])]))
        done = [films.submit(lambda part=part, jobs=jobs: ([j.result() for j in jobs], clip(part, n[part], border))) for part, jobs in wait]
        for d in done:
            d.result()


def film(out):
    n = lengths()
    names = list(n)
    clips = {p: ART / "out" / f"teil_{p}.mp4" for p in names}
    # scene 0 melts into the first picture of the bedroom
    start = FRAMES / "anfang.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(clips[names[0]]), "-i", str(clips[names[1]]), "-filter_complex",
                    f"[0]settb=1/24,setpts=N[a];[1]settb=1/24,setpts=N[b];[a][b]xfade=transition=fade:duration={DISSOLVE}:offset={n[names[0]] / RATE - DISSOLVE:.4f},fps=24[v]", "-map", "[v]", "-c:v", "libx264", "-crf", "15",
                    "-preset", "fast", "-pix_fmt", "yuv420p", str(start)], check=True)
    todo = FRAMES / "film.txt"
    todo.write_text("".join(f"file '{q.as_posix()}'\n" for q in [start] + [clips[p] for p in names[2:]]), encoding="utf8")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(todo), "-c", "copy", "-movflags", "+faststart", out], check=True)
    print("ok", out)


if __name__ == "__main__":
    if sys.argv[1] == "stills":
        stills(sys.argv[2], int(sys.argv[3]), sys.argv[4:])
    elif sys.argv[1] == "parts":
        parts(sys.argv[2:])
    elif sys.argv[1] == "film":
        film(sys.argv[2])
