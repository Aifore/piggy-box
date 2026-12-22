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
]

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
