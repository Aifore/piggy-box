import { animals, type AnimalId } from './animals'
import { foods, type FoodId } from './foods'
import { shapes, type ShapeId } from './shapes'

/** 动物、食物和形状放在一起，给认物类游戏用 */
export type ThingId = AnimalId | FoodId | ShapeId

export const things: Record<ThingId, { name: string; image: string }> = {
  ...shapes,
  ...animals,
  ...foods,
}
