import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';

export interface RemotionRenderOptions {
  root: string;
  renderEntry: string;
  compositionId: string;
}

/** Resolves Remotion's CLI binary from the channel folder (npm hoists it to the repo root). */
export function remotionCli(root: string): string {
  const require = createRequire(resolve(root, 'package.json'));
  const pkgPath = require.resolve('@remotion/cli/package.json');
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as {
    bin?: string | Record<string, string>;
  };
  const bin = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin?.remotion;
  if (!bin) throw new Error(`@remotion/cli has no remotion binary in ${pkgPath}`);
  const cli = resolve(dirname(pkgPath), bin);
  if (!existsSync(cli)) throw new Error(`Remotion CLI not found: ${cli}`);
  return cli;
}

/** Node args for a render with an explicit manifest, never Studio defaults. */
export function remotionRenderArgs(
  manifestPath: string,
  outPath: string,
  options: RemotionRenderOptions,
): string[] {
  return [
    remotionCli(options.root),
    'render',
    options.renderEntry,
    options.compositionId,
    outPath,
    `--props=${manifestPath}`,
  ];
}

/** ffmpeg args that turn a finished picture sequence into the silent film; every picture must be there. */
export function framesRenderArgs(dir: string, durationSec: number, outPath: string): string[] {
  const names = existsSync(dir) ? readdirSync(dir).filter((name) => /^f_\d{4}\.jpg$/.test(name)) : [];
  const have = new Set(names);
  const total = Math.round(durationSec * 30);
  const missing = Array.from({ length: total }, (_, i) => `f_${String(i).padStart(4, '0')}.jpg`).filter(
    (name) => !have.has(name),
  );
  if (missing.length > 0) {
    throw new Error(`${dir}: ${missing.length} of ${total} pictures missing, first ${missing[0]}`);
  }
  if (have.size !== total) throw new Error(`${dir}: ${have.size} pictures, expected ${total}`);
  return [
    ['-hide_banner', '-loglevel', 'error', '-y'],
    ['-framerate', '30', '-i', join(dir, 'f_%04d.jpg'), '-an'],
    ['-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p'],
    ['-c:v', 'libx264', '-preset', 'medium', '-crf', '14'],
    // First and last pictures are key frames of the same quality: paper grain must not flicker where the film starts again.
    ['-force_key_frames', `expr:eq(n,0)+eq(n,${total - 3})`],
    ['-x264-params', `zones=0,2,crf=4/${total - 3},${total - 1},crf=4`],
    ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv'],
    ['-movflags', '+faststart', outPath],
  ].flat();
}
