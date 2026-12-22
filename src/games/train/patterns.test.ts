import { expect, test } from 'vitest'
import { LEVELS } from '../../lib/levels.svelte'
import { makeRound, sameLoad } from './patterns'

test('空车厢前面已经完整出现过一遍规律，答案都在选项里', () => {
  for (let level = 0; level < LEVELS; level++)
    for (let i = 0; i < 50; i++)
      for (const { wagons, gaps, choices } of makeRound(level)) {
        const kinds = wagons.filter((w, at) => wagons.findIndex((v) => sameLoad(v, w)) === at)
        const shown = wagons.slice(0, gaps[0])
        for (const kind of kinds) {
          expect(shown.some((w) => sameLoad(w, kind))).toBe(true)
          expect(choices.some((c) => sameLoad(c, kind))).toBe(true)
        }
        expect(gaps).toEqual([...gaps].sort((a, b) => a - b))
        choices.forEach((c, at) => expect(choices.findIndex((d) => sameLoad(c, d))).toBe(at))
      }
})
