import { animalIds, type AnimalId } from '../../art/animals'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'

export interface Task {
  /** rings：从大到小套圈；line：从小到大排队；down：从大到小排队；flip：倒着套圈，小的在下面 */
  kind: 'rings' | 'line' | 'down' | 'flip'
  animal: AnimalId
  /** 从最先放的到最后放的，每一个相对最大的那个有多大 */
  sizes: number[]
  /** 托盘里的顺序，每个数是第几个放 */
  tray: number[]
}

const plans: PerLevel<{ kind: Task['kind']; count: number }[]> = [
  [
    { kind: 'rings', count: 3 },
    { kind: 'line', count: 3 },
    { kind: 'rings', count: 3 },
  ],
  [
    { kind: 'rings', count: 4 },
    { kind: 'line', count: 4 },
    { kind: 'rings', count: 4 },
  ],
  [
    { kind: 'rings', count: 5 },
    { kind: 'line', count: 5 },
    { kind: 'rings', count: 5 },
  ],
  [
    { kind: 'down', count: 4 },
    { kind: 'rings', count: 6 },
    { kind: 'down', count: 5 },
  ],
  [
    { kind: 'line', count: 6 },
    { kind: 'rings', count: 6 },
    { kind: 'down', count: 6 },
  ],
  [
    { kind: 'rings', count: 6 },
    { kind: 'down', count: 6 },
    { kind: 'line', count: 6 },
    { kind: 'rings', count: 6 },
  ],
  [
    { kind: 'rings', count: 7 },
    { kind: 'down', count: 6 },
    { kind: 'flip', count: 5 },
  ],
  [
    { kind: 'flip', count: 6 },
    { kind: 'line', count: 7 },
    { kind: 'rings', count: 7 },
  ],
  [
    { kind: 'down', count: 7 },
    { kind: 'rings', count: 8 },
    { kind: 'flip', count: 6 },
  ],
  [
    { kind: 'flip', count: 7 },
    { kind: 'line', count: 7 },
    { kind: 'rings', count: 8 },
    { kind: 'down', count: 7 },
  ],
  [
    { kind: 'rings', count: 8 },
    { kind: 'flip', count: 7 },
    { kind: 'down', count: 7 },
    { kind: 'flip', count: 8 },
  ],
  [
    { kind: 'flip', count: 8 },
    { kind: 'line', count: 7 },
    { kind: 'rings', count: 8 },
    { kind: 'down', count: 7 },
    { kind: 'flip', count: 8 },
  ],
]

/** 从小到大放的 */
export const rises = (kind: Task['kind']) => kind === 'line' || kind === 'flip'

export function makeRound(level: number, random: () => number = Math.random): Task[] {
  const friends = shuffle(animalIds, random)
  return plans[level].map(({ kind, count }, i) => {
    // 数量多时，最小的再小一点，相邻两个才看得出差别
    const least = count > 6 ? 0.28 : count > 5 ? 0.34 : kind === 'rings' || kind === 'flip' ? 0.4 : 0.42
    const rising = Array.from({ length: count }, (_, k) => least + ((1 - least) * k) / (count - 1))
    const inOrder = [...Array(count).keys()]
    // 别一上来就是排好的
    let tray = shuffle(inOrder, random)
    if (tray.every((at, k) => at === k)) tray = tray.reverse()
    return { kind, animal: friends[i], sizes: rises(kind) ? rising : rising.reverse(), tray }
  })
}
