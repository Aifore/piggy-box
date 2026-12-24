import { expect, test } from 'vitest'
import { LEVELS } from '../../lib/levels.svelte'
import { makeRound, rises } from './order'

test('套圈从大到小，排队按要求的方向，相邻两个差得够多，托盘是打乱的', () => {
  for (let level = 0; level < LEVELS; level++)
    for (let i = 0; i < 100; i++)
      for (const { kind, sizes, tray } of makeRound(level)) {
        for (let k = 1; k < sizes.length; k++) {
          const step = rises(kind) ? sizes[k] - sizes[k - 1] : sizes[k - 1] - sizes[k]
          expect(step).toBeGreaterThan(sizes.length > 6 ? 0.1 : 0.12)
        }
        expect(Math.max(...sizes)).toBeCloseTo(1)
        expect([...tray].sort()).toEqual([...sizes.keys()])
        expect(tray).not.toEqual([...sizes.keys()])
      }
})
