import { animalIds, type AnimalId } from '../../art/animals'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'

export interface Bubble {
  x: number
  y: number
  r: number
  /** 上升速度，像素/秒 */
  speed: number
  phase: number
  color: number
  animal: AnimalId | null
}

/** 从泡泡里跳出来的小动物 */
export interface Critter {
  animal: AnimalId
  x: number
  y: number
  vx: number
  vy: number
  size: number
  age: number
}

/** 泡泡破掉时溅出的水珠 */
export interface Drop {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  color: number
  age: number
}

export interface Pop {
  bubble: Bubble
  /** 这只动物正好还缺，算一次 */
  isNew: boolean
}

export interface Plan {
  /** 要找几种动物，每种找几次 */
  kinds: number
  each: number
  /** 泡泡的快慢和大小，1 是平常的样子 */
  pace: number
  size: number
  /** 有多少是空泡泡，0 到 1 */
  empty: number
}

export const plans: PerLevel<Plan> = [
  { kinds: 4, each: 1, pace: 0.8, size: 1.12, empty: 0.2 },
  { kinds: 8, each: 1, pace: 1, size: 1, empty: 0.3 },
  { kinds: 8, each: 1, pace: 1.2, size: 0.9, empty: 0.4 },
  { kinds: 4, each: 3, pace: 1.2, size: 0.95, empty: 0.25 },
  { kinds: 6, each: 2, pace: 1.35, size: 0.88, empty: 0.35 },
  { kinds: 8, each: 2, pace: 1.5, size: 0.82, empty: 0.4 },
  { kinds: 6, each: 3, pace: 1.65, size: 0.8, empty: 0.4 },
  { kinds: 8, each: 3, pace: 1.8, size: 0.78, empty: 0.4 },
  { kinds: 5, each: 4, pace: 1.95, size: 0.75, empty: 0.35 },
  { kinds: 8, each: 3, pace: 2.1, size: 0.72, empty: 0.35 },
  { kinds: 6, each: 4, pace: 2.25, size: 0.7, empty: 0.3 },
  { kinds: 8, each: 4, pace: 2.4, size: 0.66, empty: 0.2 },
]

export const COLORS = 5
export const DROP_LIFE = 0.55
const SPAWN_GAP = 0.4

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** 泡泡世界的全部规则，不涉及画面和声音 */
export class World {
  bubbles: Bubble[] = []
  critters: Critter[] = []
  drops: Drop[] = []
  /** 这一局要找的动物 */
  readonly wanted: readonly AnimalId[]
  /** 每只找到了几次 */
  found = new Map<AnimalId, number>()
  #wait = 0

  constructor(
    public width: number,
    public height: number,
    private plan: Plan,
    private random: () => number = Math.random,
  ) {
    this.wanted = shuffle(animalIds, random).slice(0, plan.kinds)
    this.fill()
  }

  /** 找齐了所有动物 */
  get complete() {
    return this.wanted.every((id) => !this.#lacks(id))
  }

  #lacks(id: AnimalId) {
    return this.wanted.includes(id) && (this.found.get(id) ?? 0) < this.plan.each
  }

  /** 屏幕上同时有几个泡泡 */
  get target() {
    const r = this.#baseRadius
    return Math.round(clamp((this.width * this.height) / (r * r * 15), 5, 14))
  }

