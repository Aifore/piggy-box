import { animalIds, animals, type AnimalId } from '../../art/animals'
import { colorIds, foodIds, foods, type ColorId, type FoodId } from '../../art/foods'
import { shuffle } from '../../lib/shuffle'
import type { Plan } from './plans'

/** 砖块里会蹦出来的东西。小猪自己是主角，不藏在里面 */
export type ThingId = Exclude<AnimalId, 'pig'> | FoodId
export const pictures: Record<ThingId, { name: string; image: string }> = { ...animals, ...foods }
export const isAnimal = (id: ThingId): id is Exclude<AnimalId, 'pig'> => id in animals
const friendIds = animalIds.filter((id) => id !== 'pig') as Exclude<AnimalId, 'pig'>[]

/**
 * 长度都以一块砖的边长为 1：x 从这一关最左边算起，h 是离地的高度。
 * 这样屏幕多大、怎么转，跳起来的手感都一样。
 */
export interface Brick {
  x: number
  /** 砖块底面的高度 */
  bottom: number
  raise: number
  /** 排在第几个位置，换位置时会变 */
  slot: number
  /** 还没顶出来的东西。照着牌子顶的关里顶不完，不看这个 */
  inside: (ThingId | 'star')[]
  /** 里面是什么。看图、看颜色和记位置的关才有 */
  label: ThingId | null
  /** 只看颜色的关，砖块是什么颜色 */
  color: ColorId | null
  /** 打开了多少，0 到 1 */
  open: number
  /** 还要打开几秒 */
  peek: number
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
  /** 挂在水坑上面，不会掉下来 */
  still?: boolean
}

export interface Spark extends Star {
  r: number
  /** 第几种颜色，-1 是水 */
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

export interface Puddle {
  x: number
  w: number
}

/** 要找的一样东西 */
export interface Wish {
  id: ThingId
  got: boolean
}

/** 小猪要去的地方，到了以后可能还要跳 */
interface Goal {
  x: number
  /** 跳起来顶它 */
  brick?: Brick
  /** 跳过它 */
  puddle?: Puddle
  /** 原地跳一下 */
  hop?: boolean
}

/**
 * found 正是要的；star 是星星；extra 蹦出来了但这会儿不用；
 * wrong 不是要的；empty 里面没有东西了
 */
export type Knock = 'found' | 'star' | 'extra' | 'wrong' | 'empty'
export type Happening =
  | { type: 'knock'; what: Knock; id: ThingId | null }
  /** wish 换了一题；close 砖块合上了；swap 开始换位置；win 这一关玩好了 */
  | { type: 'eat' | 'star' | 'crow' | 'splash' | 'leap' | 'wish' | 'close' | 'swap' | 'win' }

export type Tapped = { type: 'pig' | 'crow' } | { type: 'thing'; id: ThingId }

export const PIG = 1.1
export const THING = 0.85
export const STAR_LIFE = 7
export const SPARK_LIFE = 0.6
export const DIZZY = 1
const GRAVITY = 22
/** 蹦出来的东西落得慢一点，看得清楚 */
const FLOAT = 13
/** 地上最多留几样东西 */
const CROWD = 7
/** 换一次位置要几秒 */
const SWAP = 0.9

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** 顶砖块的全部规则，不涉及画面和声音 */
export class World {
  /** 一块砖是多少像素 */
  size = 1
  /** 地面在屏幕上的位置，像素 */
  ground = 0
  /** 这一关有几块砖宽，屏幕上看得到几块砖宽，看到的从哪里开始。除了走路的关，前两个一样 */
  span = 1
  view = 1
  cam = 0

