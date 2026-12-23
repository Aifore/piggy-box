import { expect, test } from 'vitest'
import { LEVELS } from '../../lib/levels.svelte'
import { looks, makeRound } from './places'

test('每个小动物去不同的地方，红绿灯和看左右都会练到', () => {
  for (let level = 0; level < LEVELS; level++)
    for (let i = 0; i < 50; i++) {
      const round = makeRound(level)
      expect(looks(round[0].kind)).toEqual([])
      expect(round.some((trip) => looks(trip.kind)[0] === 'left')).toBe(true)
      expect(new Set(round.map((trip) => trip.animal)).size).toBe(round.length)
      expect(new Set(round.map((trip) => trip.place)).size).toBe(round.length)
    }
})
