import { expect, test } from 'vitest'
import { LEVELS } from '../../lib/levels.svelte'
import { makeRound, swap } from './places'

test('换位置时正好动了两个，动物跟着自己的地方走', () => {
  for (let i = 0; i < 100; i++) {
    const [places] = makeRound(8)
    const next = swap(places)
    const moved = next.filter((place, at) => place !== places[at])
    expect(moved).toHaveLength(2)
    expect(moved.some((place) => place.animal)).toBe(true)
    expect(new Set(next)).toEqual(new Set(places))
  }
})

test('藏的数量对，地方和动物都不重复，相邻两题不藏同一只', () => {
  for (let i = 0; i < 200; i++) {
    let last: unknown[] = []
    for (const places of makeRound(i % LEVELS)) {
      const hiding = places.map((p) => p.animal).filter((a) => a !== null)
      expect(new Set(places.map((p) => p.hideout)).size).toBe(places.length)
      expect(new Set(hiding).size).toBe(hiding.length)
      expect(hiding.length).toBeGreaterThan(0)
      expect(hiding.length).toBeLessThan(places.length)
      expect(hiding.some((a) => last.includes(a))).toBe(false)
      last = hiding
    }
  }
})
