Build this marble machine as one GLB file named `machine.glb` in the current folder.

Coordinates: X right, Y back, Z up, 1 unit = 1 metre. The GLB must open in Blender with these same coordinates (the usual Z-up to Y-up conversion on export). Every part is its own mesh object with exactly the name given, a closed watertight solid, with the colour given. Do not add other objects. Curves need at least 48 segments.

Parts:

1. `base`: box, X -4.2 to 6.3, Y -1 to 1, Z 0 to 0.4. Colour 0.10 0.13 0.22.
2. `post_left`: box, X -1.65 to -1.35, Y 0.5 to 0.8, Z 0.4 to 5.6. Colour 0.10 0.13 0.22.
3. `post_right`: box, X 2.85 to 3.15, Y 0.5 to 0.8, Z 0.4 to 7.05. Colour 0.10 0.13 0.22.
4. `ramp_1` to `ramp_4`: sloped channels. Each is a straight bar, 1.0 wide in Y (centred on Y 0), with a rectangular groove 0.64 wide cut along its whole top. The groove floor runs along the line given (at Y 0). Measured vertically in Z, the bar reaches 0.25 below the floor line and 0.20 above it. The ends are cut vertically at the given X values.
   - `ramp_1`: from (X 0.7, Z 5.50) to (X -2.9, Z 5.05). Colour 1.00 0.36 0.30.
   - `ramp_2`: from (X -3.8, Z 4.15) to (X -0.6, Z 3.70). Colour 1.00 0.72 0.20.
   - `ramp_3`: from (X 0.2, Z 2.78) to (X -2.9, Z 2.35). Colour 0.20 0.78 0.62.
   - `ramp_4`: from (X -3.8, Z 1.47) to (X 3.0, Z 1.20). Colour 0.30 0.55 1.00.
5. `wheel`: disc with its axis along Y, centre (3, 0, 4), radius 2.5, thickness 0.7. Cut through it along Y: 12 round notches of radius 0.34 centred exactly on the rim, every 30 degrees starting at the +X side; 6 round holes of radius 0.45 centred 1.4 from the middle, every 60 degrees starting at the +X side; one centre hole of radius 0.2. Colour 0.96 0.94 0.88.
6. `axle`: cylinder along Y, centre line through (3, 0, 4), radius 0.18, Y -0.6 to 0.6. Colour 1.00 0.72 0.20.
7. `guard`: half ring around the wheel on its +X side only (X 3 and above), centre (3, 0, 4), inner radius 2.85, outer radius 3.05, Y -0.5 to 0.5. Colour 0.30 0.55 1.00.
8. `marble`: sphere of radius 0.3, centre (3, 0, 6.5). Colour 1.00 0.36 0.30.

Check your own result before you finish. When `machine.glb` is right, reply with DONE.
