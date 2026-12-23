import { expect, test } from 'vitest'
import { colorIds, foodIds, foods } from '../../art/foods'
import { LEVELS } from '../../lib/levels.svelte'
import { accepts, askFor, makeRound, MAX_TABLE, praise, redirect, slotsOf } from './menu'

const rounds = Array.from({ length: 300 }, (_, i) => makeRound(i % LEVELS))

test('每种颜色都有两样食物', () => {
  for (const color of colorIds)
    expect(foodIds.filter((id) => foods[id].color === color)).toHaveLength(2)
})

test('桌上对的食物刚好够，还至少有一个别的可以选', () => {
  for (const { wish, table } of rounds.flat()) {
    const right = table.filter((food) => accepts(wish, food)).length
    expect(right).toBe(wish.count)
    expect(table.length).toBeGreaterThan(right)
    expect(table.length).toBeLessThanOrEqual(MAX_TABLE)
  }
})

test('前三关先认颜色再数数，同一局里不重复', () => {
  for (const round of rounds.filter((_, i) => i % LEVELS < 3)) {
    expect(round.map((c) => c.wish.kind)).toEqual(['color', 'color', 'color', 'food', 'food'])
    const wants = round.map(({ wish }) => (wish.kind === 'food' ? wish.food + '!' : askFor(wish)))
    expect(new Set(wants).size).toBe(5)
  }
})

test('越玩数得越多，最多到五', () => {
  const counts = (level: number) => makeRound(level).slice(3).map((c) => c.wish.count)
  expect(counts(0)).toEqual([2, 3])
  expect(counts(1)).toEqual([3, 4])
  expect(counts(2)).toEqual([4, 5])
})

test('两种食物各要几个：吃够一种就不再要，气泡里分开亮', () => {
  const wish = { kind: 'pair', parts: [{ food: 'apple', count: 2 }, { food: 'corn', count: 1 }], count: 3 } as const
  expect(askFor(wish)).toBe('小猪想吃两个苹果和一根玉米！')
  expect(accepts(wish, 'apple', ['apple'])).toBe(true)
  expect(accepts(wish, 'apple', ['apple', 'apple'])).toBe(false)
  expect(accepts(wish, 'corn', ['apple', 'apple'])).toBe(true)
  expect(slotsOf(wish, ['corn']).map((slot) => slot.got)).toEqual([false, false, true])
  expect(redirect(wish, 'apple')).toBe('苹果吃够啦，还想吃别的。')
  expect(praise(wish, 'corn', 3)).toBe('两个苹果和一根玉米，真好吃！')
  for (const { wish } of rounds.flat())
    if (wish.kind === 'pair') expect(wish.parts[0].food).not.toBe(wish.parts[1].food)
})

test('说的话用对“两”和量词', () => {
  const carrots = { kind: 'food', food: 'carrot', count: 2 } as const
  expect(askFor(carrots)).toBe('小猪想吃两根胡萝卜！')
  expect(praise(carrots, 'carrot', 1)).toBe('一！')
  expect(praise(carrots, 'carrot', 2)).toBe('二！两根胡萝卜，真好吃！')
  expect(askFor({ kind: 'color', color: 'red', count: 1 })).toBe('小猪想吃红色的！')
  expect(redirect({ kind: 'color', color: 'red', count: 1 }, 'banana')).toBe(
    '这是黄色的香蕉，小猪想吃红色的。',
  )
})
