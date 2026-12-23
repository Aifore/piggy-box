import type { FoodId } from '../../art/foods'
import boots from '../../art/things/boots.svg'
import hat from '../../art/things/hat.svg'
import scarf from '../../art/things/scarf.svg'
import shirt from '../../art/things/shirt.svg'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'

/** 衣物，以及穿在小猪身上的位置（BigPig 的坐标） */
export const wardrobe = {
  boots: { name: '雨靴', verb: '穿上', image: boots, x: 66, y: 234, width: 168, height: 108 },
  shirt: { name: '衣服', verb: '穿上', image: shirt, x: 48, y: 164, width: 204, height: 152 },
  scarf: { name: '围巾', verb: '围上', image: scarf, x: 82, y: 160, width: 136, height: 124 },
  hat: { name: '帽子', verb: '戴上', image: hat, x: 72, y: -44, width: 156, height: 150 },
} as const

export type ClothesId = keyof typeof wardrobe
export const clothesIds = Object.keys(wardrobe) as ClothesId[]

/** 看天气穿衣服。wrong 里是今天用不上的，以及为什么 */
export const weathers = {
  sunny: {
    tell: '今天太阳大大的，好热呀！',
    wrong: { scarf: '太阳好晒，围围巾会出汗的！', boots: '地上干干的，不用穿雨靴！' },
  },
  rainy: { tell: '外面哗啦哗啦下雨啦！', wrong: { scarf: '围巾会淋湿的，今天不围啦！' } },
  snowy: { tell: '外面下雪啦，好冷呀！', wrong: {} },
} as const satisfies Record<string, { tell: string; wrong: Partial<Record<ClothesId, string>> }>
export type WeatherId = keyof typeof weathers
export const weatherIds = Object.keys(weathers) as WeatherId[]

export const whyNot = (weather: WeatherId | null, id: ClothesId): string | undefined =>
  weather ? (weathers[weather].wrong as Partial<Record<ClothesId, string>>)[id] : undefined

interface Plan {
  /** 牙齿上、身上各有几块脏 */
  stains: number
  mud: number
  clothes: readonly ClothesId[]
  /** 混进几样不能穿的，逗孩子笑 */
  jokes: number
  /** weather：看天气选；order：听指令，一件一件按顺序穿 */
  rule?: 'weather' | 'order'
}

export const plans: PerLevel<Plan> = [
  { stains: 5, mud: 4, clothes: ['shirt', 'scarf', 'hat'], jokes: 0 },
  { stains: 7, mud: 6, clothes: clothesIds, jokes: 1 },
  { stains: 9, mud: 8, clothes: clothesIds, jokes: 2 },
  { stains: 7, mud: 6, clothes: clothesIds, jokes: 0, rule: 'weather' },
  { stains: 9, mud: 8, clothes: clothesIds, jokes: 2, rule: 'weather' },
  { stains: 10, mud: 9, clothes: clothesIds, jokes: 1, rule: 'order' },
]

export interface Outfit {
  weather: WeatherId | null
  /** 要穿的，inOrder 时必须按这个顺序 */
  wear: ClothesId[]
  inOrder: boolean
  /** 架子上挂着的，包括不该穿的 */
  rack: (ClothesId | FoodId)[]
}

export function makeOutfit(level: number, random: () => number = Math.random): Outfit {
  const { clothes, jokes, rule } = plans[level]
  const weather = rule === 'weather' ? shuffle(weatherIds, random)[0] : null
  const silly = shuffle<FoodId>(['banana', 'carrot', 'corn', 'broccoli'], random).slice(0, jokes)
  return {
    weather,
    wear: shuffle(clothes, random).filter((id) => !whyNot(weather, id)),
    inOrder: rule === 'order',
    rack: shuffle<ClothesId | FoodId>([...clothes, ...silly], random),
  }
}
