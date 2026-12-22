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

const plans: PerLevel<{ plots: number; bugs: number; signs: boolean }> = [
  { plots: 3, bugs: 0, signs: false },
  { plots: 4, bugs: 0, signs: false },
  { plots: 5, bugs: 2, signs: false },
  { plots: 4, bugs: 0, signs: true },
  { plots: 6, bugs: 3, signs: false },
  { plots: 6, bugs: 4, signs: true },
]

/** 三种种子，和等着播种的地 */
export function makeRound(level: number, random: () => number = Math.random): { seeds: FoodId[]; plots: Plot[] } {
  const { plots, bugs, signs } = plans[level]
  const seeds = shuffle(foodIds, random).slice(0, 3)
  const places = [...Array(plots).keys()]
  const bitten = shuffle(places, random).slice(0, bugs)
  // 三种都会用到
  const asked = shuffle(places.map((i) => seeds[i % seeds.length]), random)
  return {
    seeds,
    plots: places.map((i) => ({
      food: null,
      sign: signs ? asked[i] : null,
      stage: 0,
      water: 0,
      bug: bitten.includes(i),
    })),
  }
}
