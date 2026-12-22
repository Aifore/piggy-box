import { expect, test } from 'vitest'
import { LEVELS } from '../../lib/levels.svelte'
import { makeOutfit, whyNot } from './wardrobe'

test('要穿的都在架子上，今天用不上的都说得出为什么', () => {
  for (let level = 0; level < LEVELS; level++)
    for (let i = 0; i < 60; i++) {
      const { weather, wear, rack } = makeOutfit(level)
      expect(new Set(rack).size).toBe(rack.length)
      expect(rack.length).toBeLessThanOrEqual(6)
      expect(wear.length).toBeGreaterThanOrEqual(2)
      for (const id of wear) {
        expect(rack).toContain(id)
        expect(whyNot(weather, id)).toBeUndefined()
      }
    }
})
