// Wissens-Walter channel art: avatar (1080×1080) + banner (2048×1152) in the
// Wissens-Walter gouache palette. Pure SVG → PNG (sharp), no AI spend.
// Host = anthropomorphic WALRUS professor (redesign 2026-12-19).
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { channelDir, loadChannel } from '../../packages/platforms/tools/channel/config.mjs';

const C = {
  mustard: '#E0A526',
  teal: '#1F5C63',
  tealDark: '#17474D',
  cream: '#F4E9D2',
  tomato: '#D6452F',
  ink: '#1E1B18',
  walrus: '#8B7F76',
  walrusDark: '#6F655E',
  moustache: '#EFE4C8',
  tusk: '#F8F1DD',
  blue: '#2F6FB3',
};

/** Walter emblem: flat-gouache walrus professor in a circle, drawn in SVG. */
function walterEmblem(cx, cy, r) {
  const s = r / 100; // emblem drawn in a 100-unit radius coordinate space
  const X = (x) => (cx + x * s).toFixed(1);
  const Y = (y) => (cy + y * s).toFixed(1);
  const P = (x, y) => `${X(x)} ${Y(y)}`;
  const stroke = (w = 4) =>
    `stroke="${C.ink}" stroke-width="${w * s}" stroke-linejoin="round" stroke-linecap="round"`;
  return `
  <g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.teal}"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.94}" fill="none" stroke="${C.mustard}" stroke-width="${r * 0.05}"/>
    <!-- shoulders / tweed professor jacket -->
    <path d="M ${P(-84, 98)} Q ${P(-78, 56)} ${P(-32, 46)} L ${P(32, 46)} Q ${P(78, 56)} ${P(84, 98)} Z" fill="${C.mustard}" ${stroke(5)}/>
    <!-- shirt -->
    <path d="M ${P(-22, 48)} L ${P(0, 76)} L ${P(22, 48)} Z" fill="${C.cream}" ${stroke(4)}/>
    <!-- bow tie -->
    <path d="M ${P(0, 64)} L ${P(-24, 52)} L ${P(-24, 76)} Z" fill="${C.tealDark}" ${stroke()}/>
    <path d="M ${P(0, 64)} L ${P(24, 52)} L ${P(24, 76)} Z" fill="${C.tealDark}" ${stroke()}/>
    <circle cx="${X(0)}" cy="${Y(64)}" r="${5.5 * s}" fill="${C.tealDark}" ${stroke(3.5)}/>
    <!-- enamel pin -->
    <circle cx="${X(42)}" cy="${Y(72)}" r="${5.5 * s}" fill="${C.blue}" ${stroke(3.5)}/>
    <!-- pencil tucked behind the ear / top-left of the head -->
    <g transform="rotate(-20 ${X(-48)} ${Y(-42)})">
      <rect x="${X(-78)}" y="${Y(-47)}" width="${60 * s}" height="${10 * s}" rx="${2 * s}" fill="${C.mustard}" ${stroke(3.5)}/>
      <rect x="${X(-78)}" y="${Y(-47)}" width="${9 * s}" height="${10 * s}" rx="${2 * s}" fill="${C.tomato}" ${stroke(3)}/>
      <path d="M ${P(-18, -47)} L ${P(-8, -42)} L ${P(-18, -37)} Z" fill="${C.cream}" ${stroke(3)}/>
    </g>
    <!-- walrus head -->
    <ellipse cx="${X(0)}" cy="${Y(-8)}" rx="${56 * s}" ry="${50 * s}" fill="${C.walrus}" ${stroke(5)}/>
    <!-- forehead wrinkles -->
    <path d="M ${P(-20, -46)} Q ${P(0, -51)} ${P(20, -46)}" fill="none" stroke="${C.walrusDark}" stroke-width="${3 * s}" stroke-linecap="round"/>
    <path d="M ${P(-14, -40)} Q ${P(0, -43)} ${P(14, -40)}" fill="none" stroke="${C.walrusDark}" stroke-width="${2.5 * s}" stroke-linecap="round"/>
    <!-- eyes -->
    <circle cx="${X(-21)}" cy="${Y(-14)}" r="${4.2 * s}" fill="${C.ink}"/>
    <circle cx="${X(21)}" cy="${Y(-14)}" r="${4.2 * s}" fill="${C.ink}"/>
    <circle cx="${X(-22.5)}" cy="${Y(-15.5)}" r="${1.3 * s}" fill="${C.cream}"/>
    <circle cx="${X(19.5)}" cy="${Y(-15.5)}" r="${1.3 * s}" fill="${C.cream}"/>
    <!-- bushy cream eyebrows -->
    <path d="M ${P(-39, -34)} Q ${P(-26, -43)} ${P(-8, -35)}" fill="none" stroke="${C.moustache}" stroke-width="${7 * s}" stroke-linecap="round"/>
    <path d="M ${P(8, -35)} Q ${P(26, -43)} ${P(39, -34)}" fill="none" stroke="${C.moustache}" stroke-width="${7 * s}" stroke-linecap="round"/>
    <!-- round brass glasses -->
    <circle cx="${X(-21)}" cy="${Y(-14)}" r="${15 * s}" fill="${C.cream}" fill-opacity="0.22" stroke="${C.ink}" stroke-width="${4.5 * s}"/>
    <circle cx="${X(21)}" cy="${Y(-14)}" r="${15 * s}" fill="${C.cream}" fill-opacity="0.22" stroke="${C.ink}" stroke-width="${4.5 * s}"/>
    <path d="M ${P(-6, -14)} L ${P(6, -14)}" fill="none" stroke="${C.ink}" stroke-width="${4.5 * s}" stroke-linecap="round"/>
    <path d="M ${P(-36, -15)} L ${P(-52, -19)} M ${P(36, -15)} L ${P(52, -19)}" fill="none" stroke="${C.ink}" stroke-width="${4 * s}" stroke-linecap="round"/>
    <!-- nose -->
    <ellipse cx="${X(0)}" cy="${Y(4)}" rx="${7 * s}" ry="${4.5 * s}" fill="${C.walrusDark}" ${stroke(3)}/>
    <!-- whisker dots -->
    <g fill="${C.ink}" opacity="0.55">
      <circle cx="${X(-15)}" cy="${Y(11)}" r="${1.6 * s}"/><circle cx="${X(-24)}" cy="${Y(14)}" r="${1.6 * s}"/>
      <circle cx="${X(-11)}" cy="${Y(17)}" r="${1.6 * s}"/><circle cx="${X(15)}" cy="${Y(11)}" r="${1.6 * s}"/>
      <circle cx="${X(24)}" cy="${Y(14)}" r="${1.6 * s}"/><circle cx="${X(11)}" cy="${Y(17)}" r="${1.6 * s}"/>
    </g>
    <!-- tusks (under the moustache) -->
    <path d="M ${P(-16, 30)} Q ${P(-19, 46)} ${P(-14, 59)} Q ${P(-9, 64)} ${P(-6, 57)} Q ${P(-5, 43)} ${P(-8, 32)} Z" fill="${C.tusk}" ${stroke(4)}/>
    <path d="M ${P(16, 30)} Q ${P(19, 46)} ${P(14, 59)} Q ${P(9, 64)} ${P(6, 57)} Q ${P(5, 43)} ${P(8, 32)} Z" fill="${C.tusk}" ${stroke(4)}/>
    <!-- big bushy cream-white walrus moustache -->
    <path d="M ${P(0, 19)} Q ${P(-14, 7)} ${P(-34, 14)} Q ${P(-46, 21)} ${P(-40, 31)} Q ${P(-29, 40)} ${P(-14, 35)} Q ${P(-4, 33)} ${P(0, 25)} Z" fill="${C.moustache}" ${stroke(4.5)}/>
    <path d="M ${P(0, 19)} Q ${P(14, 7)} ${P(34, 14)} Q ${P(46, 21)} ${P(40, 31)} Q ${P(29, 40)} ${P(14, 35)} Q ${P(4, 33)} ${P(0, 25)} Z" fill="${C.moustache}" ${stroke(4.5)}/>
    <!-- gentle smile under the moustache -->
    <path d="M ${P(-10, 42)} Q ${P(0, 48)} ${P(10, 42)}" fill="none" stroke="${C.ink}" stroke-width="${3.2 * s}" stroke-linecap="round"/>
  </g>`;
}

