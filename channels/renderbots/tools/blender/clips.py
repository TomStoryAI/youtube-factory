"""Renders every clip of an episode, two at a time, and stages them as JPG for Remotion.

python tools/blender/clips.py <episode folder> [clip ...]
Reads work/evidence/models/{blender,sculta}.glb, writes build/public/clips/<id>/<clip>/f_0000.jpg.
Blender runs only through the overload guard of the Pysio channel.
"""
import concurrent.futures
import pathlib
import shutil
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
CHANNEL = HERE.parents[1]
GUARD = CHANNEL.parent / "pysio/tools/blender/guard.py"
CLIPS = {  # name: model, shot, frames, clay
    "hero": ("sculta", "hero", 60, 0),
    "orbit-blender": ("blender", "orbit", 180, 1),
    "wheel": ("sculta", "wheel", 60, 0),
    "drop": ("sculta", "drop", 60, 0),
    "orbit-sculta": ("sculta", "orbit", 180, 1),
    "clay-hero": ("sculta", "hero", 1, 1),
}


def make(episode, name):
    model, shot, frames, clay = CLIPS[name]
    ident = episode.name.split("-")[0]
    raw = CHANNEL / "build/clips" / ident / name
    out = CHANNEL / "build/public/clips" / ident / name
    for folder in (raw, out):
        if folder.exists():
            shutil.rmtree(folder)
        folder.mkdir(parents=True)
    done = subprocess.run(
        [sys.executable, str(GUARD), "blender", "-b", "--factory-startup", "--python", str(HERE / "machine.py"), "--",
         "--glb", str(episode / f"work/evidence/models/{model}.glb"), "--out", str(raw), "--shot", shot,
         "--frames", str(frames), "--clay", str(clay)],
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    pictures = sorted(raw.glob("f_*.png"))
    if len(pictures) != frames:
        raise RuntimeError(f"{name}: {len(pictures)} of {frames} pictures\n{done.stdout.decode(errors='replace')[-1500:]}")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-start_number", "0", "-i", str(raw / "f_%04d.png"),
                    "-start_number", "0", "-q:v", "2", str(out / "f_%04d.jpg")], check=True)
    print(f"{name}: {frames} pictures", flush=True)


if __name__ == "__main__":
    episode = pathlib.Path(sys.argv[1]).resolve()
    names = sys.argv[2:] or list(CLIPS)
    with concurrent.futures.ThreadPoolExecutor(2) as pool:
        for job in [pool.submit(make, episode, name) for name in names]:
            job.result()
