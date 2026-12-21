import { expect, it } from 'vitest';
import { mapLimit } from './concurrency';

it('preserves input order while capping concurrency', async () => {
  let running = 0;
  let maxRunning = 0;
  const result = await mapLimit([1, 2, 3, 4, 5, 6, 7], 3, async (item) => {
    running += 1;
    maxRunning = Math.max(maxRunning, running);
    await new Promise((resolve) => setTimeout(resolve, 5));
    running -= 1;
    return item * 10;
  });

  expect(result).toEqual([10, 20, 30, 40, 50, 60, 70]);
  expect(maxRunning).toBeLessThanOrEqual(3);
  expect(maxRunning).toBeGreaterThan(1);
});

it('rejects a limit below one', async () => {
  await expect(mapLimit([1], 0, async (item) => item)).rejects.toThrow(/limit/);
});
