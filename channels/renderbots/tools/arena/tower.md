You build a Christmas tower out of presents. You cannot test it, so think it through first. Afterwards it is simulated once in Blender (rigid body physics, gravity 9.81 m/s²), and then the table tilts like a ship at sea.

THE TALLEST TOWER AFTER THE STORM WINS. The score is the height of the highest point of any present 2 seconds after the table is level again, measured from the table top. Presents that fell off the table do not count.

Everything is seen from the front. X goes right, Z goes up, units are metres.

- The table top is at Z = 0 and runs from X = -2 to X = 2.
- You have exactly 24 identical presents, solid boxes 1.0 long, 0.5 high and 1.0 deep, all of the same weight. You may use fewer.
- Each present lies "flat" (1.0 wide in X, 0.5 high) or stands "up" (0.5 wide in X, 1.0 high). You give its centre. All presents are in the same plane (Y = 0).
- Presents must not overlap each other or the table; touching is fine. Nothing is glued.

The order: the tower stands still for 1 second. Then the table tilts around the middle of its top, slowly and smoothly: to 8 degrees on the right, back, to 8 degrees on the left, and back to level (one sine wave in 10 seconds).

Physics: friction coefficient 0.6 between all surfaces, no bounce.

Answer with one JSON object and nothing else:
{"presents": [[x, z, "flat"], [x, z, "up"], ...]}
