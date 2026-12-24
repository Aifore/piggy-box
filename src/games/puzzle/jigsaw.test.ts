import { expect, test } from 'vitest'
import { makeRound, outline, SIDE, toPath } from './jigsaw'

const sizes = [[2, 1], [2, 2], [3, 2], [3, 3], [4, 3], [4, 4], [5, 4], [5, 5], [6, 5], [6, 6]]

test('相邻两块的边完全重合，四周是直的', () => {
  for (const [columns, rows] of sizes)
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < columns; c++) {
        const [top, right, bottom, left] = outline(columns, rows, c, r)
        if (c + 1 < columns) expect(right).toEqual(outline(columns, rows, c + 1, r)[3].reverse())
        else expect(right).toHaveLength(2)
        if (r + 1 < rows) expect(bottom).toEqual(outline(columns, rows, c, r + 1)[0].reverse())
        else expect(bottom).toHaveLength(2)
        if (r === 0) expect(top).toHaveLength(2)
        if (c === 0) expect(left).toHaveLength(2)
        for (const [x, y] of [top, right, bottom, left].flat()) {
          expect(x).toBeGreaterThanOrEqual(-0.01)
          expect(x).toBeLessThanOrEqual(SIDE + 0.01)
          expect(y).toBeGreaterThanOrEqual(-0.01)
          expect(y).toBeLessThanOrEqual(SIDE + 0.01)
        }
        expect(toPath([top, right, bottom, left])).not.toMatch(/NaN|undefined/)
      }
})

test('一局三幅不重样，下一局先换没拼过的', () => {
  for (let i = 0; i < 100; i++) {
    const first = makeRound(0).map((p) => p.picture)
    expect(new Set(first).size).toBe(3)
    const second = makeRound(1, Math.random, first).map((p) => p.picture)
    expect(second.filter((p) => first.includes(p))).toHaveLength(0)
  }
})
