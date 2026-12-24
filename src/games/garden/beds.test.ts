import { expect, test } from 'vitest'
import { LEVELS } from '../../lib/levels.svelte'
import { makeRound } from './beds'

test('牌子上的菜都有种子，每种都用得上，毛毛虫不会每块地都有', () => {
  for (let level = 0; level < LEVELS; level++)
    for (let i = 0; i < 50; i++) {
      const { seeds, plots } = makeRound(level)
      expect(new Set(seeds).size).toBe([3, 3, 3, 3, 3, 3, 4, 4, 5, 4, 5, 6][level])
      expect(plots.length).toBeGreaterThanOrEqual(3)
      expect(plots.length).toBeLessThanOrEqual(8)
      expect(plots.filter((plot) => plot.bug).length).toBeLessThan(plots.length)
      const signs = plots.map((plot) => plot.sign).filter((sign) => sign !== null)
      if (signs.length > 0) expect(new Set(signs)).toEqual(new Set(seeds))
    }
})
