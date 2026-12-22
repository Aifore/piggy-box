import { expect, test } from 'vitest'
import { plant, settle, tierAt, tiers } from './tiers'

test('不管点哪里，装饰都落在蛋糕上，蜡烛都插在台面上', () => {
  for (let x = -50; x <= 450; x += 10) {
    expect(tiers.some((tier) => tier.y === plant(x).y)).toBe(true)
    for (let y = -50; y <= 480; y += 10) {
      const at = settle(x, y)
      const tier = tiers[tierAt(y)]
      expect(at.x).toBeGreaterThan(tier.x)
      expect(at.x).toBeLessThan(tier.x + tier.width)
      expect(at.y).toBeGreaterThan(tier.y)
      expect(at.y).toBeLessThan(tier.y + tier.height)
    }
  }
  expect(plant(200).y).toBe(tiers[2].y)
  expect(plant(120).y).toBe(tiers[1].y)
  expect(plant(70).y).toBe(tiers[0].y)
})
