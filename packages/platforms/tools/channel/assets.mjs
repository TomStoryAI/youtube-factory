// Neutral channel art generator: avatar (1080×1080) + banner (2048×1152)
// from the channel name and the default neutral theme. Pure SVG → PNG (sharp).
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { channelDir, loadChannel } from './config.mjs';

const THEME = {
  background: '#0f172a',
  surface: '#1e293b',
  accent: '#fbbf24',
  text: '#f8fafc',
  muted: '#94a3b8',
};

const esc = (text) =>
  String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function initials(name) {
  const words = String(name ?? '')
    .split(/\s+/)
    .map((word) => [...word].filter((char) => /[\p{L}\p{N}]/u.test(char)))
    .filter((chars) => chars.length > 0);
  if (words.length === 0) return 'C';
  if (words.length === 1) return words[0].slice(0, 2).join('').toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

/** Shrinks long names so they stay inside YouTube's 1235 px banner safe area. */
function bannerFontSize(name) {
  return Math.min(118, Math.floor(1235 / ([...name].length * 0.75)));
}

export function avatarSvg(channel) {
  const monogram = esc(initials(channel.name));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
  <rect width="1080" height="1080" fill="${THEME.background}"/>
  <circle cx="540" cy="540" r="440" fill="${THEME.surface}"/>
  <circle cx="540" cy="540" r="440" fill="none" stroke="${THEME.accent}" stroke-width="14"/>
  <circle cx="860" cy="220" r="70" fill="${THEME.accent}" opacity="0.85"/>
  <text x="540" y="565" text-anchor="middle" dominant-baseline="middle"
    font-family="Arial Black, Impact, Arial, sans-serif" font-weight="900"
    font-size="300" fill="${THEME.text}" letter-spacing="8">${monogram}</text>
  <rect x="360" y="820" width="360" height="18" rx="9" fill="${THEME.accent}"/>
</svg>`;
}

export function bannerSvg(channel) {
  const title = (channel.name || 'Channel').toUpperCase();
  const name = esc(title);
  const subtitle = esc(channel.tagline || channel.description || channel.handle || '');
  const rays = Array.from({ length: 7 }, (_, i) => {
    const x = 140 + i * 64;
    const height = 110 + (i % 3) * 46;
    return `<rect x="${x}" y="940" width="26" height="${height}" rx="13" fill="${THEME.accent}" opacity="${0.25 + (i % 2) * 0.25}"/>`;
  }).join('\n  ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="1152" viewBox="0 0 2048 1152">
  <rect width="2048" height="1152" fill="${THEME.background}"/>
  <circle cx="1730" cy="250" r="260" fill="${THEME.surface}"/>
  <circle cx="1730" cy="250" r="260" fill="none" stroke="${THEME.accent}" stroke-width="16" opacity="0.7"/>
  <rect x="110" y="250" width="1828" height="560" rx="42" fill="${THEME.surface}" stroke="${THEME.accent}" stroke-width="8"/>
  <text x="1024" y="500" text-anchor="middle"
    font-family="Arial Black, Impact, Arial, sans-serif" font-weight="900"
    font-size="${bannerFontSize(title)}" fill="${THEME.text}" letter-spacing="2">${name}</text>
  <rect x="720" y="560" width="608" height="14" rx="7" fill="${THEME.accent}"/>
  <text x="1024" y="670" text-anchor="middle"
    font-family="Arial, Helvetica, sans-serif" font-weight="700"
    font-size="46" fill="${THEME.muted}">${subtitle}</text>
  ${rays}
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
