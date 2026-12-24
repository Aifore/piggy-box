import { expect, test } from 'vitest'
import { cakes, plant, settle, tierAt } from './tiers'

test.each([1, 2, 3, 4] as const)('%i 层：不管点哪里，装饰都落在蛋糕上，蜡烛都插在台面上', (layers) => {
  const tiers = cakes[layers]
  expect(tiers).toHaveLength(layers)
  for (let x = -50; x <= 450; x += 10) {
    expect(tiers.some((tier) => tier.y === plant(tiers, x).y)).toBe(true)
    for (let y = -50; y <= 480; y += 10) {
      const at = settle(tiers, x, y)
      const tier = tiers[tierAt(tiers, y)]
      expect(at.x).toBeGreaterThan(tier.x)
      expect(at.x).toBeLessThan(tier.x + tier.width)
      expect(at.y).toBeGreaterThan(tier.y)
      expect(at.y).toBeLessThan(tier.y + tier.height)
    }
  }
  // 中间一定是最高的那层
  expect(plant(tiers, 200).y).toBe(tiers[layers - 1].y)
  expect(plant(tiers, tiers[0].x + 20).y).toBe(tiers[0].y)
})