  /** 这一题要找的 */
  wish: Wish[] = []
  /** 这一关要找的全部，庆祝时请出来 */
  readonly guests: readonly ThingId[]
  won = false
  bricks: Brick[]
  things: Thing[] = []
  stars: Star[] = []
  sparks: Spark[] = []
  puddles: Puddle[] = []
  /** 终点。找齐了门才会打开 */
  house: { x: number; ready: boolean } | null = null
  /** 手指点过的地方 */
  marks: { x: number; h: number; age: number }[] = []
  crow: Crow | null
  /** 正在提示的砖块 */
  hinted: Brick | null = null
  /** 记位置的关：先打开看，可能还要换位置，然后才能顶 */
  stage: 'show' | 'swap' | 'play' = 'play'
  pig = {
    x: 0,
    h: 0,
    vx: 0,
    v: 0,
    air: false,
    dir: 0 as -1 | 0 | 1,
    /** 走了多远，用来换脚 */
    stride: 0,
    /** 还要开心多久 */
    happy: 0,
    /** 还要在水坑里待多久、身上还要滴多久水 */
    dip: 0,
    wet: 0,
    goal: null as Goal | null,
    /** 做完眼前的事再去哪里 */
    next: null as Goal | null,
    /** 正在去顶的砖块 */
    target: null as Brick | null,
    /** 跳过水坑后落在哪里 */
    land: null as number | null,
  }
  #happenings: Happening[] = []
  #rounds: ThingId[][]
  /** 换下一题前等一会儿 */
  #rest = 0
  #mistakes = 0
  /** 孩子多久没动手了 */
  #idle = 0
  #time = 0
  #slots: number[] = []
  /** 最矮的砖离地多高 */
  #base = 0
  #left = 0
  #swaps = 0
  #swap: { slot: number; time: number } | null = null
  /** 最近换过的两处 */
  #swapped: number[] = []

  constructor(
    width: number,
    height: number,
    private plan: Plan,
    private random: () => number = Math.random,
  ) {
    const make = (raise: number, slot: number, more: Partial<Brick> = {}): Brick => ({
      x: 0,
      bottom: 0,
      raise,
      slot,
      inside: [],
      label: null,
      color: null,
      open: 0,
      peek: 0,
      bumped: Infinity,
      tapped: Infinity,
      ...more,
    })
    const pick = (animals: number, food: number) =>
      shuffle<ThingId>([...shuffle(friendIds, random).slice(0, animals), ...shuffle(foodIds, random).slice(0, food)], random)
    /** 把要找的东西和星星分到每块砖里 */
    const hide = (wanted: readonly ThingId[], raise: readonly number[], knocks: number) => {
      const stars = Array.from({ length: raise.length * knocks - wanted.length }, () => 'star' as const)
      const loot = shuffle<ThingId | 'star'>([...wanted, ...stars], random)
      return raise.map((up, i) => make(up, i, { inside: loot.slice(i * knocks, (i + 1) * knocks) }))
    }

    if (plan.kind === 'hide') {
      const wanted = pick(plan.animals, plan.foods)
      this.bricks = hide(wanted, plan.raise, plan.knocks)
      this.#rounds = [wanted]
    } else if (plan.kind === 'walk') {
      const wanted = pick(plan.animals, plan.foods)
      const raise = [...plan.track].filter((c) => c === 'b' || c === 'B').map((c) => (c === 'B' ? 0.4 : 0))
      this.bricks = hide(wanted, raise, 1)
      this.#rounds = [wanted]
      this.#pave(plan.track)
    } else if (plan.kind === 'order') {
      const count = plan.raise.length
      const menu =
        plan.by === 'picture'
          ? shuffle(foodIds, random).slice(0, count)
          : shuffle(colorIds, random)
              .slice(0, count)
              .map((color) => this.#pick(foodIds.filter((id) => foods[id].color === color)))
      this.bricks = menu.map((label, i) =>
        make(plan.raise[i], i, { label, color: plan.by === 'color' ? foods[label].color : null }),
      )
      // 轮着要，前后两题不会要一样的
      const turns = shuffle(menu, random)
      let turn = 0
      this.#rounds = plan.rounds.map((counts) =>
        counts.flatMap((n) => {
          const id = turns[turn++ % turns.length]
          return Array.from({ length: n }, () => id)
        }),
      )
    } else {
      const animals = Math.ceil(plan.bricks / 2)
      const wanted = pick(animals, plan.bricks - animals)
      this.bricks = wanted.map((label, i) => make(0, i, { label, inside: [label], open: 1 }))
      this.#rounds = shuffle(wanted, random).map((id) => [id])
      this.stage = 'show'
      this.#left = plan.show
      this.#swaps = plan.swaps
    }
    this.guests = [...new Set(this.#rounds.flat())]
    this.#ask()
    this.crow = plan.crow ? { x: 0, h: 0, dir: 1, age: 0, wait: 2, dizzy: null } : null
    this.#layout(width, height)
    // 从最左边那块砖旁边出发，不会一开始就站在正下方
    this.pig.x = clamp(this.bricks[0].x - 0.9, PIG / 2, this.span)
    this.cam = this.#camera
  }

  /** 走路的关：从左到右排好砖块、水坑和终点的房子 */
  #pave(track: string) {
    let edge = 1.4
    let i = 0
    for (const c of track) {
      if (c === 'b' || c === 'B') {
        this.bricks[i++].x = edge + 0.65
        edge += 1.9
      } else {
        const w = c === 'P' ? 2 : 1.4
        const x = edge + 0.3 + w / 2
        this.puddles.push({ x, w })
        // 走过去碰不到，跳过去正好拿到
        this.stars.push({ x, h: 2.1, vx: 0, v: 0, age: 1, still: true })
        edge += w + 1.2
      }
    }
    this.house = { x: edge + 1.2, ready: false }
    this.span = edge + 2.9
  }

  #layout(width: number, height: number) {
    const walk = this.plan.kind === 'walk'
    const count = walk ? 3 : this.bricks.length
    this.ground = height * (height > width ? 0.8 : 0.85)
    // 最上面留给回家按钮和要找的东西
    const sky = this.ground - 96
    this.size = Math.min(sky / 4.5, width / (count * 1.3 + 0.3), 150)
    this.view = width / this.size
    if (!walk) this.span = this.view
    const top = sky / this.size
    const gap = clamp(top - 3.6, 0.6, 1.3)
    this.#base = PIG + gap
    const step = Math.min(this.span / (count + 0.2), 2.2)
    this.#slots = this.bricks.map((b, i) => (walk ? b.x : this.span / 2 + (i - (count - 1) / 2) * step))
    if (this.crow) this.crow.h = Math.min(PIG + gap + 2.2, top - 0.4)
    this.#place()
  }

