import { animalIds, animals, type AnimalId } from '../../art/animals'
import { foodIds, foods, type FoodId } from '../../art/foods'
import { shuffle } from '../../lib/shuffle'

/** 砖块里会蹦出来的东西。小猪自己是主角，不藏在里面 */
export type ThingId = Exclude<AnimalId, 'pig'> | FoodId
export const pictures: Record<ThingId, { name: string; image: string }> = { ...animals, ...foods }
export const isAnimal = (id: ThingId): id is Exclude<AnimalId, 'pig'> => id in animals

export interface Plan {
  /** 要找的小动物和食物各有几样 */
  animals: number
  foods: number
  /** 从左到右每块砖抬高多少，有几个数就有几块砖 */
  raise: readonly number[]
  /** 每块砖能顶出几样东西。放不满的地方是星星 */
  knocks: number
  /** 有没有乌鸦飞过 */
  crow: boolean
}

// 先做三关试玩，关数要和 game.ts 里的 levels 一样
export const plans: readonly Plan[] = [
  { animals: 2, foods: 1, raise: [0, 0, 0], knocks: 1, crow: false },
  { animals: 3, foods: 2, raise: [0, 0.5, 0, 0.5], knocks: 2, crow: true },
  { animals: 3, foods: 3, raise: [0.5, 0, 0.25, 0, 0.5], knocks: 2, crow: true },
]

/**
 * 长度都以一块砖的边长为 1：x 从屏幕左边算起，h 是离地的高度。
 * 这样屏幕多大、怎么转，跳起来的手感都一样。
 */
export interface Brick {
  x: number
  /** 砖块底面的高度 */
  bottom: number
  raise: number
  /** 还没顶出来的东西 */
  inside: (ThingId | 'star')[]
  /** 被顶了多久、被点了多久，画动画用 */
  bumped: number
  tapped: number
}

/** 蹦出来的动物和食物。动物落地后一跳一跳，食物滚来滚去 */
export interface Thing {
  id: ThingId
  x: number
  h: number
  vx: number
  v: number
  angle: number
  age: number
  /** 动物在地上歇多久再跳 */
  rest: number
}

export interface Star {
  x: number
  h: number
  vx: number
  v: number
  age: number
}

export interface Spark extends Star {
  r: number
  color: number
}

export interface Crow {
  x: number
  h: number
  dir: 1 | -1
  age: number
  /** 还有多久才飞进来 */
  wait: number
  /** 转圈转了多久，没在转是 null */
  dizzy: number | null
}

export type Happening =
  | { type: 'knock'; found: ThingId | null; empty: boolean }
  | { type: 'eat' | 'star' | 'crow' }

export type Tapped = { type: 'pig' | 'crow' } | { type: 'thing'; id: ThingId }

export const PIG = 1.1
export const THING = 0.85
export const STAR_LIFE = 7
export const SPARK_LIFE = 0.6
export const DIZZY = 1
const GRAVITY = 22
/** 蹦出来的东西落得慢一点，看得清楚 */
const FLOAT = 13

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** 小猪要去的地方。有 brick 就到了以后跳起来顶它 */
interface Goal {
  x: number
  brick: Brick | null
}

/** 顶砖块的全部规则，不涉及画面和声音 */
export class World {
  /** 一块砖是多少像素 */
  size = 1
  /** 地面在屏幕上的位置，像素 */
  ground = 0
  /** 屏幕有几块砖宽 */
  span = 1

  readonly wanted: readonly ThingId[]
  found = new Set<ThingId>()
  bricks: Brick[]
  things: Thing[] = []
  stars: Star[] = []
  sparks: Spark[] = []
  /** 手指点过的地方 */
  marks: { x: number; h: number; age: number }[] = []
  crow: Crow | null
  /** 正在提示的砖块 */
  hinted: Brick | null = null
  pig = {
    x: 0,
    h: 0,
    v: 0,
    air: false,
    dir: 0 as -1 | 0 | 1,
    /** 走了多远，用来换脚 */
    stride: 0,
    /** 还要开心多久 */
    happy: 0,
    goal: null as Goal | null,
    /** 顶完眼前这块再去哪里 */
    next: null as Goal | null,
    target: null as Brick | null,
  }
  #happenings: Happening[] = []

