import { pictureIds, type PictureId } from '../../art/pictures'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'

/** 图画边长 */
export const SIDE = 400

export interface Puzzle {
  picture: PictureId
  columns: number
  rows: number
  /** 托盘里的顺序，每个数是第几块（从左到右、从上到下） */
  order: number[]
}

/** 每一局三幅，[列, 行] */
const sizes: PerLevel<readonly (readonly [columns: number, rows: number])[]> = [
  [[2, 1], [2, 2], [2, 2]],
  [[2, 2], [3, 2], [3, 2]],
  [[3, 2], [3, 2], [3, 3]],
  [[3, 3], [3, 3], [4, 3]],
  [[3, 3], [4, 3], [4, 3]],
  [[4, 3], [4, 3], [4, 4]],
  [[4, 4], [4, 4], [5, 4]],
  [[4, 4], [5, 4], [5, 4]],
  [[5, 4], [5, 4], [5, 5]],
  [[5, 4], [5, 5], [5, 5]],
  [[5, 5], [5, 5], [6, 5]],
  [[5, 5], [6, 5], [6, 6]],
]

/** 画板上垫着的原图有多淡。最后三关几乎看不见，要靠图案自己找 */
export const ghost = (level: number) => (level < 6 ? 0.28 : level < 9 ? 0.18 : 0.07)

export function makeRound(
  level: number,
  random: () => number = Math.random,
  avoid: readonly PictureId[] = [],
): Puzzle[] {
  // 上一局拼过的排到后面
  const chosen = shuffle(pictureIds, random).sort(
    (a, b) => Number(avoid.includes(a)) - Number(avoid.includes(b)),
  )
  return sizes[level].map(([columns, rows], i) => ({
    picture: chosen[i],
    columns,
    rows,
    order: shuffle([...Array(columns * rows).keys()], random),
  }))
}

type Point = [x: number, y: number]

/**
 * 从 a 到 b 的一条边。bump 为 1 或 -1 时中间有个凸起，方向相反；0 是直边。
 * 返回一串点：起点、直线到、三段贝塞尔（每段三个点）、终点，正着反着读都成立。
 */
function edge(a: Point, b: Point, bump: number, knob: number): Point[] {
  if (bump === 0) return [a, b]
  const length = Math.hypot(b[0] - a[0], b[1] - a[1])
  const along: Point = [(b[0] - a[0]) / length, (b[1] - a[1]) / length]
  const out: Point = [along[1] * bump, -along[0] * bump]
  const shape: Point[] = [
    [-0.5, 0], [-0.45, 0.35], [-0.85, 0.45], [-0.8, 0.95],
    [-0.75, 1.45], [0.75, 1.45], [0.8, 0.95],
    [0.85, 0.45], [0.45, 0.35], [0.5, 0],
  ]
  return [
    a,
    ...shape.map(([t, n]): Point => {
      const s = length / 2 + t * knob
      return [a[0] + along[0] * s + out[0] * n * knob, a[1] + along[1] * s + out[1] * n * knob]
    }),
    b,
  ]
}

/** 相邻两块共用同一条边，所以严丝合缝 */
export function outline(columns: number, rows: number, column: number, row: number): Point[][] {
  const w = SIDE / columns
  const h = SIDE / rows
  const knob = Math.min(w, h) * 0.16
  // 横边从左到右、竖边从上到下画，凹凸按位置交替
  const horizontal = (c: number, r: number) =>
    edge([c * w, r * h], [(c + 1) * w, r * h], r === 0 || r === rows ? 0 : (c + r) % 2 ? 1 : -1, knob)
  const vertical = (c: number, r: number) =>
    edge([c * w, r * h], [c * w, (r + 1) * h], c === 0 || c === columns ? 0 : (c + r) % 2 ? 1 : -1, knob)
  return [
    horizontal(column, row),
    vertical(column + 1, row),
    horizontal(column, row + 1).reverse(),
    vertical(column, row).reverse(),
  ]
}

export function toPath(sides: Point[][]): string {
  const at = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`
  let path = `M${at(sides[0][0])}`
  for (const [, ...points] of sides) {
    if (points.length > 1) {
      path += `L${at(points[0])}`
      for (let i = 1; i < 10; i += 3) path += `C${points.slice(i, i + 3).map(at).join(' ')}`
    }
    path += `L${at(points[points.length - 1])}`
  }
  return `${path}Z`
}
