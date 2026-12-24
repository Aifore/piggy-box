import { describe, expect, test } from 'vitest'
import game from './game'
import { isAnimal, PIG, plans, World, type Happening } from './world'

/** 可重复的随机数 */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function run(world: World, seconds: number, dt = 1 / 60) {
  const all: Happening[] = []
  for (let t = 0; t < seconds; t += dt) all.push(...world.update(dt))
  return all
}

const tapBrick = (world: World, i: number) => {
  const { x, bottom } = world.bricks[i]
  return world.tap(x * world.size, world.ground - (bottom + 0.5) * world.size)
}
const knocks = (all: Happening[]) => all.filter((h) => h.type === 'knock')

test('选关画面上的关数和这里准备好的一样多', () => {
  expect(game.levels).toBe(plans.length)
})

describe.each([
  ['iPhone 竖屏', 390, 760],
  ['iPhone SE 横屏', 667, 375],
  ['iPhone 横屏', 844, 370],
  ['iPad mini 竖屏', 744, 1100],
  ['iPad mini 横屏', 1133, 720],
  ['Mac', 1440, 860],
])('%s', (_name, width, height) => {
  test.each(plans)('砖块够大、都在画面里、互相不挨着 %o', (plan) => {
    const { bricks, size, span, ground, crow } = new World(width, height, plan, seeded(1))
    expect(size).toBeGreaterThanOrEqual(48)
    expect(bricks[0].x).toBeGreaterThan(0.5)
    expect(bricks.at(-1)!.x).toBeLessThan(span - 0.5)
    bricks.forEach((b, i) => {
      if (i > 0) expect(b.x - bricks[i - 1].x).toBeGreaterThan(1.1)
      // 小猪站在下面有地方跳，上面不碰到要找的那一排
      expect(b.bottom).toBeGreaterThan(PIG + 0.5)
      expect(ground - (b.bottom + 1) * size).toBeGreaterThan(80)
    })
    if (crow) expect(ground - (crow.h + 0.4) * size).toBeGreaterThan(80)
  })

  test.each(plans)('点哪块砖就顶到哪块，全顶一遍就能找齐 %o', (plan) => {
    for (let seed = 1; seed <= 20; seed++) {
      const world = new World(width, height, plan, seeded(seed))
      // 乌鸦会挡住手指，这里只看砖块
      world.crow = null
      for (let round = 0; round < plan.knocks; round++) {
        for (let i = 0; i < world.bricks.length; i++) {
          const left = world.bricks.map((b) => b.inside.length)
          tapBrick(world, i)
          expect(knocks(run(world, 3))).toHaveLength(1)
          left[i]--
          expect(world.bricks.map((b) => b.inside.length)).toEqual(left)
        }
      }
      expect(world.complete).toBe(true)
      expect([...world.found].sort()).toEqual([...world.wanted].sort())
    }
  })

  // 慢慢点、飞快地连点都算
  test.each(plans.flatMap((plan) => [0.7, 0.2].map((gap) => ({ gap, plan }))))('一直乱点也能过关，东西都不跑出画面 %o', ({ gap, plan }) => {
    for (let seed = 1; seed <= 10; seed++) {
      const random = seeded(seed)
      const world = new World(width, height, plan, random)
      let seconds = 0
      while (!world.complete && seconds < 90) {
        world.tap(random() * width, random() * height)
        run(world, gap)
        seconds += gap
        for (const { x, h } of [world.pig, ...world.things, ...world.stars]) {
          expect(x).toBeGreaterThan(0)
          expect(x).toBeLessThan(world.span)
          expect(h).toBeGreaterThanOrEqual(0)
        }
      }
      expect(world.complete).toBe(true)
    }
  })
})

test('屏幕刷新快慢不影响能不能顶到', () => {
  for (const dt of [1 / 120, 1 / 60, 1 / 30, 0.05]) {
    const world = new World(1133, 720, plans[2], seeded(3))
    world.crow = null
    for (let i = 0; i < 5; i++) {
      tapBrick(world, i)
      expect(knocks(run(world, 3, dt))).toHaveLength(1)
    }
  }
})

test('点地面只是走过去，不跳', () => {
  const world = new World(1133, 720, plans[0], seeded(4))
  world.tap(900, world.ground + 20)
  expect(knocks(run(world, 3))).toHaveLength(0)
  expect(world.pig.x * world.size).toBeCloseTo(900)
})

test('一口气点两块，会一块一块顶过去', () => {
  const world = new World(1133, 720, plans[0], seeded(4))
  tapBrick(world, 2)
  run(world, 0.1)
  tapBrick(world, 0)
  expect(knocks(run(world, 5))).toHaveLength(2)
  expect(world.bricks.map((b) => b.inside.length)).toEqual([0, 1, 0])
})

test('空砖块还能顶，只是没有东西', () => {
  const world = new World(1133, 720, plans[0], seeded(5))
  tapBrick(world, 0)
  run(world, 3)
  tapBrick(world, 0)
  expect(knocks(run(world, 3))).toEqual([{ type: 'knock', found: null, empty: true }])
})

test('跳到一半转屏，还是会顶到那块砖', () => {
  const world = new World(744, 1100, plans[1], seeded(6))
  world.crow = null
  const before = world.bricks[2].inside.length
  tapBrick(world, 2)
  while (!world.pig.air) world.update(1 / 60)
  world.update(1 / 60)
  world.resize(1133, 720)
  expect(knocks(run(world, 3))).toHaveLength(1)
  expect(world.bricks[2].inside).toHaveLength(before - 1)
})

test('提示的砖里一定还藏着要找的，找齐了就不再提示', () => {
  const world = new World(1133, 720, plans[1], seeded(7))
  world.crow = null
  for (let i = 0; !world.complete && i < 20; i++) {
    world.hint()
    const brick = world.hinted!
    expect(brick.inside.some((item) => item !== 'star')).toBe(true)
    world.jumpAt(brick)
    run(world, 3)
  }
  expect(world.complete).toBe(true)
  world.hint()
  expect(world.hinted).toBeNull()
})

test('乌鸦被砸到会转圈、掉一颗星星，然后接着飞', () => {
  const world = new World(1133, 720, plans[1], seeded(8))
  const crow = world.crow!
  const [brick] = world.bricks
  world.jumpAt(brick)
  while (!knocks(world.update(1 / 60)).length);
  Object.assign(crow, { wait: 0, x: brick.x, dir: 1 })
  const stars = world.stars.length
  let hit = false
  for (let t = 0; t < 1 && !hit; t += 1 / 60) hit = world.update(1 / 60).some((h) => h.type === 'crow')
  expect(hit).toBe(true)
  expect(world.stars.length).toBe(stars + 1)
  const { x } = crow
  run(world, 2)
  expect(crow.dizzy).toBeNull()
  expect(crow.x).toBeGreaterThan(x)
})

test('小猪会吃掉滚到脚边的食物，不会吃小动物', () => {
  const world = new World(1133, 720, plans[2], seeded(9))
  world.crow = null
  const all: Happening[] = []
  for (let round = 0; round < 2; round++)
    for (const brick of world.bricks) {
      world.jumpAt(brick)
      all.push(...run(world, 2))
    }
  all.push(...run(world, 40))
  expect(world.things.filter((t) => isAnimal(t.id))).toHaveLength(plans[2].animals)
  expect(world.things.filter((t) => !isAnimal(t.id))).toHaveLength(0)
  expect(all.filter((h) => h.type === 'eat')).toHaveLength(plans[2].foods)
})
