import { describe, expect, test } from 'vitest'
import { foods, type FoodId } from '../../art/foods'
import { plans, type Hide, type Order, type Plan, type Recall, type Walk } from './plans'
import { isAnimal, PIG, World, type Brick, type Happening } from './world'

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

const tapAt = (world: World, x: number, h: number) => world.tap((x - world.cam) * world.size, world.ground - h * world.size)
const tapBrick = (world: World, brick: Brick) => tapAt(world, brick.x, brick.bottom + 0.5)
const knocks = (all: Happening[]) => all.filter((h) => h.type === 'knock')
const count = (all: Happening[], type: Happening['type']) => all.filter((h) => h.type === type).length
const inView = (world: World, x: number) => x > world.cam + 0.3 && x < world.cam + world.view - 0.3

/** 只点屏幕的玩家：看得见要的砖就点它，看不见就点屏幕边上往那边走 */
function playOnce(world: World) {
  const useful = world.bricks.filter((b) => world.isUseful(b))
  const brick = useful.find((b) => inView(world, b.x))
  if (brick) return tapBrick(world, brick)
  const x = useful[0]?.x ?? world.house?.x
  if (x === undefined) return
  if (inView(world, x)) return tapAt(world, x, 1)
  return tapAt(world, x > world.pig.x ? world.cam + world.view - 0.4 : world.cam + 0.4, -0.3)
}

const screens: [string, number, number][] = [
  ['iPhone 竖屏', 390, 760],
  ['iPhone SE 横屏', 667, 375],
  ['iPhone 横屏', 844, 370],
  ['iPad mini 竖屏', 744, 1100],
  ['iPad mini 横屏', 1133, 720],
  ['Mac', 1440, 860],
]
const levels = plans.map((plan, i): [number, Plan] => [i + 1, plan])
const of = <K extends Plan['kind']>(kind: K) =>
  levels.filter((entry): entry is [number, Extract<Plan, { kind: K }>] => entry[1].kind === kind)

describe.each(screens)('%s', (_name, width, height) => {
  test.each(levels)('第 %i 关的砖块够大、都在画面里、互相不挨着', (_level, plan) => {
    const world = new World(width, height, plan, seeded(1))
    expect(world.size).toBeGreaterThanOrEqual(48)
    // 会飘的砖要看一会儿
    for (let i = 0; i < 30; i++) {
      const { bricks, size, span, ground, crow } = world
      const row = [...bricks].sort((a, b) => a.x - b.x)
      expect(row[0].x).toBeGreaterThan(0.5)
      expect(row.at(-1)!.x).toBeLessThan(span - 0.5)
      row.forEach((b, j) => {
        if (j > 0 && world.stage !== 'swap') expect(b.x - row[j - 1].x).toBeGreaterThan(1.1)
        // 小猪站在下面有地方跳，上面不碰到要找的那一排
        expect(b.bottom).toBeGreaterThan(PIG + 0.5)
        expect(ground - (b.bottom + 1) * size).toBeGreaterThan(74)
      })
      if (crow) expect(ground - (crow.h + 0.4) * size).toBeGreaterThan(80)
      run(world, 0.4)
    }
  })

  test.each(levels)('第 %i 关照着玩一定能过，不会太久', (_level, plan) => {
    for (let seed = 1; seed <= 15; seed++) {
      const world = new World(width, height, plan, seeded(seed))
      const all: Happening[] = []
      let seconds = 0
      while (!world.won && seconds < 90) {
        if (world.stage === 'play') playOnce(world)
        all.push(...run(world, 1))
        seconds++
        for (const { x, h } of [world.pig, ...world.things, ...world.stars]) {
          expect(x).toBeGreaterThan(0)
          expect(x).toBeLessThan(world.span)
          expect(h).toBeGreaterThanOrEqual(-0.31)
        }
      }
      expect(world.won).toBe(true)
      expect(count(all, 'win')).toBe(1)
      expect(knocks(all).some((k) => k.type === 'knock' && k.what === 'wrong')).toBe(false)
    }
  })

  // 慢慢点、飞快地连点都算。走路的关要往前走，另外测
  test.each(levels.filter(([, plan]) => plan.kind !== 'walk').flatMap(([level, plan]) => [0.7, 0.2].map((gap) => ({ level, gap, plan }))))(
    '第 $level 关每 $gap 秒乱点一下也能过',
    ({ gap, plan }) => {
      for (let seed = 1; seed <= 8; seed++) {
        const random = seeded(seed)
        const world = new World(width, height, plan, random)
        let seconds = 0
        while (!world.won && seconds < 150) {
          world.tap(random() * width, random() * height)
          run(world, gap)
          seconds += gap
        }
        expect(world.won).toBe(true)
      }
    },
  )

  test.each(of('walk'))('第 %i 关随便拍键盘也能走到终点', (_level, plan) => {
    for (let seed = 1; seed <= 8; seed++) {
      const world = new World(width, height, plan, seeded(seed))
      let seconds = 0
      while (!world.won && seconds < 150) {
        world.jumpAny()
        run(world, 0.5)
        seconds += 0.5
      }
      expect(world.won).toBe(true)
    }
  })
})

