import { expect, test } from 'vitest'
import { LEVELS } from '../../lib/levels.svelte'
import { describe, makeOrder, missing, plans } from './order'

test('照着提示一步步做，一定做得完', () => {
  for (let level = 0; level < LEVELS; level++)
    for (let i = 0; i < 50; i++) {
      const order = makeOrder(level)
      expect(order === null).toBe(level < 3)
      if (!order) continue
      expect(order.creams).toHaveLength(plans[level].layers)
      expect(describe(order)).not.toMatch(/undefined|，，/)
      const { creams, toppings } = order
      expect(missing(order, [], [], 0)).toBe(creams[0])
      const placed = toppings.flatMap(({ id, count }) => Array(count).fill({ topping: id }))
      expect(new Set(toppings.map(({ id }) => id)).size).toBe(toppings.length)
      if (toppings.length > 0) expect(missing(order, creams, placed.slice(1), 9)).toBe(toppings[0].id)
      // 加上一个备用，也不超过蛋糕上能插的蜡烛数
      expect(order.candles).toBeLessThanOrEqual(8)
      if (order.candles) expect(missing(order, creams, placed, order.candles - 1)).toBe('candle')
      // 多放一些也算
      expect(missing(order, creams, [...placed, ...placed], order.candles + 2)).toBeNull()
    }
})
