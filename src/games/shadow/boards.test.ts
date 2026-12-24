import { expect, test } from 'vitest'
import { LEVELS } from '../../lib/levels.svelte'
import { makeRound } from './boards'

const boards = Array.from({ length: 400 }, (_, i) => makeRound(i % LEVELS)).flat()

test('每个东西都正好有一个影子，顺序不一样', () => {
  for (const { pieces, shadows } of boards) {
    expect(new Set(pieces).size).toBe(pieces.length)
    expect([...shadows].sort()).toEqual([...pieces].sort())
    expect(shadows).not.toEqual(pieces)
  }
})

test('轮廓太像的不会同时出现', () => {
  for (const { pieces } of boards) {
    expect(pieces.includes('cat') && pieces.includes('pig')).toBe(false)
    expect(pieces.includes('apple') && pieces.includes('orange')).toBe(false)
  }
})

test('对数从少到多，越玩越多', () => {
  const sizes = (level: number) => makeRound(level).map((b) => b.pieces.length)
  expect(sizes(0)).toEqual([2, 3, 3, 4, 4])
  for (let i = 0; i < 50; i++) expect(sizes(11)).toEqual([10, 10, 10, 10, 10])
  for (let i = 0; i < 50; i++) expect(sizes(5)).toEqual([6, 6, 8, 8, 8])
})
