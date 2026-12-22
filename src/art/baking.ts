import butter from './baking/butter.svg'
import egg from './baking/egg.svg'
import flour from './baking/flour.svg'
import milk from './baking/milk.svg'

export const baking = {
  egg: { name: '鸡蛋', image: egg },
  flour: { name: '面粉', image: flour },
  milk: { name: '牛奶', image: milk },
  butter: { name: '黄油', image: butter },
} as const

export type BakingId = keyof typeof baking
export const bakingIds = Object.keys(baking) as BakingId[]
