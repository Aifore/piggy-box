import { foodIds, type FoodId } from '../../art/foods'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'

export interface Plot {
  food: FoodId | null
  /** 牌子上画着要种什么；没有牌子就随便种 */
  sign: FoodId | null
  /** 0 空坑、1 种子、2 小芽、3 开花、4 结果、5 收走 */
  stage: number
  /** 浇了多少水，到 1 就发芽 */
  water: number
  /** 开花时叶子上来了毛毛虫 */
  bug: boolean
}

/** seeds：有几种种子，不写就是三种；shadow：牌子上只画影子 */
const plans: PerLevel<{ plots: number; bugs: number; signs: boolean; seeds?: number; shadow?: boolean }> = [
  { plots: 3, bugs: 0, signs: false },
  { plots: 4, bugs: 0, signs: false },
  { plots: 5, bugs: 2, signs: false },
  { plots: 4, bugs: 0, signs: true },
  { plots: 6, bugs: 3, signs: false },
  { plots: 6, bugs: 4, signs: true },
  { plots: 6, bugs: 5, signs: true, seeds: 4 },
  { plots: 8, bugs: 4, signs: true, seeds: 4 },
  { plots: 8, bugs: 6, signs: true, seeds: 5 },
  { plots: 6, bugs: 5, signs: true, seeds: 4, shadow: true },
  { plots: 8, bugs: 6, signs: true, seeds: 5, shadow: true },
  { plots: 8, bugs: 7, signs: true, seeds: 6, shadow: true },
]

export interface Round {
  seeds: FoodId[]
  plots: Plot[]
  /** 牌子上只画影子 */
  shadow: boolean
}

/** 几种种子，和等着播种的地 */
export function makeRound(level: number, random: () => number = Math.random): Round {
  const { plots, bugs, signs, seeds: kinds = 3, shadow = false } = plans[level]
  const seeds = shuffle(foodIds, random).slice(0, kinds)
  const places = [...Array(plots).keys()]
  const bitten = shuffle(places, random).slice(0, bugs)
  // 每种都会用到
  const asked = shuffle(places.map((i) => seeds[i % seeds.length]), random)
  return {
    seeds,
    shadow,
    plots: places.map((i) => ({
      food: null,
      sign: signs ? asked[i] : null,
      stage: 0,
      water: 0,
      bug: bitten.includes(i),
    })),
  }
}
