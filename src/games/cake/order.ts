import { foods } from '../../art/foods'
import { shapes } from '../../art/shapes'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'

export const creams = {
  pink: { name: '草莓奶油', paint: '#ff9fbd' },
  white: { name: '牛奶奶油', paint: '#fffaf2' },
  brown: { name: '巧克力奶油', paint: '#8a5236' },
  green: { name: '抹茶奶油', paint: '#a9d67c' },
}
export const toppings = {
  strawberry: { ...foods.strawberry, measure: '颗' },
  orange: { ...foods.orange, measure: '个' },
  heart: { ...shapes.heart, measure: '个' },
  star: { ...shapes.star, measure: '颗' },
}
export type CreamId = keyof typeof creams
export type ToppingId = keyof typeof toppings
export type Tool = CreamId | ToppingId | 'candle'
export const creamIds = Object.keys(creams) as CreamId[]
export const toppingIds = Object.keys(toppings) as ToppingId[]
export const isCream = (tool: Tool): tool is CreamId => tool in creams

/** 小动物点的蛋糕。放多了没关系，够了就行 */
export interface Order {
  /** 从下到上每层抹什么 */
  creams: CreamId[]
  topping: ToppingId | null
  toppings: number
  candles: number
}

interface Plan {
  layers: 1 | 2 | 3
  /** 没有 order 就自由发挥。mixed：每层奶油都不一样 */
  order?: { mixed: boolean; toppings: number; candles: number }
}

export const plans: PerLevel<Plan> = [
  { layers: 1 },
  { layers: 2 },
  { layers: 3 },
  { layers: 2, order: { mixed: false, toppings: 0, candles: 0 } },
  { layers: 2, order: { mixed: false, toppings: 3, candles: 1 } },
  { layers: 3, order: { mixed: true, toppings: 4, candles: 3 } },
]

export function makeOrder(level: number, random: () => number = Math.random): Order | null {
  const { layers, order } = plans[level]
  if (!order) return null
  const picked = shuffle(creamIds, random)
  // 三四个、一两根，别每次都一样
  const more = (count: number) => (count > 0 ? count + Math.floor(random() * 2) : 0)
  return {
    creams: Array.from({ length: layers }, (_, i) => picked[order.mixed ? i : 0]),
    topping: order.toppings > 0 ? shuffle(toppingIds, random)[0] : null,
    toppings: more(order.toppings),
    candles: more(order.candles),
  }
}

const numbers = ['', '一', '两', '三', '四', '五']
const where = [['蛋糕'], ['下面一层', '上面一层'], ['最下面一层', '中间一层', '最上面一层']]

const mixed = (order: Order) => new Set(order.creams).size > 1
const creamWords = (order: Order, layer: number) =>
  `${mixed(order) ? where[order.creams.length - 1][layer] : '蛋糕'}抹${creams[order.creams[layer]].name}`
const toppingWords = ({ topping, toppings: count }: Order) =>
  topping ? `放${numbers[count]}${toppings[topping].measure}${toppings[topping].name}` : ''
const candleWords = ({ candles }: Order) => `插${numbers[candles]}根蜡烛`

/** 把要求完整说一遍 */
export function describe(order: Order) {
  const layers = mixed(order) ? order.creams.map((_, i) => creamWords(order, i)) : [creamWords(order, 0)]
  return [...layers, ...(order.topping ? [toppingWords(order)] : []), ...(order.candles ? [candleWords(order)] : [])].join('，')
}

/** 还差什么：该拿哪样工具、怎么说。都做好了返回 null */
export function missing(
  order: Order,
  painted: readonly (CreamId | null)[],
  placed: readonly { topping: ToppingId }[],
  candles: number,
): { tool: Tool; words: string } | null {
  const layer = order.creams.findIndex((cream, i) => painted[i] !== cream)
  if (layer >= 0) return { tool: order.creams[layer], words: creamWords(order, layer) }
  if (order.topping && placed.filter((each) => each.topping === order.topping).length < order.toppings)
    return { tool: order.topping, words: toppingWords(order) }
  if (candles < order.candles) return { tool: 'candle', words: candleWords(order) }
  return null
}
