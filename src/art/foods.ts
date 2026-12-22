import apple from './foods/apple.svg'
import banana from './foods/banana.svg'
import broccoli from './foods/broccoli.svg'
import carrot from './foods/carrot.svg'
import corn from './foods/corn.svg'
import cucumber from './foods/cucumber.svg'
import eggplant from './foods/eggplant.svg'
import grapes from './foods/grapes.svg'
import orange from './foods/orange.svg'
import strawberry from './foods/strawberry.svg'

export const colors = {
  red: { name: '红色', paint: '#ec4141' },
  yellow: { name: '黄色', paint: '#ffd633' },
  green: { name: '绿色', paint: '#46a344' },
  orange: { name: '橙色', paint: '#ff8a26' },
  purple: { name: '紫色', paint: '#8d55cf' },
} as const

export type ColorId = keyof typeof colors
export const colorIds = Object.keys(colors) as ColorId[]

/** 所有游戏共用的食物，每种颜色两样。measure 是量词：三“根”胡萝卜。 */
export const foods = {
  apple: { name: '苹果', measure: '个', color: 'red', image: apple },
  strawberry: { name: '草莓', measure: '颗', color: 'red', image: strawberry },
  banana: { name: '香蕉', measure: '根', color: 'yellow', image: banana },
  corn: { name: '玉米', measure: '根', color: 'yellow', image: corn },
  broccoli: { name: '西兰花', measure: '朵', color: 'green', image: broccoli },
  cucumber: { name: '黄瓜', measure: '根', color: 'green', image: cucumber },
  carrot: { name: '胡萝卜', measure: '根', color: 'orange', image: carrot },
  orange: { name: '橘子', measure: '个', color: 'orange', image: orange },
  grapes: { name: '葡萄', measure: '串', color: 'purple', image: grapes },
  eggplant: { name: '茄子', measure: '个', color: 'purple', image: eggplant },
} as const satisfies Record<string, { name: string; measure: string; color: ColorId; image: string }>

export type FoodId = keyof typeof foods
export const foodIds = Object.keys(foods) as FoodId[]
