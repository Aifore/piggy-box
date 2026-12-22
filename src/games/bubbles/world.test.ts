import { describe, expect, test } from 'vitest'
import { animalIds, type AnimalId } from '../../art/animals'
import { plans, World } from './world'

/** 可重复的随机数 */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const run = (world: World, seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 60) world.update(1 / 60)
}

describe.each([
  ['iPhone 竖屏', 390, 760],
  ['iPhone 横屏', 844, 370],
  ['iPad mini 竖屏', 744, 1100],
  ['iPad mini 横屏', 1133, 720],
  ['Mac', 1440, 860],
])('%s', (_name, width, height) => {
  test.each(plans)('泡泡够大、不超出左右边界，并且一直有得戳 %o', (plan) => {
    const world = new World(width, height, plan, seeded(1))
    for (let i = 0; i < 60; i++) {
      run(world, 1)
      expect(world.bubbles.length).toBeGreaterThanOrEqual(3)
      expect(world.bubbles.length).toBeLessThanOrEqual(world.target)
      for (const b of world.bubbles) {
        expect(b.r).toBeGreaterThan(40)
        expect(b.x - b.r).toBeGreaterThanOrEqual(-0.01)
        expect(b.x + b.r).toBeLessThanOrEqual(width + 0.01)
      }
    }
  })

  test.each(plans)('随便戳也能在三分钟内找齐 %o', (plan) => {
    for (let seed = 1; seed <= 20; seed++) {
      const world = new World(width, height, plan, seeded(seed))
      let seconds = 0
      while (!world.complete && seconds < 180) {
        run(world, 1.5)
        seconds += 1.5
        world.popAny()
      }
      expect(world.complete).toBe(true)
      expect([...world.found.keys()].sort()).toEqual([...world.wanted].sort())
      expect([...world.found.values()].every((count) => count === plan.each)).toBe(true)
    }
  })
})

test('点在泡泡边缘外一点也算，点远了不算', () => {
  const world = new World(800, 800, plans[1], seeded(2))
  const bubble = world.bubbles[0]
  world.bubbles = [bubble]
  expect(world.popAt(bubble.x + bubble.r * 1.5, bubble.y, 1.3)).toBeNull()
  expect(world.popAt(bubble.x + bubble.r * 1.2, bubble.y, 1.3)?.bubble).toBe(bubble)
  expect(world.bubbles).toHaveLength(0)
})

test('找够了次数就不再算，不用找的也不算', () => {
  const world = new World(800, 800, { ...plans[0], each: 2 }, seeded(3))
  const { x, y } = world.bubbles[0]
  const pop = (animal: AnimalId | null) => {
    world.bubbles = [{ ...world.bubbles[0], x, y, animal }]
    const isNew = world.popAt(x, y, 1)?.isNew
    world.fill()
    return isNew
  }
  const [wanted] = world.wanted
  expect([pop(wanted), pop(wanted), pop(wanted)]).toEqual([true, true, false])
  expect(pop(animalIds.find((id) => !world.wanted.includes(id))!)).toBe(false)
  expect(pop(null)).toBe(false)
})

test('旋转屏幕后泡泡仍在画面里', () => {
  const world = new World(744, 1100, plans[1], seeded(4))
  world.resize(1133, 720)
  world.update(1 / 60)
  for (const b of world.bubbles) {
    expect(b.x + b.r).toBeLessThanOrEqual(1133.01)
    expect(b.y).toBeLessThanOrEqual(720 * 1.15 + b.r)
  }
})

test('全部戳光后，两三秒内又有泡泡升到好戳的位置', () => {
  const world = new World(744, 1100, plans[1], seeded(5))
  world.bubbles = []
  run(world, 3)
  expect(world.bubbles.filter((b) => b.y < 1100 * 0.75).length).toBeGreaterThanOrEqual(2)
})
