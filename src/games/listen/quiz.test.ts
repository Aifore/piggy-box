import { expect, test } from 'vitest'
import { LEVELS } from '../../lib/levels.svelte'
import { makeRound, voiceArt, voiceOf } from './quiz'

test('答案在选项里，选项和答案都不重复，都有图有声音', () => {
  for (let level = 0; level < LEVELS; level++)
    for (let i = 0; i < 100; i++) {
      const round = makeRound(level)
      if (level < 7) expect(new Set(round.map((q) => q.answers[0])).size).toBe(round.length)
      for (const { answers, choices } of round) {
        expect(answers).toHaveLength([1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 3, 3][level])
        expect(new Set(answers).size).toBe(answers.length)
        for (const answer of answers) expect(choices).toContain(answer)
        expect(choices).toHaveLength([2, 3, 4, 4, 6, 6, 8, 4, 6, 8, 6, 8][level])
        expect(new Set(choices).size).toBe(choices.length)
        for (const id of choices) {
          expect(voiceArt[id].image).toBeTruthy()
          expect(voiceOf(id)).toBeTypeOf('function')
        }
      }
    }
})
