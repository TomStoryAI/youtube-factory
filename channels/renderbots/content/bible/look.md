# Clanker Studio: look bible

**Toy box.** Real 3D models that AI bots built, in glossy toy colours on a sky-blue stage, always
moving. Around them flat, loud number scenes in the same colours.

## Rules

- **Motion first.** The first picture is the finished thing already running. No intro.
- **Real results only.** The models are the bots' own files. Grey clay means untouched result; colour
  means we animated and lit it in Blender. Say so when it matters.
- **Everything loops.** Clips repeat after one second, 60 pictures. The last shot runs into picture -1 of the first.
- **Numbers to scale.** Bars and areas come from `src/data/eNNN.ts`, never drawn by feel.
- No logos of the tested tools, no purple AI gradients in our own headlines and boards. Glow and neon colours are
  welcome when they are part of what the AI made (human, 2026-12-27).
- 2D worlds are welcome too when the AI built them from code (human, 2026-12-27).

## Colours and type

Ink `#1B2140`, cream `#FBF5E6`, sky `#8CC7FA`, red `#FF5447`, yellow `#FFB829`, green `#24C294`,
blue `#3D80FF`. Headlines and captions Rubik 900, one line on a colour block. Numbers and labels
Space Mono 700.

## Layout (1080×1920, 60 fps)

Source label at 150, headline from 190, picture 480 to 1430, captions above 1590. Keep the right
130 px and the lower 330 px free for the YouTube buttons.

## Where it is

`tools/blender/machine.py` (stage, light, cameras), `src/render/kit.tsx` (clips, headline),
`src/render/scenes/eNNN.tsx` (scenes of an episode).
