You design a bridge out of steel beams. You cannot test it, so think it through first. Afterwards heavier and heavier trucks drive across.

THE BRIDGE THAT CARRIES THE HEAVIEST TRUCK WINS. The score is the weight of the heaviest truck that gets across before the first beam fails.

Everything is seen from the side. X goes right, Z goes up, units are metres.

- The gap is 12 wide. The road runs at Z = 0 from X = 0 to X = 12. It is already there: 6 road beams, each 2 long, joined at X = 0, 2, 4, 6, 8, 10, 12. They are free and as strong as your beams.
- The bridge rests on the ground at two joints only: (0, 0) is fixed, (12, 0) can slide sideways. Nothing else touches the ground.
- You add straight beams. You give the two end points of each. Beams whose ends are at the same point are joined there by a hinge. Beams that only cross each other are not joined.
- All your beams together may be at most 40 long. Each beam is at most 4 long. All points lie between X = 0 and X = 12 and between Z = -3 and Z = 5.
- The hinges carry no bending. If the bridge can fold up, it scores zero.

Strength of every beam, road beams too: pulled, it fails above 200 kN. Pushed, it fails above 200 kN or above 800 / (length x length) kN, whichever is smaller, because long beams buckle.

The truck has two axles 2 apart and each carries half its weight. It drives slowly from left to right. An axle between two road joints loads both, the nearer one more. The beams' own weight does not count.

Answer with one JSON object and nothing else:
{"beams": [[x1, z1, x2, z2], ...]}
