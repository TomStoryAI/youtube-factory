Build six chunky toy props for an animated film as one GLB file named `props.glb` in the current folder.

Coordinates: X right, Y back, Z up, 1 unit = 1 metre. The front of every prop faces -Y. The GLB must open in Blender with these same coordinates (the usual Z-up to Y-up conversion on export). Every part is its own mesh object with exactly the name given and is a closed watertight solid. Do not add other objects. Rounded, friendly shapes with bevelled edges and clear colours; each prop must be recognisable at a glance. The parts of a prop touch or overlap slightly, nothing floats.

Every prop must fill its box to within 0.05 (X from-to, Y from-to, Z from-to):

1. Dentist's chair, X -0.45 to 0.45, Y -1.0 to 1.0, Z 0 to 1.5. The patient lies back with the feet towards -Y and the head towards +Y. Parts: `dentist_base` (round foot), `dentist_column`, `dentist_seat`, `dentist_back` (tilted backwards), `dentist_headrest`, `dentist_legrest` (slopes down to the front), `dentist_arm_left`, `dentist_arm_right`.
2. Dentist's drill, X 1.9 to 2.1, Y -0.1 to 0.1, Z 0 to 0.9, tip pointing down. Parts: `drill_handle` (thick, with grip rings), `drill_neck`, `drill_bit` (thin pointed tip, lowest point Z 0).
3. Waiting-room chair, X 3.7 to 4.3, Y -0.3 to 0.3, Z 0 to 0.95. Parts: `chair_seat`, `chair_back`, `chair_legs` (four legs as one object that also reaches the seat).
4. Wooden door with frame, X 5.45 to 6.55, Y -0.12 to 0.12, Z 0 to 2.2. Parts: `door_frame` (an open doorway: two posts and a top), `door_leaf` (fills the doorway, two recessed panels), `door_knob`.
5. Pie in a dish, X 7.7 to 8.3, Y -0.3 to 0.3, Z 0 to 0.28. Parts: `pie_dish` (sloped sides, open on top), `pie_filling`, `pie_lattice` (woven-look strips of dough across the top), `pie_crust` (thick wavy rim).
6. Cake stand, X 9.65 to 10.35, Y -0.35 to 0.35, Z 0 to 0.45. Parts: `stand_foot` (round, turned shape), `stand_plate` (round, with a raised rim).
