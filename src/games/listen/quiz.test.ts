import { expect, test } from 'vitest'
import { LEVELS } from '../../lib/levels.svelte'
import { makeRound, voiceArt, voiceOf } from './quiz'

test('答案在选项里，选项和答案都不重复，都有图有声音', () => {
  for (let level = 0; level < LEVELS; level++)
    for (let i = 0; i < 100; i++) {
      const round = makeRound(level)
      expect(new Set(round.map((q) => q.answer)).size).toBe(round.length)
      for (const { answer, choices } of round) {
        expect(choices).toContain(answer)
        expect(choices).toHaveLength([2, 3, 4, 4, 6, 6][level])
        expect(new Set(choices).size).toBe(choices.length)
        for (const id of choices) {
          expect(voiceArt[id].image).toBeTruthy()
          expect(voiceOf(id)).toBeTypeOf('function')
        }
      }
    }
})
