import { expect, test } from 'vitest'
import { makeRound, voiceArt, voiceOf } from './quiz'

test('答案在选项里，选项和答案都不重复，都有图有声音', () => {
  for (let level = 0; level < 4; level++)
    for (let i = 0; i < 100; i++) {
      const round = makeRound(level)
      expect(new Set(round.map((q) => q.answer)).size).toBe(5)
      for (const { answer, choices } of round) {
        expect(choices).toContain(answer)
        expect(choices).toHaveLength(Math.min(level, 2) + 2)
        expect(new Set(choices).size).toBe(choices.length)
        for (const id of choices) {
          expect(voiceArt[id].image).toBeTruthy()
          expect(voiceOf(id)).toBeTypeOf('function')
        }
      }
    }
})