export function avatarSvg(_channel) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
    <rect width="1080" height="1080" fill="${C.mustard}"/>
    <circle cx="540" cy="540" r="500" fill="${C.cream}"/>
    ${walterEmblem(540, 540, 470)}
  </svg>`;
}

export function bannerSvg(channel) {
  const name = (channel.name || 'Channel').toUpperCase();
  const tagline = channel.tagline || 'Der wahre Grund hinter deinem Alltag.';
  const sub = 'Psychologie · Alltag · Wissenschaft';
  const rays = Array.from({ length: 12 }, (_, i) => {
    const angle = (i * 30 * Math.PI) / 180;
    const x1 = 300 + Math.cos(angle) * 140;
    const y1 = 230 + Math.sin(angle) * 140;
    const x2 = 300 + Math.cos(angle) * 250;
    const y2 = 230 + Math.sin(angle) * 250;
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.mustard}" stroke-width="20" stroke-linecap="round" opacity="0.55"/>`;
  }).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="1152" viewBox="0 0 2048 1152">
    <rect width="2048" height="1152" fill="${C.teal}"/>
    <circle cx="370" cy="560" r="330" fill="${C.tealDark}"/>
    <svg x="60" y="250" width="620" height="620" viewBox="0 0 620 620">${walterEmblem(310, 310, 290)}</svg>
    ${rays}
    <!-- paper card with wordmark, kept inside the 1235×338 TV safe area (x 407–1642, y 407–745) -->
    <rect x="690" y="402" width="930" height="348" rx="34" fill="${C.cream}" stroke="${C.ink}" stroke-width="10"/>
    <text x="1155" y="540" text-anchor="middle" font-family="Arial Black, Impact, Arial, sans-serif" font-weight="900" font-size="78" fill="${C.ink}" letter-spacing="1">${name}</text>
    <rect x="880" y="572" width="540" height="12" rx="6" fill="${C.tomato}"/>
    <text x="1155" y="648" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="44" fill="${C.teal}">${tagline}</text>
    <text x="1155" y="710" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="29" fill="${C.ink}" letter-spacing="3">${sub}</text>
    <!-- doorway motif, bottom right -->
    <g transform="translate(1640 790)">
      <rect x="0" y="0" width="210" height="300" rx="10" fill="${C.mustard}" stroke="${C.ink}" stroke-width="10"/>
      <rect x="26" y="24" width="158" height="262" rx="6" fill="${C.cream}" stroke="${C.ink}" stroke-width="8"/>
      <path d="M 26 24 L 132 60 L 132 286 L 26 286 Z" fill="${C.tomato}" stroke="${C.ink}" stroke-width="8" stroke-linejoin="round"/>
      <circle cx="112" cy="176" r="10" fill="${C.mustard}" stroke="${C.ink}" stroke-width="6"/>
      <!-- lightbulb -->
      <g transform="translate(230 70)">
        <circle cx="0" cy="0" r="62" fill="${C.mustard}" stroke="${C.ink}" stroke-width="10"/>
        <rect x="-22" y="56" width="44" height="30" rx="8" fill="${C.cream}" stroke="${C.ink}" stroke-width="8"/>
        <path d="M -18 -6 Q 0 -34 18 -6" fill="none" stroke="${C.ink}" stroke-width="8" stroke-linecap="round"/>
      </g>
    </g>
    <!-- bottom stripe -->
    <rect x="0" y="1090" width="2048" height="62" fill="${C.mustard}"/>
  </svg>`;
}

export async function generateAssets(slug, { force = false } = {}) {
  const channel = loadChannel(slug);
  const outDir = join(channelDir(slug), 'assets');
  const files = ['avatar.svg', 'banner.svg', 'avatar.png', 'banner.png'].map((file) =>
    join(outDir, file),
  );
  if (!force) {
    const existing = files.find((file) => existsSync(file));
    if (existing) {
      throw new Error(
        `channel assets already exist for ${slug}: ${existing} (pass --force to overwrite)`,
      );
    }
  }
  mkdirSync(outDir, { recursive: true });
  const avatarSvgText = avatarSvg(channel);
  const bannerSvgText = bannerSvg(channel);
  writeFileSync(join(outDir, 'avatar.svg'), avatarSvgText);
  writeFileSync(join(outDir, 'banner.svg'), bannerSvgText);
  const avatar = join(outDir, 'avatar.png');
  const banner = join(outDir, 'banner.png');
  await sharp(Buffer.from(avatarSvgText)).png().toFile(avatar);
  await sharp(Buffer.from(bannerSvgText)).png().toFile(banner);
  return { avatar, banner };
}

const isDirectRun = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const slug = args.find((arg) => !arg.startsWith('--')) ?? 'wissens-walter';
  generateAssets(slug, { force })
    .then((assets) => console.log(`${slug}: ${assets.avatar} | ${assets.banner}`))
    .catch((error) => {
      console.error(`error: ${error instanceof Error ? error.message : error}`);
      process.exit(1);
    });
}