  /** 砖块现在该在哪里：会上下飘，换位置时一块从另一块上面绕过去 */
  #place() {
    const float = this.plan.kind === 'recall' ? this.plan.float : 0
    for (const brick of this.bricks) {
      const { slot } = brick
      brick.x = this.#slots[slot]
      brick.bottom = this.#base + brick.raise + (float * (1 + Math.sin(this.#time * 1.5 + slot * 1.9))) / 2
      const swap = this.#swap
      if (!swap || swap.time < 0 || (slot !== swap.slot && slot !== swap.slot + 1)) continue
      const t = Math.min(1, swap.time / SWAP)
      const ease = t * t * (3 - 2 * t)
      const other = slot === swap.slot ? slot + 1 : swap.slot
      brick.x += (this.#slots[other] - brick.x) * ease
      if (slot === swap.slot) brick.bottom += Math.sin(ease * Math.PI) * 1.1
    }
  }

  get #camera() {
    const room = this.span - this.view
    return room > 0 ? clamp(this.pig.x - this.view * 0.42, 0, room) : room / 2
  }

  resize(width: number, height: number) {
    const before = this.span
    this.#layout(width, height)
    // 走路的关长短不变，其他关跟着屏幕变宽变窄
    const scale = this.span / before
    const { pig } = this
    for (const thing of [pig, ...this.things, ...this.stars, ...this.sparks, ...this.marks]) thing.x *= scale
    if (this.crow) this.crow.x *= scale
    for (const goal of [pig.goal, pig.next]) if (goal && !goal.brick) goal.x *= scale
    // 砖块挪了位置，正要去顶的重新走过去顶
    if (pig.target) {
      pig.goal = { x: pig.target.x, brick: pig.target }
      pig.target = null
      pig.air = false
      pig.h = pig.v = 0
    }
    this.cam = this.#camera
  }

  /** 换下一题 */
  #ask() {
    this.wish = (this.#rounds.shift() ?? []).map((id) => ({ id, got: false }))
    this.#mistakes = 0
  }

