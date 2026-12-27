"""Renders all shots of a race episode in two passes side by side, through the overload guard.

python tools/blender/race_film.py <episode folder> [--still] [shot ...]
Reads work/episode.json (lengths), src/data/e<id>.json (camera, race time) and animation.json (pictures per second).
Writes build/public/clips/<id>/<shot>/f_0000.jpg. Pictures that exist are kept, so a stopped run goes on where it was; --fresh deletes the ones of the episode first.
"""
import concurrent.futures
import json
import pathlib
import shutil
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
CHANNEL = HERE.parents[1]
GUARD = CHANNEL.parent / "pysio/tools/blender/guard.py"
FPS = json.loads((CHANNEL / "animation.json").read_text(encoding="utf8"))["fps"]


def halves(frames):
    """Two lists of shots with about the same number of pictures."""
    sides = [[], []]
    for shot in sorted(frames, key=lambda s: -frames[s]):
        min(sides, key=lambda side: sum(frames[s] for s in side)).append(shot)
    return [side for side in sides if side]


def film(ident, episode, shots, still):
    # Episode 002 has its own script; later ones name their kind (tower, fast, bridge).
    new = "kind" in json.loads((CHANNEL / f"src/data/e{ident}.json").read_text(encoding="utf8"))
    script, runs = ("arena_film.py", "way.json") if new else ("race.py", "marble.json")
    done = subprocess.run(
        [sys.executable, str(GUARD), "blender", "-b", "--factory-startup", "--python", str(HERE / script), "--",
         "--runs", str(episode / "work/evidence" / runs), "--film", str(CHANNEL / f"src/data/e{ident}.json"),
         "--episode", str(episode / "work/episode.json"), "--shots", ",".join(shots),
         "--out", str(CHANNEL / "build/public/clips" / ident), "--still", str(int(still)), "--fps", str(FPS)],
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    text = done.stdout.decode(errors="replace")
    if "RENDERED" not in text:
        raise RuntimeError(text[-2000:])
    print("\n".join(line for line in text.splitlines() if line.startswith(("SHOT", "RENDERED"))), flush=True)


def keep_or_refuse(out):
    """Pictures of a stopped run are used again, but only when they were made for the same rate."""
    note = out / "rate.txt"
    old = note.read_text(encoding="utf8") if note.exists() else "30 fps"
    if any(out.glob("*/f_*.jpg")) and old != f"{FPS} fps":
        raise SystemExit(f"{out} holds pictures for {old}, the channel wants {FPS} fps. Start again with --fresh; that deletes the old pictures.")
    out.mkdir(parents=True, exist_ok=True)
    note.write_text(f"{FPS} fps", encoding="utf8")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a not in ("--still", "--fresh")]
    folder = pathlib.Path(args[0]).resolve()
    number = folder.name.split("-")[0]
    manifest = json.loads((folder / "work/episode.json").read_text(encoding="utf8"))
    lengths = {s["id"]: round(s["end"] * FPS) - round(s["start"] * FPS) for s in manifest["shots"]}
    wanted = {s: n for s, n in lengths.items() if not args[1:] or s in args[1:]}
    clips = CHANNEL / "build/public/clips" / number
    if "--fresh" in sys.argv:
        shutil.rmtree(clips, ignore_errors=True)
    keep_or_refuse(clips)
    with concurrent.futures.ThreadPoolExecutor(2) as pool:
        for job in [pool.submit(film, number, folder, side, "--still" in sys.argv) for side in halves(wanted)]:
            job.result()
