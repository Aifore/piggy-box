import { expect, test } from 'vitest'
import { LEVELS } from '../../lib/levels.svelte'
import { figureIds, figures, fromOne, makeRound, numbersOf } from './figures'

test('星星之间隔得够开，都在画面里', () => {
  for (const id of figureIds) {
    const { points } = figures[id]
    points.forEach(([x, y], i) => {
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(35)
      expect(Math.max(x, y)).toBeLessThanOrEqual(365)
      for (const [x2, y2] of points.slice(i + 1))
        expect(Math.hypot(x - x2, y - y2), `${id} 第 ${i + 1} 颗`).toBeGreaterThanOrEqual(80)
    })
  }
})

test('数字有从 1 数的、从中间数的、倒着数的和两个两个数的', () => {
  expect(numbersOf(0, 3)).toEqual([1, 2, 3])
  expect(numbersOf(7, 3)).toEqual([6, 7, 8])
  expect(numbersOf(8, 3)).toEqual([3, 2, 1])
  expect(numbersOf(11, 3)).toEqual([2, 4, 6])
  expect([0, 6, 7, 8, 11].map(fromOne)).toEqual([true, true, false, false, false])
})

test('一局三幅不重样，下一局尽量换新的', () => {
  for (let level = 0; level < LEVELS; level++)
    for (let i = 0; i < 50; i++) {
      const round = makeRound(level)
      expect(round.every(Boolean)).toBe(true)
      expect(new Set(round).size).toBe(3)
      expect(makeRound(level, Math.random, round)).not.toEqual(round)
    }
})
