You lay out dominoes. You cannot test it, so think it through first. Afterwards it is simulated once in Blender (rigid body physics, gravity 9.81 m/s²).

ONE PUSH. The score is the number of dominoes that fell, minus the number still standing at the end. The highest score wins.

The floor is seen from above. X goes right, Y goes up on the page, units are metres.

- The floor is a rectangle from X = 0 to X = 4 and Y = 0 to Y = 7. The centre of every domino must be at least 0.3 inside the edge.
- A domino is a solid box: 0.5 wide, 0.12 thick, 1.0 tall. It stands upright on the floor.
- You give each domino as [x, y, heading]. The heading, in degrees, is the direction in which the domino's flat side faces and in which it is meant to fall: 0 is +X, 90 is +Y, 180 is -X, 270 is -Y.
- You may use up to 100 dominoes. No two dominoes may overlap or touch at the start. If any do, the layout scores nothing.
- Only the first domino in your list is pushed, once, at its top, in its heading. The run ends after 20 seconds.

A falling domino has about 0.8 of reach. Dominoes that fall sideways into another row push that row too.

Physics: friction coefficient 0.5, almost no bounce.

Answer with one JSON object and nothing else:
{"dominoes": [[x, y, heading], ...]}
