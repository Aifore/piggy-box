import { expect, test } from 'vitest'
import { makeRound } from './patients'

test('要用的东西都在托盘里，病人不重复，一个病人不会得两次同样的病', () => {
  for (let level = 0; level < 4; level++)
    for (let i = 0; i < 200; i++) {
      const round = makeRound(level)
      expect(new Set(round.map((p) => p.animal)).size).toBe(3)
      for (const { needs, tools } of round) {
        expect(needs.every((id) => tools.includes(id))).toBe(true)
        expect(new Set(needs).size).toBe(needs.length)
        expect(new Set(tools).size).toBe(Math.min(level, 2) + 3)
      }
    }
})
