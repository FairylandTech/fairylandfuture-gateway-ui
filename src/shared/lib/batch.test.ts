import { describe, expect, it } from 'vitest';

import { chunk, runWithConcurrency } from './batch';

describe('chunk', () => {
  it('按大小切分', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([], 1000)).toEqual([]);
  });
});

describe('runWithConcurrency', () => {
  it('同时最多 limit 个,结果顺序与输入相同,单个失败不影响其他', async () => {
    let running = 0;
    let maxRunning = 0;
    const progress: number[] = [];
    const results = await runWithConcurrency(
      [1, 2, 3, 4, 5],
      2,
      async (value) => {
        running += 1;
        maxRunning = Math.max(maxRunning, running);
        await new Promise((resolve) => setTimeout(resolve, 5));
        running -= 1;
        if (value === 3) {
          throw new Error('three');
        }
        return value * 10;
      },
      (completed) => progress.push(completed),
    );
    expect(maxRunning).toBe(2);
    expect(results.map((result) => result.status)).toEqual([
      'fulfilled',
      'fulfilled',
      'rejected',
      'fulfilled',
      'fulfilled',
    ]);
    expect(results[0]).toEqual({ status: 'fulfilled', value: 10 });
    expect(progress).toEqual([1, 2, 3, 4, 5]);
  });
});