test('屏幕刷新快慢不影响能不能顶到', () => {
  for (const dt of [1 / 120, 1 / 60, 1 / 30, 0.05])
    for (const plan of [plans[2], plans[10]]) {
      const world = new World(1133, 720, plan, seeded(3))
      world.crow = null
      run(world, 6, dt)
      for (const brick of world.bricks) {
        tapBrick(world, brick)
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
  tapBrick(world, world.bricks[2])
  run(world, 0.1)
  tapBrick(world, world.bricks[0])
  expect(knocks(run(world, 5))).toHaveLength(2)
  expect(world.bricks.map((b) => b.inside.length)).toEqual([0, 1, 0])
})

test('空砖块还能顶，只是没有东西', () => {
  const world = new World(1133, 720, plans[0], seeded(5))
  tapBrick(world, world.bricks[0])
  run(world, 3)
  tapBrick(world, world.bricks[0])
  expect(knocks(run(world, 3))).toEqual([{ type: 'knock', what: 'empty', id: null }])
})

test('跳到一半转屏，还是会顶到那块砖', () => {
  const world = new World(744, 1100, plans[1], seeded(6))
  world.crow = null
  const brick = world.bricks[2]
  const before = brick.inside.length
  tapBrick(world, brick)
  while (!world.pig.air) world.update(1 / 60)
  world.update(1 / 60)
  world.resize(1133, 720)
  expect(knocks(run(world, 3))).toHaveLength(1)
  expect(brick.inside).toHaveLength(before - 1)
})

test.each(levels)('第 %i 关跟着提示做就能过，全找到后不再提示', (_level, plan) => {
  const world = new World(1133, 720, plan, seeded(7))
  world.crow = null
  for (let i = 0; !world.won && i < 60; i++) {
    world.hint()
    if (world.hinted) {
      expect(world.isUseful(world.hinted)).toBe(true)
      world.jumpAt(world.hinted)
    } else if (world.house?.ready) world.step(1)
    run(world, 2)
  }
  expect(world.won).toBe(true)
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
  const plan = plans[2] as Hide
  const world = new World(1133, 720, plan, seeded(9))
  world.crow = null
  const all: Happening[] = []
  for (let round = 0; round < 2; round++)
    for (const brick of world.bricks) {
      world.jumpAt(brick)
      all.push(...run(world, 2))
    }
  all.push(...run(world, 40))
  expect(world.things.filter((t) => isAnimal(t.id))).toHaveLength(plan.animals)
  expect(world.things.filter((t) => !isAnimal(t.id))).toHaveLength(0)
  expect(count(all, 'eat')).toBe(plan.foods)
})

describe('照着牌子顶', () => {
  test.each(of('order'))('第 %i 关的数量和安排的一样，前后两题要的不一样，砖里都有', (_level, plan: Order) => {
    for (let seed = 1; seed <= 40; seed++) {
      const world = new World(1133, 720, plan, seeded(seed))
      world.crow = null
      const labels = world.bricks.map((b) => b.label)
      expect(new Set(labels).size).toBe(labels.length)
      if (plan.by === 'color') {
        // 颜色不重复，而且和食物的颜色对得上
        expect(new Set(world.bricks.map((b) => b.color)).size).toBe(labels.length)
        for (const b of world.bricks) expect(b.color).toBe(foods[b.label as FoodId].color)
      }
      const rounds = [world.wish.map((w) => w.id)]
      for (let i = 0; !world.won && i < 60; i++) {
        playOnce(world)
        if (count(run(world, 1.2), 'wish') > 0) rounds.push(world.wish.map((w) => w.id))
      }
      expect(rounds).toHaveLength(plan.rounds.length)
      rounds.forEach((ids, i) => {
        const kinds = [...new Set(ids)]
        expect(kinds.map((id) => ids.filter((other) => other === id).length)).toEqual(plan.rounds[i])
        for (const id of kinds) expect(labels).toContain(id)
        if (i > 0) expect(kinds).not.toEqual([...new Set(rounds[i - 1])])
      })
      expect(world.won).toBe(true)
    }
  })

  test('够数了又多点一下，不算错', () => {
    const world = new World(1133, 720, plans[5], seeded(2))
    world.crow = null
    const [first] = world.wish
    const brick = world.bricks.find((b) => b.label === first.id)!
    const what = [0, 1, 2].map(() => {
      world.jumpAt(brick)
      const [k] = knocks(run(world, 2))
      return k.type === 'knock' && k.what
    })
    expect(what).toEqual(['found', 'found', 'extra'])
  })

  test('顶错了也会蹦出来，只是不算；连着错两次就提示', () => {
    const world = new World(1133, 720, plans[3], seeded(2))
    const wrong = world.bricks.find((b) => !world.isUseful(b))!
    for (let i = 0; i < 2; i++) {
      expect(world.hinted).toBeNull()
      world.jumpAt(wrong)
      expect(knocks(run(world, 2))).toEqual([{ type: 'knock', what: 'wrong', id: wrong.label }])
    }
    expect(world.wish.every((w) => !w.got)).toBe(true)
    expect(world.isUseful(world.hinted!)).toBe(true)
  })
})

describe('走路', () => {
  const start = () => new World(1133, 720, plans[6], seeded(3))

  test('点水坑就跳过去，不会掉进去，还能拿到上面的星星', () => {
    for (const [, plan] of of('walk')) {
      const world = new World(1133, 720, plan, seeded(3))
      world.crow = null
      for (const puddle of world.puddles) {
        // 走到水坑前面再点，前面的水坑已经跳过去了
        const before = world.stars.filter((s) => s.still).length
        while (puddle.x - world.pig.x > 3) {
          world.step(1)
          run(world, 2)
        }
        if (world.pig.x < puddle.x) {
          tapAt(world, puddle.x, 0)
          const all = run(world, 2.5)
          expect(count(all, 'splash')).toBe(0)
          expect(count(all, 'leap')).toBe(1)
          expect(world.stars.filter((s) => s.still).length).toBeLessThan(before)
        }
        expect(world.pig.x).toBeGreaterThan(puddle.x + puddle.w / 2)
      }
    }
  })

  test('没跳就会扑通一声掉进去，自己爬出来接着走，拿不到星星', () => {
    const world = start()
    const [puddle] = world.puddles
    const goal = puddle.x + puddle.w / 2 + 0.8
    tapAt(world, goal, -0.3)
    const all = run(world, 4)
    expect(count(all, 'splash')).toBe(1)
    expect(count(all, 'star')).toBe(0)
    expect(world.pig.x).toBeCloseTo(goal)
    expect(world.pig.h).toBe(0)
  })

  test('没找齐就到了门口，门不开，会指回去；找齐了再来就过关', () => {
    const world = new World(390, 760, plans[8], seeded(3))
    world.crow = null
    while (Math.abs(world.pig.x - world.house!.x) > 0.1) {
      world.step(1)
      run(world, 1.5)
    }
    expect(world.won).toBe(false)
    run(world, 3)
    expect(world.pointer).toBe(-1)
    for (let i = 0; !world.won && i < 60; i++) {
      playOnce(world)
      run(world, 1)
    }
    expect(world.won).toBe(true)
  })

  test('开头停着不动，会指向右边', () => {
    const world = new World(390, 760, plans[6] as Walk, seeded(3))
    world.jumpAt(world.bricks[0])
    run(world, 2)
    expect(world.pointer).toBe(0)
    run(world, 2)
    expect(world.pointer).toBe(1)
  })

  test('动物和食物不会走进水坑', () => {
    const world = new World(1133, 720, plans[8], seeded(5))
    for (let i = 0; i < 90; i++) {
      if (!world.won) playOnce(world)
      run(world, 1)
      for (const t of world.things)
        for (const p of world.puddles) expect(Math.abs(t.x - p.x)).toBeGreaterThan(p.w / 2)
    }
  })
})

describe('记位置', () => {
  test.each(of('recall'))('第 %i 关先打开给看，合上以后才能顶，每块里都不一样', (_level, plan: Recall) => {
    for (let seed = 1; seed <= 20; seed++) {
      const world = new World(1133, 720, plan, seeded(seed))
      expect(new Set(world.bricks.map((b) => b.label)).size).toBe(plan.bricks)
      expect(world.bricks.every((b) => b.open === 1)).toBe(true)
      const places = world.bricks.map((b) => b.slot)
      tapBrick(world, world.bricks[0])
      const early = run(world, plan.show - 0.1)
      expect(knocks(early)).toHaveLength(0)
      const all = run(world, 0.5 + plan.swaps * 1.2)
      expect(count(all, 'close')).toBe(1)
      expect(count(all, 'swap')).toBe(plan.swaps)
      expect(world.stage).toBe('play')
      expect(world.bricks.every((b) => b.open === 0)).toBe(true)
      const after = world.bricks.map((b) => b.slot)
      expect([...after].sort()).toEqual([...places].sort())
      if (plan.swaps > 0) expect(after).not.toEqual(places)
    }
  })

  test('顶错了只打开看一眼，东西还在里面', () => {
    const world = new World(1133, 720, plans[9], seeded(2))
    run(world, 5)
    const wrong = world.bricks.find((b) => !world.isUseful(b))!
    world.jumpAt(wrong)
    let widest = 0
    const all: Happening[] = []
    for (let t = 0; t < 2.5; t += 1 / 60) {
      all.push(...world.update(1 / 60))
      widest = Math.max(widest, wrong.open)
    }
    expect(knocks(all)).toEqual([{ type: 'knock', what: 'wrong', id: null }])
    expect(widest).toBe(1)
    expect(wrong.inside).toHaveLength(1)
    run(world, 1)
    expect(wrong.open).toBe(0)
  })

  test('第一次提示是全部再给看一眼', () => {
    const world = new World(1133, 720, plans[9], seeded(2))
    run(world, 5)
    world.hint(0)
    run(world, 0.5)
    expect(world.hinted).toBeNull()
    expect(world.bricks.every((b) => b.open === 1)).toBe(true)
  })
})
