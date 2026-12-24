import { expect, test } from 'vitest'
import { LEVELS } from '../../lib/levels.svelte'
import { makeRound, matches, wants, wishName, type Kind } from './pond'

test('池塘里要钓的鱼正好够数', () => {
  for (let level = 0; level < LEVELS; level++)
    for (let i = 0; i < 200; i++)
      for (const wish of makeRound(level)) {
        const { parts, count, fish } = wish
        expect(new Set(parts.map((part) => part.color)).size).toBe(parts.length)
        expect(wishName(wish)).not.toContain('undefined')
        for (const part of parts) {
          expect(fish.filter((each) => matches(part, each))).toHaveLength(part.count)
          if (part.color && part.big !== undefined)
            expect(fish.some((each) => each.color === part.color && each.big !== part.big)).toBe(true)
        }
        expect(parts.reduce((sum, part) => sum + part.count, 0)).toBe(count)
        expect(fish.length).toBeGreaterThan(count + 1)
        expect(fish.length).toBeLessThanOrEqual(12)
        // 看到要的就钓，正好钓完
        const taken: Kind[] = []
        for (const each of fish) if (wants(wish, each, taken)) taken.push(each)
        expect(taken).toHaveLength(count)
      }
})

test('一种钓够了就不再要，另一种还要', () => {
  const red = { color: 'red', big: true } as const
  const green = { color: 'green', big: false } as const
  const wish = { parts: [{ ...red, count: 1 }, { ...green, count: 1 }], count: 2, fish: [] }
  expect(wishName(wish)).toBe('一条红色的大鱼和一条绿色的小鱼')
  expect(wants(wish, red, [])).toBe(true)
  expect(wants(wish, red, [red])).toBe(false)
  expect(wants(wish, green, [red])).toBe(true)
})
