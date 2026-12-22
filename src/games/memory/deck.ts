import { animalIds } from '../../art/animals'
import { foodIds } from '../../art/foods'
import type { ThingId } from '../../art/things'
import { shuffle } from '../../lib/shuffle'

/** 每一局三关，各有几对 */
const sizes = [
  [2, 3, 4],
  [3, 4, 6],
  [4, 6, 6],
]

export function makeRound(level: number, random: () => number = Math.random): ThingId[][] {
  const kinds: readonly (readonly ThingId[])[] = [animalIds, foodIds, animalIds]
  return sizes[Math.min(level, sizes.length - 1)].map((pairs, i) => {
    const chosen = shuffle(kinds[i], random).slice(0, pairs)
    return shuffle([...chosen, ...chosen], random)
  })
}

/** 竖屏和横屏各排几列 */
export const columns: Record<number, { portrait: number; landscape: number }> = {
  4: { portrait: 2, landscape: 4 },
  6: { portrait: 2, landscape: 3 },
  8: { portrait: 2, landscape: 4 },
  12: { portrait: 3, landscape: 6 },
}
