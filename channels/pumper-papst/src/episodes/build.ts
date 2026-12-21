export const REMOTION_CLI = 'node_modules/@remotion/cli/remotion-cli.js';

/** Node args for a render with an explicit manifest, never Studio defaults. */
export function remotionRenderArgs(manifestPath: string, outPath: string): string[] {
  return [
    REMOTION_CLI,
    'render',
    'src/render/index.ts',
    'Episode',
    outPath,
    `--props=${manifestPath}`,
  ];
}
