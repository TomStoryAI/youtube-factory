"""Renders a paper or clay film through the overload guard; works for every channel that has tools/blender/e<id>.py.

python render.py <channel> <id> stills 0,3.5,8 [--width 540]    single moments, joined to one sheet
python render.py <channel> <id> draft                           small and rough, with an mp4
python render.py <channel> <id> film                            1080 x 1920 into build/public/clips/<id>
python render.py <channel> <id> sheet [--step 0.5]              picture sheet of the finished film
python render.py <channel> <id> loop                            closes the loop (already part of film)

Pictures and poses per second come from animation.json of the channel.

Pictures that exist are kept, so a stopped film goes on where it was; --fresh starts again.
"""
import argparse
import concurrent.futures
import json
import pathlib
import re
import shutil
import subprocess
import sys
import time

CHANNELS = pathlib.Path(__file__).resolve().parents[3]
GUARD = CHANNELS / "pysio/tools/blender/guard.py"
FPS, POSES = 60, 60          # replaced by animation.json of the channel


def start(script, out, *more):
    done = subprocess.run([sys.executable, str(GUARD), "blender", "-b", "--factory-startup", "--python-exit-code", "3", "--python", str(script), "--",
                           "--out", str(out), "--fps", str(FPS), "--poses", str(POSES), *more], stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    text = done.stdout.decode("utf8", "replace")
    if done.returncode:
        raise RuntimeError(text[-3500:])
    return text


def length_of(script):
    for line in script.read_text(encoding="utf8").splitlines():
        if line.startswith("LENGTH"):
            return float(line.split("=")[1].split("#")[0])
    raise SystemExit(f"{script} has no LENGTH")


def tile(files, out, columns, width):
    """Joins pictures to one sheet, row by row."""
    listing = out.with_suffix(".txt")
    listing.write_text("".join(f"file '{f.as_posix()}'\nduration 1\n" for f in files), encoding="utf8")
    rows = -(-len(files) // columns)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(listing), "-vf",
                    f"fps=1,scale={width}:-2,tile={columns}x{rows}:padding=6", "-frames:v", "1", "-q:v", "3", str(out)], check=True)
    listing.unlink()


def film(script, out, total, *more):
    half = total // 2
    with concurrent.futures.ThreadPoolExecutor(2) as pool:
        jobs = [pool.submit(start, script, out, "--frames", f"{a}:{b}", *more) for a, b in ((0, half), (half, total))]
        for job in jobs:
            job.result()
    missing = [f for f in range(total) if not (out / f"f_{f:04d}.jpg").exists()]
    if missing:
        raise SystemExit(f"{len(missing)} pictures are missing, first {missing[0]}")


def keep_or_refuse(out):
    """Pictures of a stopped film are used again, but only when they were made for the same rate."""
    note, rate = out / "rate.txt", f"{FPS} fps, {POSES} poses"
    old = note.read_text(encoding="utf8") if note.exists() else "30 fps, 12 poses"
    if any(out.glob("f_*.jpg")) and old != rate:
        raise SystemExit(f"{out} holds pictures for {old}, the channel wants {rate}. Start again with --fresh; that deletes the old pictures.")
    out.mkdir(parents=True, exist_ok=True)
    note.write_text(rate, encoding="utf8")


def alike(a, b):
    done = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(a), "-i", str(b), "-lavfi", "ssim", "-f", "null", "-"], stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    return float(re.search(r"All:([0-9.]+)", done.stdout.decode("utf8", "replace")).group(1))


def close(out, total):
    """The last pose shows the first picture again. Only where the film already comes back to it: a real jump
    must stay visible for the loop check of the pipeline."""
    pose = lambda f: int(f / FPS * POSES + 1e-6)          # noqa: E731
    last = [f for f in range(total - FPS, total) if pose(f) == pose(total - 1)]
    picture = lambda f: out / f"f_{f:04d}.jpg"          # noqa: E731
    match = alike(picture(last[0]), picture(0))
    # A lively film changes more from one pose to the next, and clay gets new fingerprints four times a second (about 0.90).
    # So the step over the seam is measured against the steps next to it.
    near = [round(f * FPS / 30) for f in (13, 10, 7, 4)]
    around = [*(total - f for f in near), *(round(f * FPS / 30) for f in (0, 3, 5, 8, 10))]
    steps = [alike(picture(p), picture(q)) for p, q in zip(around, around[1:]) if q]
    if match < min(0.9, min(steps) - 0.02):
        print(f"LOOP JUMPS: the last picture is only {match:.3f} like the first one")
        return
    for f in last:
        shutil.copyfile(out / "f_0000.jpg", out / f"f_{f:04d}.jpg")
    print(f"loop closed, the last picture was {match:.3f} like the first one")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("channel")
    ap.add_argument("id")
    ap.add_argument("what", choices=["stills", "draft", "film", "sheet", "loop"])
    ap.add_argument("times", nargs="?", default="")
    ap.add_argument("--width", type=int, default=540)
    ap.add_argument("--columns", type=int, default=6)
    ap.add_argument("--step", type=float, default=0.5)
    ap.add_argument("--span", default="")          # from,to in seconds for a sheet
    ap.add_argument("--fresh", action="store_true")
    a = ap.parse_args()
    channel = CHANNELS / a.channel
    script = channel / f"tools/blender/e{a.id}.py"
    animation = json.loads((channel / "animation.json").read_text(encoding="utf8"))
    FPS, POSES = animation["fps"], animation.get("poses", animation["fps"])
    work = channel / "build/film" / a.id
    work.mkdir(parents=True, exist_ok=True)
    clips = channel / "build/public/clips" / a.id
    total, begin = round(length_of(script) * FPS), time.time()
    if a.what == "stills":
        out = work / "stills"
        shutil.rmtree(out, ignore_errors=True)
        start(script, out, "--stills", a.times, "--width", str(a.width), "--samples", "16")
        files = sorted(out.glob("s_*.jpg"))
        tile(files, work / "stills.jpg", min(a.columns, len(files)), a.width)
        print(work / "stills.jpg")
    elif a.what == "draft":
        out = work / "draft"
        shutil.rmtree(out, ignore_errors=True)
        film(script, out, total, "--width", "360", "--samples", "6")
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", str(out / "f_%04d.jpg"), "-pix_fmt", "yuv420p", "-crf", "20", str(work / "draft.mp4")], check=True)
        print(work / "draft.mp4")
    elif a.what == "film":
        if a.fresh:
            shutil.rmtree(clips, ignore_errors=True)
        keep_or_refuse(clips)
        film(script, clips, total)
        close(clips, total)
        print(clips)
    elif a.what == "loop":
        close(clips, total)
    else:
        source = clips if (clips / f"f_{total - 1:04d}.jpg").exists() else work / "draft"
        t0, t1 = (float(x) for x in a.span.split(",")) if a.span else (0, total / FPS)
        n = max(1, round((t1 - t0) / a.step))
        files = [source / f"f_{min(total - 1, round((t0 + k * a.step) * FPS)):04d}.jpg" for k in range(n)]
        tile(files, work / "sheet.jpg", a.columns, a.width if a.width != 540 else 300)
        print(work / "sheet.jpg", source.name)
    print(f"{time.time() - begin:.0f} s")
