import { expect, test } from 'vitest'
import { LEVELS } from '../../lib/levels.svelte'
import { makeRound, pickGuests } from './boards'

test('每个箱子都有东西要放，名字不重复，箱子上的画不是要收的东西', () => {
  for (let level = 0; level < LEVELS; level++)
    for (let i = 0; i < 100; i++)
      for (const { boxes, toys } of makeRound(level)) {
        expect(toys.length).toBeLessThanOrEqual(16)
        expect(new Set(toys.map((t) => t.name)).size).toBe(toys.length)
        boxes.forEach((box, at) => {
          expect(toys.filter((t) => t.box === at).length).toBeGreaterThanOrEqual(1)
          expect(toys.some((t) => t.image === box.label)).toBe(false)
        })
        expect(toys.every((t) => t.image)).toBe(true)
      }
})

test('庆祝时请出来的玩具不重名', () => {
  for (let level = 0; level < LEVELS; level++)
    for (let i = 0; i < 300; i++) {
      const names = pickGuests(makeRound(level)).map((toy) => toy.name)
      expect(names.length).toBeGreaterThanOrEqual(4)
      expect(new Set(names).size).toBe(names.length)
    }
})
