"""Timing tables for drawn animation: tr(t, [(time, value, kind), ...]); a value is a number or a tuple.

Six numbers are an arm (elbow x, y, wrist x, y, direction of the mitten): its mitten turns on the outer side, away from the body.
"""
import math


def ease(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def out(x):
    return 1 - (1 - min(1.0, max(0.0, x))) ** 3


def push(x, a=.12, b=.06):
    """Even speed for a flight, but he takes the first part `a` of the time to get fast and the last part `b` to stop."""
    x = min(1.0, max(0.0, x))
    v = 1 / (1 - a / 2 - b / 2)
    return v * x * x / (2 * a) if x < a else 1 - v * (1 - x) ** 2 / (2 * b) if x > 1 - b else v * (x - a / 2)


def pop(x):
    """Fast, a little too far, settles."""
    x = min(1.0, max(0.0, x))
    return 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2


KIND = {"io": ease, "out": out, "pop": pop, "in": lambda x: min(1.0, max(0.0, x)) ** 2, "lin": lambda x: min(1.0, max(0.0, x))}


def _way_out(a, left):
    """Angle of a mitten: 0 down, 90 away from the body, 180 up, 270 before the body (it goes on to 270)."""
    out = -a[4] if left else a[4]
    d = math.degrees(math.atan2(out, a[5]))
    return d + 360 if d < -90 else d


def _arm(a, b, k):
    p = [x + (y - x) * k for x, y in zip(a[:4], b[:4])]
    left = a[0] + a[2] + b[0] + b[2] < 1524                 # one of the two may reach across his body
    u, v = _way_out(a, left), _way_out(b, left)
    short = (v - u + 180) % 360 - 180
    d = math.radians(u + (short if abs(short) < 125 else v - u) * k)          # half a turn always goes round the outer side
    out = math.sin(d)
    return (*p, -out if left else out, math.cos(d))


def mix(a, b, k):
    if isinstance(a, (tuple, list)):
        if len(a) == 6 and not isinstance(a[0], (tuple, list)):
            return _arm(a, b, k)
        return tuple(mix(x, y, k) for x, y in zip(a, b))
    return a + (b - a) * k


def later(table, at, by):
    """Keys, times or spans after `at` come `by` seconds later: he waits there, for a sentence in between."""
    move = lambda t: t + by if t > at else t
    return type(table)(move(k) if not isinstance(k, tuple) else (move(k[0]), *k[1:]) for k in table)


SOFT = .045                                 # seconds before and after a moment that are mixed into it: no speed changes from one picture to the next
WINDOW = [(-.75, 1), (-.5, 2), (-.25, 3), (0, 4), (.25, 3), (.5, 2), (.75, 1)]


def mean(v):
    """Weighted mean of the values at the places of WINDOW."""
    if isinstance(v[0], (tuple, list)):
        m = tuple(mean([x[i] for x in v]) for i in range(len(v[0])))
        if len(m) == 6 and not isinstance(m[0], tuple):         # an arm: the direction of the mitten stays one long
            n = math.hypot(m[4], m[5])
            m = (*m[:4], m[4] / n, m[5] / n) if n > .2 else tuple(v[len(v) // 2])
        return m
    return sum(x * g for x, (_, g) in zip(v, WINDOW)) / 16


def tr(t, keys):
    """Value of a table at time t, softly rounded at every key (user: "richtig schön smooth"). At its first and last key it is exactly the value written there,
    so parts and tables join."""
    w = min(SOFT, t - keys[0][0], keys[-1][0] - t)
    if w <= 1e-6:
        return exact(t, keys)
    v = [exact(t + w * x, keys) for x, _ in WINDOW]
    return v[0] if all(x == v[0] for x in v) else mean(v)


def exact(t, keys):
    if t <= keys[0][0]:
        return keys[0][1]
    for a, b in zip(keys, keys[1:]):
        if t < b[0]:
            return mix(a[1], b[1], KIND[b[2] if len(b) > 2 else "io"]((t - a[0]) / (b[0] - a[0])))
    return keys[-1][1]
