You protect an egg from a cat. You cannot test it, so think it through first. Afterwards it is simulated once in a physics engine (rigid bodies, gravity 9.81 m/s²).

THE EGG THAT SURVIVES THE MOST ROUNDS WINS.

Everything is seen from the front. X goes right, Z goes up, units are centimetres.

- The table top is at Z = 0 and runs from X = -30 to X = 30. There is nothing beyond its ends: what goes over the edge falls.
- The egg stands on the table at X = 0. Treat it as a solid cylinder, 12 wide and 18 high, 0.5 kg. You cannot move it.
- You have exactly 10 identical wooden bricks, solid boxes 20 long, 10 high and 20 deep, 1 kg each. You may use fewer.
- Each brick lies "flat" (20 wide in X, 10 high) or stands "up" (10 wide in X, 20 high). You give its centre. All bricks and the egg are in the same plane (Y = 0).
- Bricks must lie completely between X = -30 and X = 30 and below Z = 90. They must not overlap each other, the egg or the table; touching is fine. Nothing is glued.

The cat sits on a shelf high above. In every round it pushes one thing off the shelf. The thing falls straight down without turning; its centre is above X = 2 and its lowest point starts at Z = 150. The things, in this order:

1. ball of yarn: ball, 14 wide, 0.2 kg
2. mug: cylinder, 12 wide, 12 high, 0.5 kg
3. cactus: cylinder, 14 wide, 22 high, 2 kg
4. watermelon: ball, 24 wide, 6 kg
5. television: box, 36 wide, 26 high, 12 deep, 12 kg
6. anvil: box, 26 wide, 18 high, 14 deep, 40 kg
7. washing machine: box, 36 wide, 40 high, 36 deep, 70 kg
8. piano: box, 48 wide, 40 high, 24 deep, 250 kg

After every round everything comes to rest for 2 seconds. Then the thing is taken away, and everything else stays where it is: nothing is repaired.

The egg is lost when anything presses or hits it with more than 300 newtons, when it falls over, or when it leaves the table. The score is the number of rounds it survived; with the same number, the egg that moved less wins.

Physics: friction coefficient 0.5 between all surfaces, no bounce.

Answer with one JSON object and nothing else:
{"bricks": [[x, z, "flat"], [x, z, "up"], ...]}
