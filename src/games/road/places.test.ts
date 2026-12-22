import { expect, test } from 'vitest'
import { makeRound } from './places'

test('每个小动物去不同的地方，红绿灯和看左右都会练到', () => {
  for (let level = 0; level < 3; level++)
    for (let i = 0; i < 50; i++) {
      const round = makeRound(level)
      expect(round[0].kind).toBe('light')
      expect(round.some((trip) => trip.kind === 'look')).toBe(true)
      expect(new Set(round.map((trip) => trip.animal)).size).toBe(round.length)
      expect(new Set(round.map((trip) => trip.place)).size).toBe(round.length)
    }
})
