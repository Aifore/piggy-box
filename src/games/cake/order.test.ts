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
      const { creams, topping, toppings } = order
      expect(missing(order, [], [], 0)?.tool).toBe(creams[0])
      const placed = topping ? Array(toppings).fill({ topping }) : []
      if (topping) expect(missing(order, creams, placed.slice(1), 9)?.tool).toBe(topping)
      if (order.candles) expect(missing(order, creams, placed, order.candles - 1)?.tool).toBe('candle')
      // 多放一些也算
      expect(missing(order, creams, [...placed, ...placed], order.candles + 2)).toBeNull()
    }
})
