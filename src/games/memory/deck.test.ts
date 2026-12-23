import { expect, test } from 'vitest'
import { LEVELS } from '../../lib/levels.svelte'
import { columns, makeRound } from './deck'

test('每张牌都正好有两张，并且有对应的排法', () => {
  for (let i = 0; i < 200; i++)
    for (const deck of makeRound(i % LEVELS)) {
      for (const id of deck) expect(deck.filter((other) => other === id)).toHaveLength(2)
      const { portrait, landscape } = columns[deck.length]
      expect(deck.length % portrait).toBe(0)
      expect(deck.length % landscape).toBe(0)
    }
})
