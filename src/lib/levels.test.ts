import { expect, test } from 'vitest'
import { finishLevel, isFinished, levelName, LEVELS, suggestLevel } from './levels.svelte'

test('推荐第一个没玩过的关，每个游戏分开记', () => {
  expect(suggestLevel('a')).toBe(0)
  finishLevel('a', 0)
  finishLevel('a', 2)
  finishLevel('a', 2)
  expect(suggestLevel('a')).toBe(1)
  expect(isFinished('a', 2)).toBe(true)
  expect(isFinished('b', 0)).toBe(false)
  for (let level = 0; level < LEVELS; level++) finishLevel('a', level)
  expect(suggestLevel('a')).toBe(-1)
})

test('每一关都有名字', () => {
  for (let level = 0; level < LEVELS; level++) expect(levelName(level)).toMatch(/^第[一二三四五六七八九十]{1,2}关$/)
})
