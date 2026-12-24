import type { FoodId } from '../../art/foods'
import boots from '../../art/things/boots.svg'
import hat from '../../art/things/hat.svg'
import scarf from '../../art/things/scarf.svg'
import shirt from '../../art/things/shirt.svg'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'

/** 衣物，以及穿在小猪身上的位置（BigPig 的坐标） */
export const wardrobe = {
  boots: { name: '雨靴', image: boots, x: 66, y: 234, width: 168, height: 108 },
  shirt: { name: '衣服', image: shirt, x: 48, y: 164, width: 204, height: 152 },
  scarf: { name: '围巾', image: scarf, x: 82, y: 160, width: 136, height: 124 },
  hat: { name: '帽子', image: hat, x: 72, y: -44, width: 156, height: 150 },
} as const

export type ClothesId = keyof typeof wardrobe
export const clothesIds = Object.keys(wardrobe) as ClothesId[]

/** 每种天气用不上的衣物：晴天不围围巾、不穿雨靴，下雨不围围巾 */
export const weathers = {
  sunny: ['scarf', 'boots'],
  rainy: ['scarf'],
  snowy: [],
} as const satisfies Record<string, readonly ClothesId[]>
export type WeatherId = keyof typeof weathers
export const weatherIds = Object.keys(weathers) as WeatherId[]

export const suits = (weather: WeatherId | null, id: ClothesId) =>
  !weather || !(weathers[weather] as readonly ClothesId[]).includes(id)

interface Plan {
  /** 牙齿上、身上各有几块脏 */
  stains: number
  mud: number
  clothes: readonly ClothesId[]
  /** 混进几样不能穿的，逗孩子笑 */
  jokes: number
  /** 看天气选 */
  weather?: true
  /** 照着卡片，一件一件按顺序穿。memory：卡片看一会儿就翻过去，要记住 */
  order?: 'show' | 'memory'
}

export const plans: PerLevel<Plan> = [
  { stains: 5, mud: 4, clothes: ['shirt', 'scarf', 'hat'], jokes: 0 },
  { stains: 7, mud: 6, clothes: clothesIds, jokes: 1 },
  { stains: 9, mud: 8, clothes: clothesIds, jokes: 2 },
  { stains: 7, mud: 6, clothes: clothesIds, jokes: 0, weather: true },
  { stains: 9, mud: 8, clothes: clothesIds, jokes: 2, weather: true },
  { stains: 10, mud: 9, clothes: clothesIds, jokes: 1, order: 'show' },
  { stains: 11, mud: 10, clothes: clothesIds, jokes: 2, order: 'show' },
  { stains: 12, mud: 10, clothes: clothesIds, jokes: 0, order: 'memory' },
  { stains: 13, mud: 11, clothes: clothesIds, jokes: 1, weather: true, order: 'show' },
  { stains: 14, mud: 11, clothes: clothesIds, jokes: 2, order: 'memory' },
  { stains: 15, mud: 12, clothes: clothesIds, jokes: 2, weather: true, order: 'show' },
  { stains: 15, mud: 12, clothes: clothesIds, jokes: 2, weather: true, order: 'memory' },
]

export interface Outfit {
  weather: WeatherId | null
  /** 要穿的，inOrder 时必须按这个顺序 */
  wear: ClothesId[]
  inOrder: boolean
  /** 顺序卡片上画的。看天气的时候也有今天不该穿的，要自己跳过去 */
  card: ClothesId[]
  /** 卡片看一会儿就翻过去 */
  memory: boolean
  /** 架子上挂着的，包括不该穿的 */
  rack: (ClothesId | FoodId)[]
}

export function makeOutfit(level: number, random: () => number = Math.random): Outfit {
  const { clothes, jokes, order, ...plan } = plans[level]
  // 又看天气又按顺序时，不出下雪天：什么都要穿就不用想了
  const skies = weatherIds.filter((id) => !order || id !== 'snowy')
  const weather = plan.weather ? shuffle(skies, random)[0] : null
  const card = shuffle(clothes, random)
  const silly = shuffle<FoodId>(['banana', 'carrot', 'corn', 'broccoli'], random).slice(0, jokes)
  return {
    weather,
    wear: card.filter((id) => suits(weather, id)),
    inOrder: order !== undefined,
    card,
    memory: order === 'memory',
    rack: shuffle<ClothesId | FoodId>([...clothes, ...silly], random),
  }
}
