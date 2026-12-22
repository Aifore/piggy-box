import { animalIds } from '../../art/animals'
import { foodIds } from '../../art/foods'
import { shapeIds } from '../../art/shapes'
import type { ThingId } from '../../art/things'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'

/** 每一局三关，各有几对 */
const sizes: PerLevel<readonly number[]> = [
  [2, 3, 4],
  [3, 4, 6],
  [4, 6, 6],
  [6, 6, 8],
  [6, 8, 8],
  [8, 8, 10],
]

export function makeRound(level: number, random: () => number = Math.random): ThingId[][] {
  // 后三关最后一题什么都有
  const last: readonly ThingId[] = level < 3 ? animalIds : [...animalIds, ...foodIds, ...shapeIds]
  const kinds: readonly (readonly ThingId[])[] = [animalIds, foodIds, last]
  return sizes[level].map((pairs, i) => {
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
  16: { portrait: 4, landscape: 4 },
  20: { portrait: 4, landscape: 5 },
}
