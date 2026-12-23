"""The marbles' way through the machine from tools/bench/task.md, as pure maths (no Blender needed).

One marble leaves every SPACING seconds, so the picture repeats after LOOP seconds.
python marbles.py    checks that marbles never touch and that the way is closed
"""
import math

SPACING = 0.5          # seconds between two marbles; the wheel turns one notch in this time
LOOP = 1.0             # two notches: the wheel's six holes look the same again
OMEGA = math.radians(30) / SPACING
CX, CZ, R, BALL = 3.0, 4.0, 2.5, 0.3
RIM = OMEGA * R


def _floor(x0, z0, x1, z1):
    return lambda x: z0 + (x - x0) * (z1 - z0) / (x1 - x0) + BALL


R1, R2 = _floor(0.7, 5.50, -2.9, 5.05), _floor(-3.8, 4.15, -0.6, 3.70)
R3, R4 = _floor(0.2, 2.78, -2.9, 2.35), _floor(-3.8, 1.47, 3.0, 1.20)


def _hermite(a, b, va, vb, d):
    def at(t):
        s = t / d
        return ((2 * s**3 - 3 * s**2 + 1) * a + (s**3 - 2 * s**2 + s) * d * va
                + (-2 * s**3 + 3 * s**2) * b + (s**3 - s**2) * d * vb)
    return at


def _wheel(t):
    a = math.radians(-90) + OMEGA * t
    return CX + R * math.cos(a), CZ + R * math.sin(a)


def _roll(a, b, va, vb, d, ramp):
    x = _hermite(a, b, va, vb, d)
    return d, lambda t: (x(t), ramp(x(t)))


def _drop(a, b, va, vb, d, z0, z1):
    x = _hermite(a, b, va, vb, d)
    return d, lambda t: (x(t), z0 + (z1 - z0) * (t / d) ** 2)


_top = _wheel(3.5)
_hx = _hermite(_top[0], 0.5, -RIM * math.sin(math.radians(120)), -2.6, 0.4)
_hz = _hermite(_top[1], R1(0.5), RIM * math.cos(math.radians(120)), -0.33, 0.4)
WAY = [
    (3.5, _wheel),
    (0.4, lambda t: (_hx(t), _hz(t))),
    _roll(0.5, -2.9, -2.6, -3.2, 1.2, R1),
    _drop(-2.9, -3.45, -3.2, 1.3, 0.35, R1(-2.9), R2(-3.45)),
    _roll(-3.45, -0.6, 1.3, 2.6, 1.6, R2),
    _drop(-0.6, -0.15, 2.6, -1.3, 0.35, R2(-0.6), R3(-0.15)),
    _roll(-0.15, -2.9, -1.3, -2.6, 1.5, R3),
    _drop(-2.9, -3.45, -2.6, 1.4, 0.35, R3(-2.9), R4(-3.45)),
    _roll(-3.45, 3.0, 1.4, RIM, 3.75, R4),
]
TOTAL = sum(d for d, _ in WAY)
COUNT = round(TOTAL / SPACING)


def place(t):
    """Centre (x, z) of a marble that entered the wheel t seconds ago."""
    t %= TOTAL
    for d, way in WAY:
        if t < d:
            return way(t)
        t -= d
    return WAY[0][1](0)


def marbles(time):
    return [place(time + i * SPACING) for i in range(COUNT)]


def check():
    assert abs(TOTAL - COUNT * SPACING) < 1e-9 and COUNT % 2 == 0, (TOTAL, COUNT)
    closest, step = (9, None), (0, None)
    for f in range(100):
        now = marbles(f / 100 * SPACING)
        for i, a in enumerate(now):
            for b in now[:i]:
                closest = min(closest, (math.hypot(a[0] - b[0], a[1] - b[1]), a))
    for k in range(int(TOTAL * 300)):
        a, b = place(k / 300), place((k + 1) / 300)
        step = max(step, (math.hypot(a[0] - b[0], a[1] - b[1]) * 300, a))
    print(f"{COUNT} marbles, way {TOTAL:.2f} s, closest {closest[0]:.3f} at {closest[1]}, fastest {step[0]:.2f} at {step[1]}")
    assert closest[0] >= 2 * BALL - 0.02, "marbles touch"
    assert step[0] < 9, "a marble jumps"


if __name__ == "__main__":
    check()