  constructor(
    width: number,
    height: number,
    plan: Plan,
    private random: () => number = Math.random,
  ) {
    const friends = animalIds.filter((id) => id !== 'pig') as Exclude<AnimalId, 'pig'>[]
    this.wanted = shuffle<ThingId>(
      [...shuffle(friends, random).slice(0, plan.animals), ...shuffle(foodIds, random).slice(0, plan.foods)],
      random,
    )
    const room = plan.raise.length * plan.knocks
    const loot = shuffle<ThingId | 'star'>(
      [...this.wanted, ...Array.from({ length: room - this.wanted.length }, () => 'star' as const)],
      random,
    )
    this.bricks = plan.raise.map((raise, i) => ({
      x: 0,
      bottom: 0,
      raise,
      inside: loot.slice(i * plan.knocks, (i + 1) * plan.knocks),
      bumped: Infinity,
      tapped: Infinity,
    }))
    this.crow = plan.crow ? { x: 0, h: 0, dir: 1, age: 0, wait: 2, dizzy: null } : null
    this.#layout(width, height)
    // 从最左边那块砖旁边出发，不会一开始就站在正下方
    this.pig.x = clamp(this.bricks[0].x - 0.9, PIG / 2, this.span)
  }

  get complete() {
    return this.found.size === this.wanted.length
  }

