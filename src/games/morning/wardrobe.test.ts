import { expect, test } from 'vitest'
import { LEVELS } from '../../lib/levels.svelte'
import { makeOutfit, suits } from './wardrobe'

test('要穿的都在架子上，都适合今天的天气', () => {
  for (let level = 0; level < LEVELS; level++)
    for (let i = 0; i < 60; i++) {
      const { weather, wear, rack, card } = makeOutfit(level)
      expect(new Set(rack).size).toBe(rack.length)
      expect(rack.length).toBeLessThanOrEqual(6)
      expect(wear.length).toBeGreaterThanOrEqual(2)
      expect(card.filter((id) => suits(weather, id))).toEqual(wear)
      for (const id of wear) {
        expect(rack).toContain(id)
        expect(suits(weather, id)).toBe(true)
      }
    }
})