  get #baseRadius() {
    // 屏幕再小，泡泡也不会小到点不中
    return Math.max(50, Math.min(Math.min(this.width, this.height) * 0.135, 96) * this.plan.size)
  }

  /** 开局先放一些泡泡在屏幕上，不用等 */
  fill() {
    this.bubbles = []
    while (this.bubbles.length < this.target - 1) {
      const slot = this.bubbles.length / (this.target - 1)
      this.#spawn(this.height * (0.3 + 0.8 * slot))
    }
  }

  resize(width: number, height: number) {
    if (width === this.width && height === this.height) return
    const sx = width / this.width
    const sy = height / this.height
    this.width = width
    this.height = height
    for (const thing of [...this.bubbles, ...this.critters, ...this.drops]) {
      thing.x *= sx
      thing.y *= sy
    }
    for (const b of this.bubbles) {
      b.r = clamp(b.r, this.#baseRadius * 0.85, this.#baseRadius * 1.2)
      b.speed *= sy
    }
  }

  update(dt: number) {
    // 孩子一口气戳光之后，底下的新泡泡快点升上来，不让屏幕空着
    const line = this.height * 0.7
    const reachable = this.bubbles.filter((b) => b.y < line).length
    const hurry = reachable < this.target / 2 ? 3 : 1
    for (const b of this.bubbles) {
      b.phase += dt
      b.y -= b.speed * (b.y > line ? hurry : 1) * dt
      b.x = clamp(b.x + Math.sin(b.phase * 1.3) * 14 * dt, b.r, this.width - b.r)
    }
    this.bubbles = this.bubbles.filter((b) => b.y > -b.r)

    const gravity = this.height * 1.9
    for (const thing of [...this.critters, ...this.drops]) {
      thing.age += dt
      thing.vy += gravity * dt
      thing.x += thing.vx * dt
      thing.y += thing.vy * dt
    }
    this.critters = this.critters.filter((c) => c.y < this.height + c.size)
    this.drops = this.drops.filter((d) => d.age < DROP_LIFE)

    this.#wait -= dt
    if (this.#wait <= 0 && this.bubbles.length < this.target) {
      this.#spawn()
      this.#wait = SPAWN_GAP
    }
  }

  /** reach 大于 1 表示点在泡泡边上一点点也算点中 */
  popAt(x: number, y: number, reach: number): Pop | null {
    let best: Bubble | null = null
    let bestDistance = reach
    for (const b of this.bubbles) {
      const distance = Math.hypot(b.x - x, b.y - y) / b.r
      if (distance <= bestDistance) {
        best = b
        bestDistance = distance
      }
    }
    return best && this.#pop(best)
  }

  /** 随便戳破一个看得见的泡泡（键盘乱按时用） */
  popAny(): Pop | null {
    const visible = this.bubbles.filter((b) => b.y > b.r && b.y < this.height)
    return visible.length > 0 ? this.#pop(this.#pick(visible)) : null
  }

  #pop(bubble: Bubble): Pop {
    const { x, y, r, color, animal } = bubble
    this.bubbles = this.bubbles.filter((b) => b !== bubble)
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2 + this.random()
      const speed = r * (2 + this.random() * 2.5)
      this.drops.push({
        x: x + Math.cos(angle) * r * 0.8,
        y: y + Math.sin(angle) * r * 0.8,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - r,
        r: r * (0.06 + this.random() * 0.08),
        color,
        age: 0,
      })
    }
    const isNew = animal !== null && this.#lacks(animal)
    if (animal) {
      if (isNew) this.found.set(animal, (this.found.get(animal) ?? 0) + 1)
      this.critters.push({
        animal,
        x,
        y,
        // 往屏幕中间跳，不会一下跳出画面
        vx: (this.width / 2 - x) * 0.35,
        vy: -this.height * (0.6 + this.random() * 0.15),
        size: r * 1.9,
        age: 0,
      })
    }
    return { bubble, isNew }
  }

  #spawn(y?: number) {
    const r = this.#baseRadius * (0.85 + this.random() * 0.35)
    this.bubbles.push({
      x: this.#freeX(r, y ?? this.height + r),
      y: y ?? this.height + r,
      r,
      speed: (this.height / (9 + this.random() * 4)) * this.plan.pace,
      phase: this.random() * Math.PI * 2,
      color: Math.floor(this.random() * COLORS),
      animal: this.#nextAnimal(),
    })
  }

  /** 试几个位置，挑离其他泡泡最远的 */
  #freeX(r: number, y: number) {
    let best = this.width / 2
    let bestGap = -Infinity
    for (let i = 0; i < 6; i++) {
      const x = r + this.random() * (this.width - 2 * r)
      const gap = Math.min(...this.bubbles.map((b) => Math.hypot(b.x - x, b.y - y) - b.r))
      if (gap > bestGap) {
        best = x
        bestGap = gap
      }
    }
    return best
  }

  /** 有一些是空泡泡；还没找齐的动物会优先出现，不会卡在最后一只 */
  #nextAnimal(): AnimalId | null {
    if (this.random() < this.plan.empty) return null
    const showing = new Set(this.bubbles.map((b) => b.animal))
    const missing = this.wanted.filter((id) => this.#lacks(id) && !showing.has(id))
    return this.#pick(missing.length > 0 && this.random() < 0.4 ? missing : animalIds)
  }

  #pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.random() * list.length)]
  }
}
