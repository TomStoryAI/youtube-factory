You design a marble run. You cannot test it, so think it through first. Afterwards it is simulated once in Blender (rigid body physics, gravity 9.81 m/s²).

THE SLOWEST MARBLE WINS. But it must arrive in the cup. A marble that gets stuck, or lands beside the cup, scores nothing.

The board is seen from the front. X goes right, Z goes up, units are metres.

- The board is 4 wide and 14 tall: a wall at X = 0, a wall at X = 4, a floor at Z = 0. The marble cannot leave the board to the front or back.
- The marble is a solid ball with radius 0.3. It is released at rest with its centre at X = 0.8, Z = 13.4.
- The cup is in the bottom right corner: from X = 2.6 to X = 4, open at the top. Its left side is a thin wall from Z = 0 to Z = 0.8.
- The clock starts at release and stops when the marble's centre is inside the cup below Z = 0.7. After 40 seconds it counts as stuck.

You have up to 10 planks. A plank is a straight bar, 0.15 thick, fixed in place. You give the two end points of its centre line. Each plank is at most 3.4 long, stays inside the board, and does not come closer than 0.75 to the marble's starting centre.

Physics: friction coefficient 0.5 between marble and planks, bounciness 0.3, linear damping 0.04, angular damping 0.1. There is no extra rolling resistance.

Answer with one JSON object and nothing else:
{"planks": [[x1, z1, x2, z2], ...]}
