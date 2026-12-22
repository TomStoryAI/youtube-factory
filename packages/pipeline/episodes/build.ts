import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';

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
