import { execFileSync } from 'node:child_process';
import { chmodSync, mkdirSync } from 'node:fs';
import { userInfo } from 'node:os';

export type RunCommand = (command: string, args: string[]) => void;

const run: RunCommand = (command, args) => {
  execFileSync(command, args, { stdio: 'pipe', windowsHide: true });
};

/**
 * Creates `dir` and lets only the current user (and Windows itself) read it.
 * File modes such as 0600 do nothing on Windows, so the folder rights are set there instead;
 * files inside inherit them. Throws when that fails, so nothing secret is saved unprotected.
 */
export function ensurePrivateDir(
  dir: string,
  platform: NodeJS.Platform = process.platform,
  runCommand: RunCommand = run,
): void {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (platform !== 'win32') {
    chmodSync(dir, 0o700);
    return;
  }
  const domain = process.env.USERDOMAIN;
  const user = domain ? `${domain}\\${userInfo().username}` : userInfo().username;
  // *S-1-5-18 is the SYSTEM account in every display language.
  const grants = [`${user}:(OI)(CI)F`, '*S-1-5-18:(OI)(CI)F'];
  try {
    runCommand('icacls', [dir, '/inheritance:r', '/grant:r', ...grants]);
  } catch {
    throw new Error(`could not restrict access to ${dir}; nothing was saved`);
  }
}
