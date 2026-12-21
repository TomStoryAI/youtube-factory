import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  acquireLock,
  isLockAlive,
  isPageBusyState,
  pickTarget,
  portCandidates,
  releaseLock,
} from './cdp.mjs';

const port = (p, overrides = {}) => ({
  port: p,
  reachable: true,
  hasGeminiPage: true,
  signedIn: true,
  ...overrides,
});

const target = (p, id, overrides = {}) => ({
  port: p,
  targetId: id,
  wsUrl: `ws://127.0.0.1:${p}/devtools/page/${id}`,
  locked: false,
  busy: false,
  limitShown: false,
  signedOut: false,
  ...overrides,
});

describe('portCandidates', () => {
  it('puts the preferred port first and fills the range without duplicates', () => {
    expect(portCandidates(9223, 9222, 4)).toEqual([9223, 9222, 9224, 9225]);
    expect(portCandidates(9222, 9222, 3)).toEqual([9222, 9223, 9224]);
  });
});

describe('isPageBusyState', () => {
  it('treats a running Gemini response (stop button) as busy', () => {
    expect(isPageBusyState({ stop: true, limitShown: false })).toBe(true);
    expect(isPageBusyState({ stop: false, limitShown: false })).toBe(false);
    expect(isPageBusyState(null)).toBe(false);
  });

  it('treats an active Nano Banana generation veil as busy while no response is ready', () => {
    expect(isPageBusyState({ stop: false, veil: true, ready: false })).toBe(true);
    expect(isPageBusyState({ stop: false, veil: false, generatingText: true, ready: false })).toBe(
      true,
    );
  });

  it('does not treat a finished response with a stuck veil as busy', () => {
    expect(isPageBusyState({ stop: false, veil: true, ready: true })).toBe(false);
  });
});

describe('pickTarget', () => {
  const candidates = [9222, 9223, 9224];

  it('uses a free Gemini tab on the preferred Chrome', () => {
    const statuses = {
      ports: [
        port(9222),
        port(9223, { reachable: false, hasGeminiPage: false, signedIn: false }),
        port(9224, { reachable: false, hasGeminiPage: false, signedIn: false }),
      ],
      targets: [target(9222, 'T1')],
    };
    expect(pickTarget(statuses, candidates)).toEqual({ action: 'use', port: 9222, targetId: 'T1' });
  });

  it('opens a new window when the existing Gemini tab is busy or locked', () => {
    const statuses = {
      ports: [port(9222)],
      targets: [target(9222, 'T1', { busy: true })],
    };
    expect(pickTarget(statuses, candidates)).toEqual({
      action: 'newtab',
      port: 9222,
      targetId: null,
    });
    const locked = { ports: [port(9222)], targets: [target(9222, 'T1', { locked: true })] };
    expect(pickTarget(locked, candidates)).toEqual({
      action: 'newtab',
      port: 9222,
      targetId: null,
    });
  });

  it('picks a free second tab on the same Chrome before opening another window', () => {
    const statuses = {
      ports: [port(9222)],
      targets: [target(9222, 'T1', { locked: true }), target(9222, 'T2')],
    };
    expect(pickTarget(statuses, candidates)).toEqual({ action: 'use', port: 9222, targetId: 'T2' });
  });

  it('uses a free Gemini tab on another port', () => {
    const statuses = {
      ports: [port(9222), port(9223)],
      targets: [target(9222, 'T1', { busy: true }), target(9223, 'T9')],
    };
    expect(pickTarget(statuses, candidates)).toEqual({ action: 'use', port: 9223, targetId: 'T9' });
  });

  it('skips signed-out Gemini pages and does not open windows in a signed-out Chrome', () => {
    const statuses = {
      ports: [port(9222, { signedIn: false })],
      targets: [target(9222, 'T1', { signedOut: true })],
    };
    expect(pickTarget(statuses, candidates)).toEqual({
      action: 'launch',
      port: 9223,
      targetId: null,
    });
  });

  it('launches Chrome on the preferred port when nothing is running', () => {
    const statuses = {
      ports: candidates.map((p) =>
        port(p, { reachable: false, hasGeminiPage: false, signedIn: false }),
      ),
      targets: [],
    };
    expect(pickTarget(statuses, candidates)).toEqual({
      action: 'launch',
      port: 9222,
      targetId: null,
    });
  });

  it('reports the account-wide limit instead of opening another window', () => {
    const statuses = {
      ports: [port(9222)],
      targets: [target(9222, 'T1', { limitShown: true })],
    };
    expect(pickTarget(statuses, candidates)).toEqual({
      action: 'limit',
      port: 9222,
      targetId: 'T1',
    });
  });

  it('returns none when every port is occupied and no window can be opened', () => {
    const statuses = {
      ports: [
        port(9222, { signedIn: false }),
        port(9223, { hasGeminiPage: false }),
        port(9224, { hasGeminiPage: false }),
      ],
      targets: [target(9222, 'T1', { signedOut: true })],
    };
    expect(pickTarget(statuses, candidates)).toEqual({
      action: 'none',
      port: null,
      targetId: null,
    });
  });
});

describe('lock files', () => {
  let dir;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'gemini-cdp-lock-test-'));
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('grants one lock per target at a time and releases it', () => {
    expect(acquireLock('9222-T1', { purpose: 'a' }, dir)).toBe(true);
    expect(isLockAlive('9222-T1', dir)).toBe(true);
    expect(acquireLock('9222-T1', { purpose: 'b' }, dir)).toBe(false);
    expect(acquireLock('9222-T2', { purpose: 'b' }, dir)).toBe(true);
    releaseLock('9222-T1', dir);
    expect(isLockAlive('9222-T1', dir)).toBe(false);
    expect(acquireLock('9222-T1', { purpose: 'c' }, dir)).toBe(true);
  });

  it('treats a lock from a dead pid as stale', () => {
    writeFileSync(join(dir, '9222-T1.lock'), JSON.stringify({ pid: 999999999, startedAt: 0 }));
    expect(isLockAlive('9222-T1', dir)).toBe(false);
    expect(acquireLock('9222-T1', { purpose: 'a' }, dir)).toBe(true);
  });
});
