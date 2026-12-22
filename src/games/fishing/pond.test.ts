import { expect, test } from 'vitest'
import { LEVELS } from '../../lib/levels.svelte'
import { makeRound, matches } from './pond'

test('池塘里要钓的鱼正好够数', () => {
  for (let level = 0; level < LEVELS; level++)
    for (let i = 0; i < 200; i++)
      for (const wish of makeRound(level)) {
        expect(wish.fish.filter((fish) => matches(wish, fish))).toHaveLength(wish.count)
        expect(wish.fish.length).toBeGreaterThan(wish.count + 1)
        if (wish.color && wish.big !== undefined)
          expect(wish.fish.some((fish) => fish.color === wish.color && fish.big !== wish.big)).toBe(true)
      }
})
