"""Drawings that travel with the gliding camera (plate_move.py).

A drawing exists for the wide view and for the bed view. Each of its points is given its place in the room (where the two
lines of sight meet), so in between it moves exactly like the furniture around it. At both ends it is the drawing itself.
"""
import json
import pathlib

import numpy as np

from parts import BED_GLIDE, RATE

LAST = round(BED_GLIDE * RATE)          # picture 0: view "room", picture LAST: view "bed"; one picture of the path per picture of the film
PLATES = pathlib.Path(__file__).resolve().parents[2] / "sets/schlafzimmer/glide"
CAMS = [(np.array(c["p"]), np.array(c["R"]), c["lens"]) for c in json.loads((PLATES / "cams.json").read_text())]


def project(i, X):
    """Point in the room -> picture point and distance."""
    p, R, lens = CAMS[i]
    c = R @ (X - p)
    f = lens / 36 * 1920
    return np.array([960 + f * c[0] / -c[2], 540 - f * c[1] / -c[2]]), -c[2]


def _ray(i, xy):
    p, R, lens = CAMS[i]
    f = lens / 36 * 1920
    d = R.T @ np.array([(xy[0] - 960) / f, (540 - xy[1]) / f, -1.0])
    return p, d / np.linalg.norm(d)


class Point:
    def __init__(self, room, bed):
        self.a, self.b = np.array(room, float), np.array(bed, float)
        (p, u), (q, v) = _ray(0, room), _ray(LAST, bed)
        # nearest points of the two lines of sight
        w, c = p - q, u @ v
        s = np.clip((c * (v @ w) - u @ w) / max(1e-6, 1 - c * c), 3.4, 7.5)
        t = np.clip(v @ (p + u * s - q), 2.2, 6.5)
        self.X = (p + u * s + q + v * t) / 2
        self.ra, self.rb = self.a - project(0, self.X)[0], self.b - project(LAST, self.X)[0]
        self.da, self.db = project(0, self.X)[1], project(LAST, self.X)[1]

    def at(self, i):
        k = i / LAST
        k = k * k * (3 - 2 * k)
        xy = project(i, self.X)[0] + self.ra * (1 - k) + self.rb * k
        return float(xy[0]), float(xy[1])

    def size(self, i, room, bed):
        """Size of something that is `room` big in the wide view and `bed` big in the bed view."""
        k = i / LAST
        k = k * k * (3 - 2 * k)
        return float((room * self.da * (1 - k) + bed * self.db * k) / project(i, self.X)[1])


class Spot:
    """A real place in the bedroom, in metres (right, away from us, up): it stays where it is while the camera glides."""

    def __init__(self, x, y, z):
        self.X = np.array([x, y, z], float)

    def at(self, i):
        xy, _ = project(i, self.X)
        return float(xy[0]), float(xy[1])

    def scale(self, i):
        """Pixels per metre there."""
        return CAMS[i][2] / 36 * 1920 / float(project(i, self.X)[1])



class Line:
    """A drawn line: list of points for the wide view and for the bed view."""

    def __init__(self, room, bed):
        assert len(room) == len(bed), (len(room), len(bed))
        self.p = [Point(a, b) for a, b in zip(room, bed)]

    def at(self, i):
        return [p.at(i) for p in self.p]
