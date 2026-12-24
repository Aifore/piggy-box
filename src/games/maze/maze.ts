import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'

/** 每一局三个迷宫，每边几格 */
export const sizes: PerLevel<readonly number[]> = [
  [3, 4, 4],
  [4, 5, 5],
  [5, 5, 6],
  [6, 6, 6],
  [6, 7, 7],
  [7, 7, 8],
  [8, 8, 9],
  [7, 8, 8],
  [8, 8, 9],
  [8, 9, 10],
  [9, 10, 10],
  [10, 10, 11],
]

/** 每个迷宫里有几颗星星。要先把星星都捡到，才能吃东西 */
export const stars: PerLevel<number> = [0, 0, 0, 0, 0, 0, 0, 1, 2, 2, 3, 4]

export interface Maze {
  /** 每边几格，格子按从左到右、从上到下编号 */
  size: number
  start: number
  goal: number
  /** 每一格能直接走到哪些格 */
  links: number[][]
  /** 要先捡到的星星在哪些格 */
  stars: number[]
}

/** 挖一个没有环的迷宫：任意两格之间只有一条路，不会绕圈 */
export function makeMaze(size: number, random: () => number = Math.random, count = 0): Maze {
  const links: number[][] = Array.from({ length: size * size }, () => [])
  const start = (size - 1) * size
  const seen = new Set([start])
  const stack = [start]
  while (stack.length > 0) {
    const here = stack[stack.length - 1]
    const next = shuffle(around(here, size), random).find((cell) => !seen.has(cell))
    if (next === undefined) {
      stack.pop()
      continue
    }
    links[here].push(next)
    links[next].push(here)
    seen.add(next)
    stack.push(next)
  }
  // 吃的放在离小猪最远的地方
  const distance = distances(links, start)
  const goal = distance.indexOf(Math.max(...distance))
  // 星星尽量放在死胡同里，要专门绕过去
  const places = shuffle([...links.keys()], random)
    .filter((cell) => cell !== start && cell !== goal)
    .sort((a, b) => Math.min(links[a].length, 2) - Math.min(links[b].length, 2))
  return { size, start, goal, links, stars: places.slice(0, count) }
}

export function around(cell: number, size: number): number[] {
  const x = cell % size
  return [
    ...(cell >= size ? [cell - size] : []),
    ...(cell < size * (size - 1) ? [cell + size] : []),
    ...(x > 0 ? [cell - 1] : []),
    ...(x < size - 1 ? [cell + 1] : []),
  ]
}

function distances(links: number[][], from: number): number[] {
  const result = links.map(() => -1)
  result[from] = 0
  const queue = [from]
  for (const cell of queue)
    for (const next of links[cell])
      if (result[next] < 0) {
        result[next] = result[cell] + 1
        queue.push(next)
      }
  return result
}

/** 从 from 到 to 的路，包含两头 */
export function route({ links }: Maze, from: number, to: number): number[] {
  const distance = distances(links, to)
  const path = [from]
  while (path[path.length - 1] !== to) {
    const here = path[path.length - 1]
    path.push(links[here].find((next) => distance[next] < distance[here])!)
  }
  return path
}
