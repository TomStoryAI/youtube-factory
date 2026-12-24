You design a marble track. You cannot test it, so think it through first. Afterwards it is simulated once in Blender (rigid body physics, gravity 9.81 m/s²).

THE FASTEST MARBLE WINS. The clock starts at release and stops when the marble's centre crosses the finish line at X = 11.4.

The board is seen from the front. X goes right, Z goes up, units are metres.

- The board is 12 wide and 5 tall: a wall at X = 0, a floor at Z = 0. The marble cannot leave the board to the front or back.
- The marble is a solid ball with radius 0.25. It is released at rest with its centre at X = 0.5, Z = 4.5. It first falls onto your first plank.
- The finish at X = 11.4 is a gate: a wall below Z = 0.5 and a wall above Z = 2. The marble has to pass between them. A marble that does not get through within 15 seconds counts as stuck.

You have up to 12 planks. A plank is a straight bar, 0.12 thick, fixed in place. You give the two end points of its centre line. Each plank is at most 4 long, stays inside the board, and does not come closer than 0.35 to the marble's starting centre. Planks may touch each other to form a curved track. The marble can roll on the bare floor too.

Physics: friction coefficient 0.5 between marble and planks or floor, bounciness 0.3, linear damping 0.04, angular damping 0.1. There is no extra rolling resistance.

Answer with one JSON object and nothing else:
{"planks": [[x1, z1, x2, z2], ...]}
