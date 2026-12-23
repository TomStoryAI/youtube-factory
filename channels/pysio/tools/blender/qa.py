# -*- coding: utf-8 -*-
"""Check a rendered clip for technical faults.   python qa.py CLIP.mp4

Looks for: wrong size / frame rate, black or frozen pictures, and "spasms", i.e. single
frames that jump away while the pictures before and after agree with each other.
In real motion, two steps lead further away than one step, however fast it is; in a spasm
the second step leads back. `back` is 1 for a pure flicker and near 0 for steady motion.
It cannot judge whether the acting is good. Look at contact sheets and the clip for that.
"""
import json
import subprocess
import sys

import numpy as np

W, H = 480, 270
BIG = 3.0  # grey levels a 30x30 block must change to count as moving
BACK = 0.45


def read(path):
    raw = subprocess.check_output(
        ['ffmpeg', '-v', 'error', '-i', path, '-vf', 'scale=%d:%d:flags=area,format=gray' % (W, H), '-f', 'rawvideo', '-']
    )
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)


def blocks(d):
    """Mean difference per 30x30 block, so a small fast hand counts as much as a big body."""
    return d.reshape(H // 30, 30, W // 30, 30).mean((1, 3))


def spasms(f, move=BIG, back=BACK):
    """[(frame, how much of its movement is undone again)]"""
    out = []
    for i in range(1, len(f) - 1):
        a, b = blocks(np.abs(f[i] - f[i - 1])), blocks(np.abs(f[i + 1] - f[i]))
        busy = np.minimum(a, b) > move
        if busy.sum() < 2:
            continue
        skip = blocks(np.abs(f[i + 1] - f[i - 1]))
        r = 1 - float(skip[busy].sum() / np.maximum(a, b)[busy].sum())
        if r > back:
            out.append((i, round(r, 2)))
    return out


def main(path):
    info = json.loads(
        subprocess.check_output(
            ['ffprobe', '-v', 'error', '-show_entries', 'stream=width,height,r_frame_rate,pix_fmt,codec_name', '-of', 'json', path]
        ).decode()
    )['streams'][0]
    f = read(path)
    step = np.abs(np.diff(f, axis=0)).mean((1, 2))
    res = {
        'format': '%(codec_name)s %(width)sx%(height)s %(r_frame_rate)s %(pix_fmt)s' % info,
        'frames': len(f),
        'dark_frames': [int(i) for i in np.where(f.mean((1, 2)) < 40)[0]],
        'frozen_steps': int((step < 0.002).sum()),
        'spasms': spasms(f),
        'biggest_step': [int(step.argmax()) + 1, round(float(step.max()), 2)],
    }
    print(json.dumps(res, indent=1))
    ok = info['width'] == 1920 and info['height'] == 1080 and info['r_frame_rate'] == '24/1'
    return 0 if ok and not (res['dark_frames'] or res['frozen_steps'] or res['spasms']) else 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1]))
