import { animalIds, animals, type AnimalId } from '../../art/animals'
import { foodIds, foods, type FoodId } from '../../art/foods'
import { shapeIds, shapes, type ShapeId } from '../../art/shapes'
import { shuffle } from '../../lib/shuffle'

export type ThingId = AnimalId | FoodId | ShapeId

export const things: Record<ThingId, { name: string; image: string }> = {
  ...shapes,
  ...animals,
  ...foods,
}

export interface Board {
  /** 上面的影子，从左到右 */
  shadows: ThingId[]
  /** 下面等着找影子的 */
  pieces: ThingId[]
}

/** 只看轮廓很难分清的，不放在同一题里 */
const alike: [ThingId, ThingId][] = [
  ['cat', 'pig'],
  ['duck', 'bird'],
  ['apple', 'orange'],
]

/** 每一题有几对；连着玩会慢慢变多 */
const sizes = [
  [2, 3, 3, 4, 4],
  [3, 3, 4, 4, 5],
  [3, 4, 4, 5, 6],
]

export function makeRound(level: number, random: () => number = Math.random): Board[] {
  const kinds: readonly (readonly ThingId[])[] = [shapeIds, animalIds, foodIds, shapeIds, animalIds]
  const used = new Set<ThingId>()
  return sizes[Math.min(level, sizes.length - 1)].map((size, i) => {
    // 这一局没出现过的优先
    const pool = shuffle(kinds[i], random).sort((a, b) => Number(used.has(a)) - Number(used.has(b)))
    const pieces: ThingId[] = []
    for (const id of pool) {
      if (pieces.length === size) break
      const clash = alike.some(
        ([a, b]) => (id === a && pieces.includes(b)) || (id === b && pieces.includes(a)),
      )
      if (!clash) pieces.push(id)
    }
    pieces.forEach((id) => used.add(id))
    return { pieces, shadows: mixUp(pieces, random) }
  })
}

/** 换个顺序，不能和原来一模一样，否则直直往上拖就行了 */
function mixUp(list: ThingId[], random: () => number): ThingId[] {
  const result = shuffle(list, random)
  return result.every((id, i) => id === list[i]) ? [...result.slice(1), result[0]] : result
}
