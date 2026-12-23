import { colorIds, colors, foodIds, foods, type ColorId, type FoodId } from '../../art/foods'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'

/** 小猪想吃什么：某种颜色的，几个某种食物，或者两种食物各几个 */
export type Wish = { count: number } & (
  | { kind: 'color'; color: ColorId }
  | { kind: 'food'; food: FoodId }
  | { kind: 'pair'; parts: readonly { food: FoodId; count: number }[] }
)

export interface Course {
  wish: Wish
  /** 摆在桌上的食物 */
  table: FoodId[]
}

export const MAX_TABLE = 6

/** fed 是这一道已经吃下的。两种食物时，吃够了的那种就不再要了 */
export function accepts(wish: Wish, food: FoodId, fed: readonly FoodId[] = []): boolean {
  if (wish.kind === 'pair')
    return wish.parts.some((part) => part.food === food && fed.filter((id) => id === food).length < part.count)
  return wish.kind === 'color' ? foods[food].color === wish.color : food === wish.food
}

/** 一局五道。color：几个某种颜色的；food：几个某种食物；pair：两种食物各几个 */
type Dish = { color: number } | { food: number } | { pair: readonly [number, number] }

const plans: PerLevel<Dish[]> = [
  [{ color: 1 }, { color: 2 }, { color: 2 }, { food: 2 }, { food: 3 }],
  [{ color: 1 }, { color: 2 }, { color: 2 }, { food: 3 }, { food: 4 }],
  [{ color: 1 }, { color: 2 }, { color: 2 }, { food: 4 }, { food: 5 }],
  [{ color: 2 }, { food: 4 }, { pair: [1, 1] }, { pair: [2, 1] }, { food: 5 }],
  [{ food: 4 }, { pair: [2, 1] }, { pair: [1, 2] }, { pair: [2, 2] }, { pair: [3, 1] }],
  [{ pair: [2, 2] }, { pair: [1, 3] }, { pair: [3, 2] }, { pair: [2, 3] }, { pair: [4, 1] }],
]

export function makeRound(level: number, random: () => number = Math.random): Course[] {
  const paints = shuffle(colorIds, random)
  // 每道换不一样的食物，不够了再从头轮
  const queue = [...shuffle(foodIds, random)]
  const next = () => {
    const food = queue.shift()!
    queue.push(food)
    return food
  }
  return plans[level].map((dish, i) => {
    if ('color' in dish)
      return course({ kind: 'color', color: paints[i], count: dish.color }, 3 + i, random)
    if ('food' in dish)
      return course({ kind: 'food', food: next(), count: dish.food }, dish.food + 2, random)
    const parts = dish.pair.map((count) => ({ food: next(), count }))
    const count = dish.pair[0] + dish.pair[1]
    return course({ kind: 'pair', parts, count }, count + 2, random)
  })
}

function course(wish: Wish, size: number, random: () => number): Course {
  const wanted =
    wish.kind === 'pair'
      ? wish.parts.flatMap(({ food, count }) => Array<FoodId>(count).fill(food))
      : wish.kind === 'food'
      ? Array<FoodId>(wish.count).fill(wish.food)
      : shuffle(
          foodIds.filter((id) => accepts(wish, id)),
          random,
        ).slice(0, wish.count)
  const others = shuffle(
    foodIds.filter((id) => !accepts(wish, id)),
    random,
  ).slice(0, Math.min(size, MAX_TABLE) - wanted.length)
  return { wish, table: shuffle([...wanted, ...others], random) }
}

/** 数数时念“二”，说数量时念“两” */
const counting = ['', '一', '二', '三', '四', '五']
const amount = (count: number) => (count === 2 ? '两' : counting[count])

const thing = (food: FoodId, count: number) =>
  `${amount(count)}${foods[food].measure}${foods[food].name}`

/** 气泡里从左到右画什么；got 是吃到了的 */
export function slotsOf(wish: Wish, fed: readonly FoodId[]): { food: FoodId | null; got: boolean }[] {
  if (wish.kind === 'pair')
    return wish.parts.flatMap(({ food, count }) => {
      const eaten = fed.filter((id) => id === food).length
      return Array.from({ length: count }, (_, i) => ({ food, got: i < eaten }))
    })
  return Array.from({ length: wish.count }, (_, i) => ({
    food: fed[i] ?? (wish.kind === 'food' ? wish.food : null),
    got: i < fed.length,
  }))
}

const both = (parts: readonly { food: FoodId; count: number }[]) =>
  parts.map(({ food, count }) => thing(food, count)).join('和')

export function askFor(wish: Wish): string {
  if (wish.kind === 'pair') return `小猪想吃${both(wish.parts)}！`
  if (wish.kind === 'food') return `小猪想吃${thing(wish.food, wish.count)}！`
  const color = colors[wish.color].name
  return wish.count === 1 ? `小猪想吃${color}的！` : `小猪想吃${amount(wish.count)}个${color}的！`
}

export const describe = (food: FoodId) => `${colors[foods[food].color].name}的${foods[food].name}`

/** 喂对了说什么；eaten 是这一道已经吃了几个 */
export function praise(wish: Wish, food: FoodId, eaten: number): string {
  const done = eaten === wish.count
  if (wish.kind === 'pair') return done ? `${both(wish.parts)}，真好吃！` : `${foods[food].name}！`
  if (wish.kind === 'food')
    return done ? `${counting[eaten]}！${thing(food, eaten)}，真好吃！` : `${counting[eaten]}！`
  return done ? `${describe(food)}，真好吃！` : `${describe(food)}！`
}

/** 喂错了只说清楚是什么、想要什么，不说“错” */
export function redirect(wish: Wish, food: FoodId): string {
  if (wish.kind === 'pair')
    return wish.parts.some((part) => part.food === food)
      ? `${foods[food].name}吃够啦，还想吃别的。`
      : `这是${foods[food].name}，小猪想吃${wish.parts.map((part) => foods[part.food].name).join('和')}。`
  const wanted = wish.kind === 'color' ? `${colors[wish.color].name}的` : foods[wish.food].name
  return wish.kind === 'color'
    ? `这是${describe(food)}，小猪想吃${wanted}。`
    : `这是${foods[food].name}，小猪想吃${wanted}。`
}