  #layout(width: number, height: number) {
    const count = this.bricks.length
    this.ground = height * (height > width ? 0.8 : 0.85)
    // 最上面留给回家按钮和要找的东西
    const sky = this.ground - 96
    this.size = Math.min(sky / 4.5, width / (count * 1.3 + 0.3), 150)
    this.span = width / this.size
    const top = sky / this.size
    const gap = clamp(top - 3.6, 0.6, 1.3)
    const step = Math.min(this.span / (count + 0.2), 2.2)
    this.bricks.forEach((brick, i) => {
      brick.x = this.span / 2 + (i - (count - 1) / 2) * step
      brick.bottom = PIG + gap + brick.raise
    })
    if (this.crow) this.crow.h = Math.min(PIG + gap + 2.2, top - 0.4)
  }

  resize(width: number, height: number) {
    const before = this.span
    this.#layout(width, height)
    const scale = this.span / before
    const { pig } = this
    for (const thing of [pig, ...this.things, ...this.stars, ...this.sparks, ...this.marks]) thing.x *= scale
    if (this.crow) this.crow.x *= scale
    // 砖块挪了位置，正要去顶的重新走过去顶
    const brick = pig.target ?? pig.goal?.brick
    if (brick) {
      pig.goal = { x: brick.x, brick }
      pig.target = null
      pig.air = false
      pig.h = pig.v = 0
    } else if (pig.goal) pig.goal.x *= scale
    if (pig.next) pig.next.x = pig.next.brick?.x ?? pig.next.x * scale
  }

  /** 点屏幕上的一个位置（像素） */
  tap(px: number, py: number): Tapped {
    const x = px / this.size
    const h = (this.ground - py) / this.size
    this.marks.push({ x, h, age: 0 })

    const { crow, pig } = this
    if (crow && crow.wait <= 0 && Math.hypot(crow.x - x, crow.h - h) < 0.6) {
      this.#spin(crow)
      return { type: 'crow' }
    }
    const onPig = Math.abs(pig.x - x) < PIG / 2 && h > pig.h - 0.2 && h < pig.h + PIG
    if (!onPig) {
      const thing = this.things.find((t) => Math.hypot(t.x - x, t.h + THING / 2 - h) < 0.55)
      if (thing) {
        if (thing.h === 0) thing.v = 5.5
        return { type: 'thing', id: thing.id }
      }
    }
    // 点地面就走过去；点小猪、砖块或者天上，都去顶最近的那块砖
    if (!onPig && h < PIG) this.#go({ x: clamp(x, PIG / 2, this.span - PIG / 2), brick: null })
    else this.jumpAt(this.#nearest(x))
    return { type: 'pig' }
  }

  jumpAt(brick: Brick) {
    brick.tapped = 0
    this.#go({ x: brick.x, brick })
  }

  /** 说好去顶一块砖就先顶完，后点的记成下一个。不然孩子飞快地连点时，小猪只会来回跑 */
  #go(goal: Goal) {
    const { pig } = this
    if (pig.air || pig.goal?.brick) pig.next = goal
    else pig.goal = goal
  }

  /** 小猪最后会停在哪里 */
  get #heading() {
    const { pig } = this
    return (pig.next ?? pig.goal ?? pig).x
  }

  /** 键盘：左右走到旁边那块砖下面 */
  step(dir: -1 | 1) {
    const from = this.#heading
    const next = this.bricks.filter((b) => (b.x - from) * dir > 0.1).sort((a, b) => (a.x - b.x) * dir)[0]
    if (next) this.#go({ x: next.x, brick: null })
  }

  jumpHere() {
    this.jumpAt(this.#nearest(this.#heading))
  }

  /** 随便拍键盘时，去顶一块还有东西的砖 */
  jumpAny() {
    const full = this.bricks.filter((b) => b.inside.length > 0)
    const from = full.length > 0 ? full : this.bricks
    this.jumpAt(from[Math.floor(this.random() * from.length)])
  }

  /** 提示一块里面还藏着东西的砖，挑离小猪最近的 */
  hint() {
    const { x } = this.pig
    const useful = this.bricks.filter((b) => b.inside.some((item) => item !== 'star'))
    this.hinted = useful.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] ?? null
  }

  #nearest(x: number) {
    return this.bricks.reduce((best, b) => (Math.abs(b.x - x) < Math.abs(best.x - x) ? b : best))
  }

  /** 走一小段时间，返回这段时间里发生的事 */
  update(dt: number): Happening[] {
    this.#happenings = []
    for (const brick of this.bricks) {
      brick.bumped += dt
      brick.tapped += dt
    }
    for (const mark of this.marks) mark.age += dt
    this.marks = this.marks.filter((m) => m.age < 0.5)
    this.#movePig(dt)
    this.#moveThings(dt)
    this.#moveStars(dt)
    this.#moveCrow(dt)
    return this.#happenings
  }

  #movePig(dt: number) {
    const { pig } = this
    pig.happy = Math.max(0, pig.happy - dt)
    if (pig.air) {
      pig.v -= GRAVITY * dt
      pig.h += pig.v * dt
      if (pig.target && pig.h >= pig.target.bottom - PIG) {
        pig.h = pig.target.bottom - PIG
        pig.v = -1
        this.#knock(pig.target)
        pig.target = null
      }
      if (pig.h <= 0) {
        pig.h = pig.v = 0
        pig.air = false
        pig.target = null
        pig.goal = pig.next
        pig.next = null
      }
      return
    }
    if (!pig.goal) return
    const away = pig.goal.x - pig.x
    // 屏幕再宽，两秒也走得到头
    const reach = Math.max(4.5, this.span / 2) * dt
    if (Math.abs(away) > reach) {
      pig.dir = away > 0 ? 1 : -1
      pig.x += pig.dir * reach
      pig.stride += reach
      return
    }
    pig.x = pig.goal.x
    pig.dir = 0
    if (pig.goal.brick) {
      pig.target = pig.goal.brick
      pig.air = true
      // 刚好够得着，再多一点点
      pig.v = Math.sqrt(2 * GRAVITY * (pig.target.bottom - PIG + 0.4))
    }
    pig.goal = null
  }

  #knock(brick: Brick) {
    brick.bumped = 0
    const item = brick.inside.shift()
    const top = brick.bottom + 1
    this.#burst(brick.x, brick.bottom, item ? 10 : 4)
    if (!item) {
      this.#happenings.push({ type: 'knock', found: null, empty: true })
      return
    }
    if (this.hinted === brick) this.hinted = null
    // 飞到乌鸦那么高，运气好就能碰到它
    const peak = Math.max(this.crow?.h ?? 0, top + 0.8)
    // 往屏幕中间偏，不会一下跳出画面
    const vx = clamp((this.span / 2 - brick.x) * 0.3 + (this.random() - 0.5) * 2, -1.6, 1.6)
    const launch = { x: brick.x, h: top - 0.4, vx, v: Math.sqrt(2 * FLOAT * (peak - top + 0.4)), age: 0 }
    this.pig.happy = 0.8
    if (item === 'star') this.stars.push(launch)
    else {
      this.found.add(item)
      this.things.push({ ...launch, id: item, angle: 0, rest: 0 })
    }
    this.#happenings.push({ type: 'knock', found: item === 'star' ? null : item, empty: false })
  }

  #moveThings(dt: number) {
    const { pig } = this
    for (const t of this.things) {
      t.age += dt
      const animal = isAnimal(t.id)
      if (t.h > 0 || t.v > 0) {
        t.v -= FLOAT * dt
        t.h += t.v * dt
        t.x += t.vx * dt
        if (t.h <= 0) {
          t.h = t.v = 0
          t.rest = 0.4 + this.random() * 0.9
          // 动物偶尔掉头，食物一直往一边滚
          if (animal && this.random() < 0.3) t.vx = -t.vx
          const pace = animal ? 1 : 1.3
          t.vx = (t.vx < 0 ? -1 : 1) * pace
        }
      } else if (animal) {
        t.rest -= dt
        if (t.rest <= 0) t.v = 3.6
      } else t.x += t.vx * dt
      if (!animal) t.angle += (t.vx * dt) / (THING / 2)
      // 碰到屏幕边就转回来
      if (t.x < THING / 2) t.vx = Math.abs(t.vx)
      if (t.x > this.span - THING / 2) t.vx = -Math.abs(t.vx)
      t.x = clamp(t.x, THING / 2, this.span - THING / 2)
    }
    // 滚到脚边的食物，小猪啊呜一口吃掉。刚蹦出来的先让孩子看清楚
    const eaten = this.things.filter(
      (t) => !isAnimal(t.id) && t.age > 1.6 && t.h < 0.5 && pig.h < 0.5 && Math.abs(t.x - pig.x) < 0.7,
    )
    for (const t of eaten) {
      this.#burst(t.x, 0.6, 6)
      pig.happy = 0.8
      this.#happenings.push({ type: 'eat' })
    }
    if (eaten.length > 0) this.things = this.things.filter((t) => !eaten.includes(t))
  }

  #moveStars(dt: number) {
    const { pig } = this
    for (const s of this.stars) {
      s.age += dt
      s.v -= FLOAT * dt
      s.h += s.v * dt
      s.x = clamp(s.x + s.vx * dt, 0.4, this.span - 0.4)
      if (s.h <= 0) {
        s.h = 0
        s.v = s.v < -1.5 ? -s.v * 0.45 : 0
        s.vx *= 0.5
      }
    }
    this.stars = this.stars.filter((s) => {
      const caught = s.age > 0.7 && Math.abs(s.x - pig.x) < 0.7 && Math.abs(s.h - pig.h) < 0.9
      if (caught) {
        this.#burst(s.x, s.h + 0.4, 6)
        this.#happenings.push({ type: 'star' })
      }
      return !caught && s.age < STAR_LIFE
    })
    for (const s of this.sparks) {
      s.age += dt
      s.v -= FLOAT * dt
      s.h += s.v * dt
      s.x += s.vx * dt
    }
    this.sparks = this.sparks.filter((s) => s.age < SPARK_LIFE)
  }

  #moveCrow(dt: number) {
    const { crow } = this
    if (!crow) return
    if (crow.wait > 0) {
      crow.wait -= dt
      if (crow.wait > 0) return
      crow.dir = this.random() < 0.5 ? 1 : -1
      crow.x = crow.dir > 0 ? -0.6 : this.span + 0.6
    }
    crow.age += dt
    if (crow.dizzy !== null) {
      crow.dizzy += dt
      if (crow.dizzy >= DIZZY) crow.dizzy = null
      return
    }
    crow.x += crow.dir * 1.3 * dt
    if (crow.x < -0.7 || crow.x > this.span + 0.7) crow.wait = 3
    const hit = [...this.things, ...this.stars].some(
      // 乌鸦自己掉的星星不算，不然会一直转
      (t) => t.v > 0 && t.h > 1 && t.age > 0.1 && Math.hypot(t.x - crow.x, t.h + 0.4 - crow.h) < 0.75,
    )
    if (hit) {
      this.#spin(crow)
      this.#happenings.push({ type: 'crow' })
    }
  }

  /** 乌鸦转个圈，掉下一颗星星，再接着飞 */
  #spin(crow: Crow) {
    if (crow.dizzy !== null) return
    crow.dizzy = 0
    this.stars.push({ x: crow.x, h: crow.h - 0.4, vx: 0, v: 0, age: 0 })
  }

  #burst(x: number, h: number, count: number) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + this.random()
      const speed = 1.5 + this.random() * 2.5
      this.sparks.push({
        x,
        h,
        vx: Math.cos(angle) * speed,
        v: Math.sin(angle) * speed + 1,
        r: 0.04 + this.random() * 0.05,
        color: i,
        age: 0,
      })
    }
  }
}
