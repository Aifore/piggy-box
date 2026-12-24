import { colorIds, colors, foodIds, foods, type ColorId, type FoodId } from '../../art/foods'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'

/** 小猪想吃什么：某种颜色的，几个某种食物，或者几种食物各几个 */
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

export const MAX_TABLE = 9
/** 前六关桌上少摆一点 */
const SMALL_TABLE = 6

/** fed 是这一道已经吃下的。几种食物时，吃够了的那种就不再要了 */
export function accepts(wish: Wish, food: FoodId, fed: readonly FoodId[] = []): boolean {
  if (wish.kind === 'pair')
    return wish.parts.some((part) => part.food === food && fed.filter((id) => id === food).length < part.count)
  return wish.kind === 'color' ? foods[food].color === wish.color : food === wish.food
}

/** 一局五道。color：几个某种颜色的；food：几个某种食物；pair：两种到四种食物各几个 */
type Dish = { color: number } | { food: number } | { pair: readonly number[] }

const plans: PerLevel<Dish[]> = [
  [{ color: 1 }, { color: 2 }, { color: 2 }, { food: 2 }, { food: 3 }],
  [{ color: 1 }, { color: 2 }, { color: 2 }, { food: 3 }, { food: 4 }],
  [{ color: 1 }, { color: 2 }, { color: 2 }, { food: 4 }, { food: 5 }],
  [{ color: 2 }, { food: 4 }, { pair: [1, 1] }, { pair: [2, 1] }, { food: 5 }],
  [{ food: 4 }, { pair: [2, 1] }, { pair: [1, 2] }, { pair: [2, 2] }, { pair: [3, 1] }],
  [{ pair: [2, 2] }, { pair: [1, 3] }, { pair: [3, 2] }, { pair: [2, 3] }, { pair: [4, 1] }],
  [{ food: 6 }, { pair: [3, 3] }, { pair: [1, 1, 1] }, { pair: [4, 2] }, { pair: [2, 1, 1] }],
  [{ pair: [3, 3] }, { pair: [2, 1, 2] }, { food: 7 }, { pair: [2, 2, 1] }, { pair: [5, 1] }],
  [{ pair: [2, 2, 2] }, { pair: [4, 3] }, { pair: [3, 1, 2] }, { pair: [2, 5] }, { pair: [1, 3, 2] }],
  [{ pair: [1, 1, 1, 1] }, { pair: [3, 4] }, { pair: [2, 2, 2] }, { pair: [2, 1, 1, 1] }, { pair: [3, 2, 2] }],
  [{ pair: [2, 1, 2, 1] }, { pair: [3, 3, 1] }, { pair: [1, 2, 1, 2] }, { pair: [4, 1, 2] }, { pair: [2, 2, 1, 1] }],
  [{ pair: [2, 2, 2, 1] }, { pair: [3, 1, 1, 2] }, { pair: [2, 3, 2] }, { pair: [1, 2, 3, 1] }, { pair: [1, 1, 2, 3] }],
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
  // 后六关总是摆满一桌
  const size = (few: number) => (level < 6 ? Math.min(few, SMALL_TABLE) : MAX_TABLE)
  return plans[level].map((dish, i) => {
    if ('color' in dish)
      return course({ kind: 'color', color: paints[i], count: dish.color }, size(3 + i), random)
    if ('food' in dish)
      return course({ kind: 'food', food: next(), count: dish.food }, size(dish.food + 2), random)
    const parts = dish.pair.map((count) => ({ food: next(), count }))
    const count = dish.pair.reduce((sum, each) => sum + each, 0)
    return course({ kind: 'pair', parts, count }, size(count + 2), random)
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
  ).slice(0, size - wanted.length)
  return { wish, table: shuffle([...wanted, ...others], random) }
}

const amounts = ['', '一', '两', '三', '四', '五', '六', '七']

const thing = (food: FoodId, count: number) =>
  `${amounts[count]}${foods[food].measure}${foods[food].name}`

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
  parts
    .map(({ food, count }) => thing(food, count))
    .join('、')
    .replace(/、([^、]*)$/, '和$1')

/** 小猪想吃什么，读屏软件会念 */
export function askFor(wish: Wish): string {
  if (wish.kind === 'pair') return `小猪想吃${both(wish.parts)}！`
  if (wish.kind === 'food') return `小猪想吃${thing(wish.food, wish.count)}！`
  const color = colors[wish.color].name
  return wish.count === 1 ? `小猪想吃${color}的！` : `小猪想吃${amounts[wish.count]}个${color}的！`
}

export const describe = (food: FoodId) => `${colors[foods[food].color].name}的${foods[food].name}`
