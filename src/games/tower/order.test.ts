import { expect, test } from 'vitest'
import { LEVELS } from '../../lib/levels.svelte'
import { makeRound } from './order'

test('套圈从大到小，排队按要求的方向，相邻两个差得够多，托盘是打乱的', () => {
  for (let level = 0; level < LEVELS; level++)
    for (let i = 0; i < 100; i++)
      for (const { kind, sizes, tray } of makeRound(level)) {
        for (let k = 1; k < sizes.length; k++) {
          const step = kind !== 'line' ? sizes[k - 1] - sizes[k] : sizes[k] - sizes[k - 1]
          expect(step).toBeGreaterThan(0.12)
        }
        expect(Math.max(...sizes)).toBeCloseTo(1)
        expect([...tray].sort()).toEqual([...sizes.keys()])
        expect(tray).not.toEqual([...sizes.keys()])
      }
})
