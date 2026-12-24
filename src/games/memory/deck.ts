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
  [8, 10, 10],
  [10, 10, 12],
  [10, 12, 12],
  [12, 12, 12],
  [12, 12, 15],
  [12, 15, 15],
]

/** 开头给看多久，1 是平常的样子。后面的关一眼就合上 */
export const glance = (level: number) => (level < 6 ? 1 : 1 - (level - 5) * 0.11)
/** 连着几次没对上就再给看一眼 */
export const mercy = (level: number) => (level < 6 ? 4 : 8)

export function makeRound(level: number, random: () => number = Math.random): ThingId[][] {
  // 第四关起最后一题什么都有，第七关起每题都是
  const mixed: readonly ThingId[] = [...animalIds, ...foodIds, ...shapeIds]
  const kinds: readonly (readonly ThingId[])[] =
    level < 6 ? [animalIds, foodIds, level < 3 ? animalIds : mixed] : [mixed, mixed, mixed]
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
  24: { portrait: 4, landscape: 6 },
  30: { portrait: 5, landscape: 6 },
}