  /** 牌子上还缺它 */
  #lacks(id: ThingId | 'star' | null) {
    return this.wish.some((w) => w.id === id && !w.got)
  }

  /** 里面还有东西，醒着 */
  isAwake(brick: Brick) {
    return this.plan.kind === 'order' || brick.inside.length > 0
  }

  /** 顶它能得到这会儿正要的东西 */
  isUseful(brick: Brick) {
    return this.plan.kind === 'order' ? this.#lacks(brick.label) : brick.inside.some((item) => this.#lacks(item))
  }

  #inView(x: number) {
    return x > this.cam + 0.3 && x < this.cam + this.view - 0.3
  }

  /** 走路的关：该去的地方在屏幕外面，孩子又停下来了，就在屏幕边上指一指 */
  get pointer(): -1 | 0 | 1 {
    if (!this.house || this.won || this.#idle < 2.5) return 0
    const useful = this.bricks.filter((b) => this.isUseful(b)).map((b) => b.x)
    if (useful.length === 0) useful.push(this.house.x)
    if (useful.some((x) => this.#inView(x))) return 0
    return this.#closest(useful, (x) => x, this.pig.x)! > this.pig.x ? 1 : -1
  }

  /** 点屏幕上的一个位置（像素） */
  tap(px: number, py: number): Tapped {
    const x = px / this.size + this.cam
    const h = (this.ground - py) / this.size
    this.marks.push({ x, h, age: 0 })
    this.#idle = 0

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
      const puddle = this.puddles.find((p) => Math.abs(p.x - x) < p.w / 2 + 0.3)
      if (puddle) {
        this.#leapOver(puddle)
        return { type: 'pig' }
      }
    }
    const spot = clamp(x, PIG / 2, this.span - PIG / 2)
    const atHouse = this.house !== null && Math.abs(this.house.x - x) < 1.2
    // 点地面就走过去；点小猪、砖块或者天上，都去顶最近的那块砖
    if (atHouse) this.#go({ x: this.house!.x })
    else if (!onPig && h < PIG) this.#go({ x: spot })
    else {
      const brick = this.#nearest(x)
      if (this.stage !== 'play') this.#go({ x: spot })
      // 走路的关砖块隔得远，附近没有就原地跳一下
      else if (this.house && Math.abs(brick.x - x) > 1.2) this.#go({ x: onPig ? pig.x : spot, hop: true })
      else this.jumpAt(brick)
    }
    return { type: 'pig' }
  }

  jumpAt(brick: Brick) {
    // 还在给孩子看、还在换位置，先不能顶
    if (this.stage !== 'play') return
    brick.tapped = 0
    this.#go({ x: brick.x, brick })
  }

  #leapOver(puddle: Puddle) {
    const dir = this.#heading < puddle.x ? 1 : -1
    this.#go({ x: puddle.x + dir * (puddle.w / 2 + 0.45), puddle })
  }

  /** 说好去跳就先跳完，后点的记成下一个。不然孩子飞快地连点时，小猪只会来回跑 */
  #go(goal: Goal) {
    const { pig } = this
    this.#idle = 0
    if (pig.air || pig.goal?.brick || pig.goal?.puddle) pig.next = goal
    else pig.goal = goal
  }

  /** 小猪最后会停在哪里 */
  get #heading() {
    const { pig } = this
    return pig.next?.x ?? pig.goal?.x ?? pig.land ?? pig.x
  }

  /** 键盘：左右走到旁边那块砖下面，碰到水坑就跳过去 */
  step(dir: -1 | 1) {
    const from = this.#heading
    const stops = [...this.bricks, ...this.puddles, ...(this.house ? [this.house] : [])]
    const next = stops.filter((s) => (s.x - from) * dir > 0.1).sort((a, b) => (a.x - b.x) * dir)[0]
    if (!next) return
    if ('w' in next) this.#leapOver(next)
    else this.#go({ x: next.x })
  }

  jumpHere() {
    const x = this.#heading
    const brick = this.#nearest(x)
    if (this.house && Math.abs(brick.x - x) > 1.2) this.#go({ x, hop: true })
    else this.jumpAt(brick)
  }

  /** 随便拍键盘时，去顶一块还有东西的砖；眼前没有就接着往前走 */
  jumpAny() {
    const full = this.bricks.filter((b) => this.isAwake(b) && this.#inView(b.x))
    if (full.length > 0) this.jumpAt(this.#pick(full))
    else if (this.house) {
      const useful = this.#closest(this.bricks.filter((b) => this.isUseful(b)), (b) => b.x, this.pig.x)
      this.step(useful && useful.x < this.pig.x ? -1 : 1)
    } else this.jumpAt(this.#pick(this.bricks))
  }

  /** 孩子停下来了。记位置的关先再给看一眼，还不行才指出来是哪块 */
  hint(count = 1) {
    if (this.won || this.stage !== 'play' || this.#rest > 0) return
    if (this.plan.kind === 'recall' && count === 0) {
      for (const brick of this.bricks) if (this.isAwake(brick)) brick.peek = 1.8
      return
    }
    const useful = this.bricks.filter((b) => this.isUseful(b))
    this.hinted = this.#closest(useful, (b) => b.x, this.pig.x)
  }

  #closest<T>(list: readonly T[], where: (item: T) => number, x: number): T | null {
    let best: T | null = null
    for (const item of list) if (best === null || Math.abs(where(item) - x) < Math.abs(where(best) - x)) best = item
    return best
  }

  #nearest(x: number) {
    return this.#closest(this.bricks, (b) => b.x, x)!
  }

  #pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.random() * list.length)]
  }

  /** 走一小段时间，返回这段时间里发生的事 */
  update(dt: number): Happening[] {
    this.#happenings = []
    this.#time += dt
    this.#idle += dt
    for (const brick of this.bricks) {
      brick.bumped += dt
      brick.tapped += dt
      brick.peek -= dt
      const open = this.stage === 'show' || brick.peek > 0
      brick.open = clamp(brick.open + (open ? 4 : -4) * dt, 0, 1)
    }
    for (const mark of this.marks) mark.age += dt
    this.marks = this.marks.filter((m) => m.age < 0.5)
    this.#rehearse(dt)
    this.#place()
    if (this.#rest > 0) {
      this.#rest -= dt
      if (this.#rest <= 0) {
        this.#ask()
        this.#tell('wish')
      }
    }
    this.#movePig(dt)
    this.#moveThings(dt)
    this.#moveStars(dt)
    this.cam += (this.#camera - this.cam) * Math.min(1, dt * 5)
    this.#moveCrow(dt)
    return this.#happenings
  }

  #tell(type: Exclude<Happening['type'], 'knock'>) {
    this.#happenings.push({ type })
  }

  /** 记位置的关：打开看一会儿，合上，再换几次位置 */
  #rehearse(dt: number) {
    if (this.stage === 'show') {
      this.#left -= dt
      if (this.#left > 0) return
      this.#tell('close')
      this.stage = this.#swaps > 0 ? 'swap' : 'play'
      if (this.#swaps > 0) this.#shift(0.5)
    } else if (this.stage === 'swap' && this.#swap) {
      const waiting = this.#swap.time < 0
      this.#swap.time += dt
      if (waiting && this.#swap.time >= 0) this.#tell('swap')
      if (this.#swap.time < SWAP) return
      const { slot } = this.#swap
      for (const brick of this.bricks) {
        if (brick.slot === slot) brick.slot = slot + 1
        else if (brick.slot === slot + 1) brick.slot = slot
      }
      this.#swapped = [slot, ...this.#swapped].slice(0, 2)
      if (--this.#swaps > 0) this.#shift(0.2)
      else {
        this.#swap = null
        this.stage = 'play'
      }
    }
  }

  /** 挑相邻的两块换位置。避开最近换过的，不然换来换去可能又变回原样 */
  #shift(wait: number) {
    const slots = this.bricks.map((_, i) => i).filter((i) => i < this.bricks.length - 1 && !this.#swapped.includes(i))
    this.#swap = { slot: this.#pick(slots), time: -wait }
  }

  #movePig(dt: number) {
    const { pig } = this
    pig.happy = Math.max(0, pig.happy - dt)
    if (pig.wet > 0) {
      pig.wet -= dt
      if (this.random() < dt * 14) this.#drop(pig.x + (this.random() - 0.5) * 0.7, pig.h + 0.4)
    }
    if (pig.dip > 0) {
      pig.dip -= dt
      const puddle = this.#closest(this.puddles, (p) => p.x, pig.x)!
      pig.x += (puddle.x - pig.x) * Math.min(1, dt * 8)
      if (pig.dip <= 0) this.#launch(puddle.x + (pig.dir || 1) * (puddle.w / 2 + 0.45))
      return
    }
    if (pig.air) {
      this.#fly(dt)
      return
    }
    // 只是走路的话，马上改去新点的地方
    if (pig.next && !pig.goal?.brick && !pig.goal?.puddle) {
      pig.goal = pig.next
      pig.next = null
    }
    const { goal } = pig
    if (!goal) {
      pig.dir = 0
      return
    }
    if (goal.puddle) {
      const { x, w } = goal.puddle
      const dir = pig.x < x ? 1 : -1
      const edge = x - dir * (w / 2 + 0.3)
      if ((edge - pig.x) * dir > 0 && !this.#walk(edge, dt)) return
      pig.goal = null
      this.#launch(x + dir * (w / 2 + 0.45))
      this.#tell('leap')
      return
    }
    if (!this.#walk(goal.brick?.x ?? goal.x, dt)) return
    pig.goal = null
    pig.dir = 0
    if (goal.brick) {
      pig.target = goal.brick
      pig.air = true
      // 刚好够得着，再多一点点。会飘的砖按飘得最高算
      const float = this.plan.kind === 'recall' ? this.plan.float : 0
      pig.v = Math.sqrt(2 * GRAVITY * (this.#base + goal.brick.raise + float - PIG + 0.4))
    } else if (goal.hop) {
      pig.air = true
      pig.v = 6
    } else if (this.house && Math.abs(pig.x - this.house.x) < 0.6) {
      if (this.house.ready) this.#win()
      // 还没找齐，马上指一指该去哪边
      else this.#idle = 2.5
    }
  }

  /** 往 x 走一步，走到了返回 true。走进水坑会扑通一声 */
  #walk(x: number, dt: number) {
    const { pig } = this
    const away = x - pig.x
    // 屏幕再宽，两秒也走得到头
    const reach = Math.max(4.5, this.view / 2) * dt
    if (Math.abs(away) <= reach) {
      pig.x = x
      return true
    }
    pig.dir = away > 0 ? 1 : -1
    pig.x += pig.dir * reach
    pig.stride += reach
    if (this.puddles.some((p) => Math.abs(p.x - pig.x) < p.w / 2 - 0.05)) {
      pig.dip = 0.7
      pig.wet = 2.2
      pig.h = -0.3
      for (let i = 0; i < 14; i++) this.#drop(pig.x, 0.1, 5)
      this.#tell('splash')
    }
    return false
  }

  /** 跳到前面 x 的地方 */
  #launch(x: number) {
    const { pig } = this
    const time = 0.5 + Math.abs(x - pig.x) * 0.1
    pig.dir = x > pig.x ? 1 : -1
    pig.air = true
    pig.land = x
    pig.h = 0
    pig.vx = (x - pig.x) / time
    pig.v = (GRAVITY * time) / 2
  }

  #fly(dt: number) {
    const { pig } = this
    pig.v -= GRAVITY * dt
    pig.h += pig.v * dt
    pig.x += pig.vx * dt
    if (pig.target) {
      pig.x = pig.target.x
      if (pig.h >= pig.target.bottom - PIG) {
        pig.h = pig.target.bottom - PIG
        pig.v = -1
        this.#knock(pig.target)
        pig.target = null
      }
    }
    if (pig.h > 0) return
    pig.x = pig.land ?? pig.x
    pig.h = pig.v = pig.vx = 0
    pig.air = false
    pig.target = pig.land = null
  }

  #knock(brick: Brick) {
    brick.bumped = 0
    const { plan } = this
    if (this.hinted === brick) this.hinted = null
    const awake = this.isAwake(brick)
    this.#burst(brick.x, brick.bottom, awake ? 10 : 4)
    if (!awake) {
      this.#happenings.push({ type: 'knock', what: 'empty', id: null })
      return
    }
    // 牌子刚收齐、下一题还没出来时，不算对也不算错
    const between = this.#rest > 0 || this.won
    if (plan.kind === 'recall' && !this.#lacks(brick.label)) {
      brick.peek = 1.4
      this.#happenings.push({ type: 'knock', what: between ? 'extra' : 'wrong', id: null })
      if (!between) this.#wrong()
      return
    }
    const item = plan.kind === 'order' ? brick.label! : brick.inside.shift()!
    this.#toss(brick, item)
    if (item === 'star') {
      this.#happenings.push({ type: 'knock', what: 'star', id: null })
      this.pig.happy = 0.8
      return
    }
    const wish = this.wish.find((w) => w.id === item && !w.got)
    if (!wish) {
      // 牌子上有、只是已经够了，多半是多点了一下，也不算错
      const fine = between || this.wish.some((w) => w.id === item)
      this.#happenings.push({ type: 'knock', what: fine ? 'extra' : 'wrong', id: item })
      if (!fine) this.#wrong()
      return
    }
    wish.got = true
    this.pig.happy = 0.8
    this.#mistakes = 0
    this.#happenings.push({ type: 'knock', what: 'found', id: item })
    if (this.wish.some((w) => !w.got)) return
    this.hinted = null
    if (this.#rounds.length > 0) this.#rest = 1.6
    else if (this.house) this.house.ready = true
    else this.#win()
  }

  /** 连着错两次就指出来 */
  #wrong() {
    if (++this.#mistakes < 2) return
    this.#mistakes = 0
    this.hint()
  }

  #win() {
    if (this.won) return
    this.won = true
    this.hinted = null
    this.pig.happy = 5
    this.#tell('win')
  }

  /** 东西从砖块上面蹦出来 */
  #toss(brick: Brick, item: ThingId | 'star') {
    const top = brick.bottom + 1
    // 飞到乌鸦那么高，运气好就能碰到它
    const peak = Math.max(this.crow?.h ?? 0, top + 0.8)
    // 往屏幕中间偏，不会一下跳出画面
    const middle = this.cam + this.view / 2
    const vx = clamp((middle - brick.x) * 0.3 + (this.random() - 0.5) * 2, -1.6, 1.6)
    const start = { x: brick.x, h: top - 0.4, vx, v: Math.sqrt(2 * FLOAT * (peak - top + 0.4)), age: 0 }
    if (item === 'star') {
      this.stars.push(start)
      return
    }
    this.things.push({ ...start, id: item, angle: 0, rest: 0 })
    // 地上太挤了，最早的食物先不见
    const oldest = this.things.find((t) => !isAnimal(t.id))
    if (this.things.length > CROWD && oldest) {
      this.#burst(oldest.x, oldest.h + 0.4, 6)
      this.things = this.things.filter((t) => t !== oldest)
    }
  }

  /** x 所在的这段平地，两头是水坑或者屏幕边 */
  #field(x: number): [number, number] {
    let from = 0
    let to = this.span
    for (const p of this.puddles) {
      if (p.x < x) from = Math.max(from, p.x + p.w / 2)
      else to = Math.min(to, p.x - p.w / 2)
    }
    return [from + THING / 2, to - THING / 2]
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
      // 碰到屏幕边或者水坑就转回来
      const [from, to] = this.#field(t.x)
      if (t.x < from) t.vx = Math.abs(t.vx)
      if (t.x > to) t.vx = -Math.abs(t.vx)
      t.x = clamp(t.x, from, to)
    }
    // 滚到脚边的食物，小猪啊呜一口吃掉。刚蹦出来的先让孩子看清楚
    const eaten = this.things.filter(
      (t) => !isAnimal(t.id) && t.age > 1.6 && t.h < 0.5 && pig.h < 0.5 && Math.abs(t.x - pig.x) < 0.7,
    )
    for (const t of eaten) {
      this.#burst(t.x, 0.6, 6)
      pig.happy = Math.max(pig.happy, 0.8)
      this.#tell('eat')
    }
    if (eaten.length > 0) this.things = this.things.filter((t) => !eaten.includes(t))
  }

  #moveStars(dt: number) {
    const { pig } = this
    for (const s of this.stars) {
      s.age += dt
      if (s.still) continue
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
        this.#tell('star')
      }
      return !caught && (s.still || s.age < STAR_LIFE)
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
    const { crow, cam, view } = this
    if (!crow) return
    if (crow.wait > 0) {
      crow.wait -= dt
      if (crow.wait > 0) return
      crow.dir = this.random() < 0.5 ? 1 : -1
      crow.x = crow.dir > 0 ? cam - 0.6 : cam + view + 0.6
    }
    crow.age += dt
    if (crow.dizzy !== null) {
      crow.dizzy += dt
      if (crow.dizzy >= DIZZY) crow.dizzy = null
      return
    }
    crow.x += crow.dir * 1.3 * dt
    if (crow.x < cam - 0.7 || crow.x > cam + view + 0.7) crow.wait = 3
    const hit = [...this.things, ...this.stars].some(
      // 乌鸦自己掉的星星不算，不然会一直转
      (t) => t.v > 0 && t.h > 1 && t.age > 0.1 && Math.hypot(t.x - crow.x, t.h + 0.4 - crow.h) < 0.75,
    )
    if (hit) {
      this.#spin(crow)
      this.#tell('crow')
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

  /** 一滴水。power 越大溅得越高 */
  #drop(x: number, h: number, power = 0) {
    this.sparks.push({
      x,
      h,
      vx: (this.random() - 0.5) * power,
      v: power * (0.5 + this.random() * 0.6),
      r: 0.05 + this.random() * 0.05,
      color: -1,
      age: 0,
    })
  }
}
