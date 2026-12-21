#!/usr/bin/env node
/**
 * Builds the 15 picked shot images and Noah character refs from the
 * user's Downloads folder. Sources are 9:16; detail shots use crops.
 *
 * Usage: node tools/prepare-episode-images.mjs [sourceDir]
 */
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const SRC = process.argv[2] ?? join(homedir(), 'Downloads');

const sources = {
  front: 'Gemini_Generated_Image_kyzkgokyzkgokyzk.jpeg',
  profile: 'Noah.jpeg',
  laughing: 'Noah_laughin.jpeg',
  angry: 'Noah angry.jpeg',
  grilling: 'Noah_Grilling.jpeg',
  arm: 'Noahs_pumped_up_biceps.jpeg',
  flood: 'Bodybuilders Pumping.jpeg',
  dead: 'Noah died.jpeg',
  pump1: 'Noah_First_Pump.jpeg',
  pump2: 'NOAH_second_pump.jpeg',
  spar1: 'Gemini_Generated_Image_ohtj5johtj5johtj.jpeg',
  spar2: 'Noah_keine_spargel.jpeg',
  boot: 'Noah_pumpt_Boot.jpeg',
  salat: 'Noah_pumpt_salat.jpeg',
  dicker: 'Noahs_dicker_bizeps.jpeg',
  himmel: 'Noah_in_den_Himmel.jpeg',
};

for (const [name, file] of Object.entries(sources)) {
  if (!existsSync(join(SRC, file))) {
    console.error(`missing source ${name}: ${join(SRC, file)}`);
    process.exit(1);
  }
}

const RAW = 'episodes/001-die-arche-des-bizeps/work/shots/raw';
const PICKED = 'episodes/001-die-arche-des-bizeps/work/shots/picked';
const REFS = 'content/bible/noah';
mkdirSync(RAW, { recursive: true });
mkdirSync(PICKED, { recursive: true });
mkdirSync(REFS, { recursive: true });

for (const [name, file] of Object.entries(sources)) {
  copyFileSync(join(SRC, file), join(RAW, `${name}.jpeg`));
}

const shots = [
  { id: '01', source: 'front', label: 'front hook' },
  { id: '02', source: 'arm', label: 'pump' },
  { id: '03', source: 'arm', label: 'reveal' },
  { id: '04', source: 'angry', label: 'salad' },
  { id: '05', source: 'pump1', label: 'mass food' },
  { id: '06', source: 'grilling', label: 'animals' },
  { id: '07', source: 'pump2', label: 'second pump' },
  { id: '08', source: 'arm', crop: [700, 600, 750, 1333], label: 'boarding' },
  { id: '09', source: 'angry', label: 'NOAH line' },
  { id: '10', source: 'spar1', crop: [500, 900, 1000, 1778], label: 'Spargel line' },
  { id: '11', source: 'spar2', crop: [500, 800, 1000, 1778], label: 'no legs' },
  { id: '12', source: 'arm', crop: [700, 250, 750, 1333], label: 'carried' },
  { id: '13', source: 'flood', label: 'flood' },
  { id: '14', source: 'flood', crop: [378, 0, 756, 1344], label: 'fist' },
  { id: '15', source: 'flood', label: 'moral' },
  { id: '16', source: 'dead', label: 'sacrifice' },
  { id: '17', source: 'boot', label: 'pump boot' },
  { id: '18', source: 'salat', label: 'pump salat' },
  { id: '19', source: 'dicker', label: 'thick biceps' },
  { id: '20', source: 'himmel', label: 'heaven' },
  { id: '21', source: 'profile', label: 'leg check' },
];

const tiles = [];

for (const shot of shots) {
  const input = join(SRC, sources[shot.source]);
  let pipeline = sharp(input);
  if (shot.crop) {
    const [left, top, width, height] = shot.crop;
    pipeline = pipeline.extract({ left, top, width, height });
  }
  const out = join(PICKED, `${shot.id}.png`);
  await pipeline.resize(1080, 1920, { fit: 'cover' }).png().toFile(out);

  const thumb = await sharp(out).resize(270, 480).png().toBuffer();
  tiles.push({ ...shot, thumb });
  console.log(`${shot.id} <- ${shot.source}${shot.crop ? ' (crop)' : ''} -> ${out}`);
}

const refs = [
  ['front', '01-front.png'],
  ['profile', '03-profile.png'],
  ['laughing', '06-laughing.png'],
  ['angry', '07-furious.png'],
  ['arm', '08-arm-ark.png'],
];

for (const [name, out] of refs) {
  await sharp(join(SRC, sources[name]))
    .resize(1080, 1920, { fit: 'cover' })
    .png()
    .toFile(join(REFS, out));
}

const cols = 5;
const rows = Math.ceil(shots.length / cols);
const canvas = sharp({
  create: {
    width: cols * 270,
    height: rows * 480,
    channels: 3,
    background: '#111111',
  },
});

const composites = [];
tiles.forEach((tile, index) => {
  const left = (index % cols) * 270;
  const top = Math.floor(index / cols) * 480;
  const label = Buffer.from(
    `<svg width="270" height="480" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="416" width="270" height="64" fill="rgba(0,0,0,0.72)"/>
      <text x="10" y="444" font-family="sans-serif" font-size="30" font-weight="bold" fill="#d4af5a">${tile.id}</text>
      <text x="10" y="468" font-family="sans-serif" font-size="18" fill="#f5f0e6">${tile.label}</text>
    </svg>`,
  );
  composites.push({ input: tile.thumb, left, top });
  composites.push({ input: label, left, top });
});

await canvas.composite(composites).png().toFile(`${RAW}/../contact-picked.png`);
console.log(`wrote ${RAW}/../contact-picked.png`);
