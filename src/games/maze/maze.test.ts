import { expect, test } from 'vitest'
import { around, makeMaze, route } from './maze'

test('星星不重复，也不会放在起点和终点', () => {
  for (let i = 0; i < 100; i++) {
    const { stars, start, goal } = makeMaze(7 + (i % 5), Math.random, 4)
    expect(new Set(stars).size).toBe(4)
    expect(stars).not.toContain(start)
    expect(stars).not.toContain(goal)
  }
})

test('每一格都走得到，只有一条路，终点够远', () => {
  for (let i = 0; i < 200; i++) {
    const size = 3 + (i % 6)
    const maze = makeMaze(size)
    // 没有环、又全部连通：边数正好比格数少一
    expect(maze.links.flat().length / 2).toBe(size * size - 1)
    for (let cell = 0; cell < size * size; cell++) {
      const path = route(maze, maze.start, cell)
      expect(path[path.length - 1]).toBe(cell)
      // 每一步都走到相邻的格。只断言一次，逐步断言太慢，机器忙时会超时
      expect(path.slice(1).filter((next, k) => !around(path[k], size).includes(next))).toEqual([])
    }
    expect(route(maze, maze.start, maze.goal).length).toBeGreaterThanOrEqual(size + 1)
  }
})
