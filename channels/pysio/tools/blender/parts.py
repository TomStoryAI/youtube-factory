"""What a scene consists of. scene.py of every scene offers PARTS = {name: Part(...)}, in the order of the film."""
import dataclasses
import typing

RATE = 60                               # pictures per second (user's wish, 2026-12-30; 30 before). After a change render the camera paths of the rooms again (plate_move.py, plate_playroom.py)
BED_GLIDE = 2.5                         # seconds the camera needs from the wide view of the bedroom to the bed
FULL = (960, 540, 1.0)                  # camera: middle x, middle y, zoom


@dataclasses.dataclass
class Part:
    seconds: float
    draw: typing.Callable               # draw(t, M): everything that moves
    view: typing.Callable = None        # view(t) -> name of a room picture in rooms.py; None: the scene draws everything itself
    camera: list = None                 # [(time, (x, y, zoom)), ...]
    camera_from: float = 0.0            # added to the time when the camera table is read (one move over two parts)
    under: typing.Callable = None       # under(t) -> True while he stands in front of the room's foreground
    still: typing.Callable = None       # still(M): only for scenes that draw everything themselves

    @property
    def pictures(self):
        return round(self.seconds * RATE)
