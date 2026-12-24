import { animalIds } from '../../art/animals'
import { foodIds } from '../../art/foods'
import { shapeIds } from '../../art/shapes'
import type { ThingId } from '../../art/things'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'

export interface Board {
  /** 上面的影子，从左到右 */
  shadows: ThingId[]
  /** 下面等着找影子的 */
  pieces: ThingId[]
  /** 每个影子转了多少度 */
  turns: number[]
}

/** 只看轮廓很难分清的，不放在同一题里 */
const alike: [ThingId, ThingId][] = [
  ['cat', 'pig'],
  ['duck', 'bird'],
  ['apple', 'orange'],
  ['circle', 'orange'],
  ['circle', 'apple'],
  ['moon', 'banana'],
]

/** 每一题有几对；连着玩会慢慢变多 */
const sizes: PerLevel<readonly number[]> = [
  [2, 3, 3, 4, 4],
  [3, 3, 4, 4, 5],
  [3, 4, 4, 5, 6],
  [4, 5, 6, 6, 6],
  [5, 6, 6, 6, 8],
  [6, 6, 8, 8, 8],
  [8, 8, 8, 10, 10],
  [6, 6, 8, 8, 8],
  [6, 8, 8, 8, 10],
  [6, 8, 8, 8, 10],
  [8, 8, 10, 10, 10],
  [10, 10, 10, 10, 10],
]

/** 第八关起影子会转：先是歪一点，再躺倒，最后还有倒过来的 */
const turnings: PerLevel<readonly number[]> = [
  [0], [0], [0], [0], [0], [0],
  [0],
  [-45, 45],
  [-90, 90],
  [-90, 90, 180],
  [-90, 90, 180],
  [-135, -90, 90, 135, 180],
]

export function makeRound(level: number, random: () => number = Math.random): Board[] {
  // 第四关起最后两题什么都有，第七关起每题都是
  const mixed: readonly ThingId[] = [...shapeIds, ...animalIds, ...foodIds]
  const kinds: readonly (readonly ThingId[])[] =
    level < 3
      ? [shapeIds, animalIds, foodIds, shapeIds, animalIds]
      : level < 6
        ? [shapeIds, animalIds, foodIds, mixed, mixed]
        : [mixed, mixed, mixed, mixed, mixed]
  const used = new Set<ThingId>()
  return sizes[level].map((size, i) => {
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
    const turns = pieces.map(() => turnings[level][Math.floor(random() * turnings[level].length)])
    return { pieces, shadows: mixUp(pieces, random), turns }
  })
}

/** 换个顺序，不能和原来一模一样，否则直直往上拖就行了 */
function mixUp(list: ThingId[], random: () => number): ThingId[] {
  const result = shuffle(list, random)
  return result.every((id, i) => id === list[i]) ? [...result.slice(1), result[0]] : result
}
