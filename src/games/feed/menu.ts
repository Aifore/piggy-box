import { colorIds, colors, foodIds, foods, type ColorId, type FoodId } from '../../art/foods'

/** 小猪想吃什么：某种颜色的，或者几个某种食物 */
export type Wish = { count: number } & (
  | { kind: 'color'; color: ColorId }
  | { kind: 'food'; food: FoodId }
)

export interface Course {
  wish: Wish
  /** 摆在桌上的食物 */
  table: FoodId[]
}

export const MAX_TABLE = 6

export function accepts(wish: Wish, food: FoodId): boolean {
  return wish.kind === 'color' ? foods[food].color === wish.color : food === wish.food
}

/**
 * 一局五道：先认颜色，再数数。
 * level 是连续玩的第几局，数量从 2、3 个慢慢加到 4、5 个。
 */
export function makeRound(level: number, random: () => number = Math.random): Course[] {
  const [one, two, three] = shuffle(colorIds, random)
  const [first, second] = shuffle(foodIds, random)
  const fewer = 2 + Math.min(level, 2)
  return [
    course({ kind: 'color', color: one, count: 1 }, 3, random),
    course({ kind: 'color', color: two, count: 2 }, 4, random),
    course({ kind: 'color', color: three, count: 2 }, 5, random),
    course({ kind: 'food', food: first, count: fewer }, fewer + 2, random),
    course({ kind: 'food', food: second, count: fewer + 1 }, fewer + 3, random),
  ]
}

function course(wish: Wish, size: number, random: () => number): Course {
  const wanted =
    wish.kind === 'food'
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

function shuffle<T>(list: readonly T[], random: () => number): T[] {
  const result = [...list]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** 数数时念“二”，说数量时念“两” */
const counting = ['', '一', '二', '三', '四', '五']
const amount = (count: number) => (count === 2 ? '两' : counting[count])

const thing = (food: FoodId, count: number) =>
  `${amount(count)}${foods[food].measure}${foods[food].name}`

export function askFor(wish: Wish): string {
  if (wish.kind === 'food') return `小猪想吃${thing(wish.food, wish.count)}！`
  const color = colors[wish.color].name
  return wish.count === 1 ? `小猪想吃${color}的！` : `小猪想吃${amount(wish.count)}个${color}的！`
}

export const describe = (food: FoodId) => `${colors[foods[food].color].name}的${foods[food].name}`

/** 喂对了说什么；eaten 是这一道已经吃了几个 */
export function praise(wish: Wish, food: FoodId, eaten: number): string {
  const done = eaten === wish.count
  if (wish.kind === 'food')
    return done ? `${counting[eaten]}！${thing(food, eaten)}，真好吃！` : `${counting[eaten]}！`
  return done ? `${describe(food)}，真好吃！` : `${describe(food)}！`
}

/** 喂错了只说清楚是什么、想要什么，不说“错” */
export function redirect(wish: Wish, food: FoodId): string {
  const wanted = wish.kind === 'color' ? `${colors[wish.color].name}的` : foods[wish.food].name
  return wish.kind === 'color'
    ? `这是${describe(food)}，小猪想吃${wanted}。`
    : `这是${foods[food].name}，小猪想吃${wanted}。`
}
