Sculta-Pipe, one page. Z up, metres, angles in degrees. `#` starts a comment.
A part is `name = expr | op | op`. Names starting with `_` are helpers and are not exported. `def f(a, b=1) = expr`. Lists: `[expr for i in range(n)]`. A list of solids given to add, cut or union counts as one solid. Maths: + - * / sqrt sin cos pi (sin and cos take radians).

Solids, centred on the origin unless placed with `at=(x,y,z)`; `z0=Z` puts the underside at Z:
box(sx,sy,sz)  cyl(r,h,segs=48,axis=x|y|z)  cone(r_bottom,r_top,h)  sphere(r)  torus(R,r)  pipe(r_outer,r_inner,h)
revolve([(r,z),...],segs=64)   lathe around Z; an open profile closes to r=0; for a bowl or ring repeat the first point at the end
extrude2d([(x,y),...],z0,z1)   tube([(x,y,z),...],r=0.05)

Operations: add(b)  cut(b, at=[(x,y,z),...])  intersect(b)  move(x,y,z)  rot(rx,ry,rz) turns around the origin, so turn first and then move  scale(sx,sy,sz)
bevel(vertical|top_rim|bottom_rim|sharp|all, width, segs=3)   bevel before cutting or turning; the width must be less than half the thinnest side
shell(thickness, open_top=true)  subsurf(levels=1)
mat("unique_name", color=(r,g,b), roughness=0.5)   last step of every part

Rules: joined solids overlap by about 0.02, never just touch. Cutters are longer than what they cut. Do not use `at=[...]` for joining; use union([...]).

Example:
_leg = cyl(0.03, 0.45, z0=0)
stool_legs = union([_leg | move(0.2*cos(2*pi*i/3), 0.2*sin(2*pi*i/3), 0) for i in range(3)]) | mat("wood", color=(0.6,0.4,0.2))
stool_seat = cyl(0.3, 0.08, z0=0.43) | bevel(sharp, 0.02, segs=3) | mat("red", color=(0.9,0.2,0.2))
