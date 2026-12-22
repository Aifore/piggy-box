import { expect, test } from 'vitest'
import { colorIds, foodIds, foods } from '../../art/foods'
import { accepts, askFor, makeRound, MAX_TABLE, praise, redirect } from './menu'

const rounds = Array.from({ length: 300 }, (_, i) => makeRound(i % 5))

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

test('先认颜色再数数，同一局里不重复', () => {
  for (const round of rounds) {
    expect(round.map((c) => c.wish.kind)).toEqual(['color', 'color', 'color', 'food', 'food'])
    const wants = round.map(({ wish }) => (wish.kind === 'color' ? wish.color : wish.food + '!'))
    expect(new Set(wants).size).toBe(5)
  }
})

test('越玩数得越多，最多到五', () => {
  const counts = (level: number) => makeRound(level).slice(3).map((c) => c.wish.count)
  expect(counts(0)).toEqual([2, 3])
  expect(counts(1)).toEqual([3, 4])
  expect(counts(2)).toEqual([4, 5])
  expect(counts(9)).toEqual([4, 5])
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
