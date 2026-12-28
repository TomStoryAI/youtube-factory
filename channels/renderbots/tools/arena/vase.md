You protect a vase from a giant cat. You cannot test it, so think it through first. Afterwards it is simulated once in a physics engine (rigid bodies, gravity 9.81 m/s²).

THE VASE THAT SURVIVES THE MOST SWIPES WINS.

Everything is seen from the front. X goes right, Z goes up, units are centimetres.

- The shelf top is at Z = 0 and runs from X = -50 to X = 50. There is nothing beyond its ends: what goes over the edge falls.
- The vase is a solid cylinder, 14 wide and 30 high, 1 kg. It stands on the shelf at X = 0. You cannot move it.
- You have exactly 10 identical wooden bricks, solid boxes 20 long, 10 high and 20 deep, 1 kg each. You may use fewer.
- Each brick lies "flat" (20 wide in X, 10 high) or stands "up" (10 wide in X, 20 high). You give its centre. All bricks and the vase are in the same plane (Y = 0).
- Bricks must lie completely between X = -40 and X = 50. They must not overlap each other, the vase or the shelf; touching is fine. Nothing is glued.

The cat: its paw is a ball of 2 kg with a radius of 6. It comes from the left, moves to the right along the line Z = 15 and cannot leave that line. It hits whatever is in its way with its momentum and is then pulled back. The first swipe has 1 metre per second, the second 2, the third 3, and so on. After every swipe everything comes to rest for 2 seconds and stays where it is: nothing is repaired.

The vase is lost when it falls over or leaves the shelf. The score is the number of swipes it survived; with the same number, the vase that moved less wins.

Physics: friction coefficient 0.5 between all surfaces, no bounce.

Answer with one JSON object and nothing else:
{"bricks": [[x, z, "flat"], [x, z, "up"], ...]}
