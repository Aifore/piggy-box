import { animalIds, type AnimalId } from '../../art/animals'
import { hideoutIds, type HideoutId } from '../../art/hideouts'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'

export interface Place {
  hideout: HideoutId
  animal: AnimalId | null
}

/** 每一题有几个地方、藏了几只。相邻两题的动物不重复，所以最多藏四只 */
const sizes: PerLevel<readonly (readonly [places: number, hiding: number])[]> = [
  [[3, 1], [4, 1], [4, 2], [5, 2], [6, 3]],
  [[4, 1], [5, 2], [5, 2], [6, 3], [6, 3]],
  [[5, 2], [6, 3], [6, 3], [6, 4], [6, 4]],
  [[6, 3], [7, 3], [7, 4], [8, 3], [8, 4]],
  [[8, 3], [8, 4], [8, 4], [9, 4], [9, 4]],
  [[9, 3], [9, 4], [9, 4], [9, 4], [9, 4]],
  [[4, 1], [5, 1], [5, 1], [6, 1], [6, 2]],
  [[5, 1], [5, 2], [6, 2], [6, 2], [7, 2]],
  [[6, 2], [6, 2], [7, 2], [8, 2], [8, 3]],
  [[7, 2], [7, 3], [8, 3], [8, 3], [9, 3]],
  [[8, 3], [8, 3], [9, 3], [9, 3], [9, 4]],
  [[9, 3], [9, 3], [9, 4], [9, 4], [9, 4]],
]

/** 第七关起，动物躲好以后两两换位置。换几次，每次几秒 */
export const moves: PerLevel<{ swaps: number; seconds: number }> = [
  { swaps: 0, seconds: 0 },
  { swaps: 0, seconds: 0 },
  { swaps: 0, seconds: 0 },
  { swaps: 0, seconds: 0 },
  { swaps: 0, seconds: 0 },
  { swaps: 0, seconds: 0 },
  { swaps: 2, seconds: 1.1 },
  { swaps: 3, seconds: 1 },
  { swaps: 4, seconds: 0.9 },
  { swaps: 5, seconds: 0.85 },
  { swaps: 6, seconds: 0.75 },
  { swaps: 8, seconds: 0.7 },
]

/** 换两个地方，至少有一个后面藏着动物 */
export function swap(places: readonly Place[], random: () => number = Math.random): Place[] {
  const order = shuffle([...places.keys()], random)
  const a = order.find((at) => places[at].animal)!
  const b = order.find((at) => at !== a)!
  const result = [...places]
  ;[result[a], result[b]] = [result[b], result[a]]
  return result
}

export function makeRound(level: number, random: () => number = Math.random): Place[][] {
  let last: AnimalId[] = []
  return sizes[level].map(([places, hiding]) => {
    // 刚找过的先不出现
    const animals = shuffle(
      animalIds.filter((id) => !last.includes(id)),
      random,
    ).slice(0, hiding)
    last = animals
    const slots = shuffle([...animals, ...Array<null>(places - hiding).fill(null)], random)
    return shuffle(hideoutIds, random)
      .slice(0, places)
      .map((hideout, i) => ({ hideout, animal: slots[i] }))
  })
}
