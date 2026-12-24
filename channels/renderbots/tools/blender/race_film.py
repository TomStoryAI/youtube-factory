"""Renders all shots of a race episode in two passes side by side, through the overload guard.

python tools/blender/race_film.py <episode folder> [--still] [shot ...]
Reads work/episode.json (lengths) and src/data/e<id>.json (camera, race time).
Writes build/public/clips/<id>/<shot>/f_0000.jpg. Pictures that exist are kept, so a stopped run goes on where it was.
"""
import concurrent.futures
import json
import pathlib
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
CHANNEL = HERE.parents[1]
GUARD = CHANNEL.parent / "pysio/tools/blender/guard.py"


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
         "--out", str(CHANNEL / "build/public/clips" / ident), "--still", str(int(still))],
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    text = done.stdout.decode(errors="replace")
    if "RENDERED" not in text:
        raise RuntimeError(text[-2000:])
    print("\n".join(line for line in text.splitlines() if line.startswith(("SHOT", "RENDERED"))), flush=True)


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "--still"]
    folder = pathlib.Path(args[0]).resolve()
    number = folder.name.split("-")[0]
    manifest = json.loads((folder / "work/episode.json").read_text(encoding="utf8"))
    lengths = {s["id"]: round(s["end"] * 30) - round(s["start"] * 30) for s in manifest["shots"]}
    wanted = {s: n for s, n in lengths.items() if not args[1:] or s in args[1:]}
    with concurrent.futures.ThreadPoolExecutor(2) as pool:
        for job in [pool.submit(film, number, folder, side, "--still" in sys.argv) for side in halves(wanted)]:
            job.result()
