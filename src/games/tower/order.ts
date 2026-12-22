import { animalIds, type AnimalId } from '../../art/animals'
import { shuffle } from '../../lib/shuffle'

export interface Task {
  /** rings：从大到小套圈；line：从小到大排队 */
  kind: 'rings' | 'line'
  animal: AnimalId
  /** 从最先放的到最后放的，每一个相对最大的那个有多大 */
  sizes: number[]
  /** 托盘里的顺序，每个数是第几个放 */
  tray: number[]
}

const plans: { kind: Task['kind']; count: number }[][] = [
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
]

export function makeRound(level: number, random: () => number = Math.random): Task[] {
  const friends = shuffle(animalIds, random)
  return plans[Math.min(level, plans.length - 1)].map(({ kind, count }, i) => {
    const least = kind === 'rings' ? 0.4 : 0.42
    const rising = Array.from({ length: count }, (_, k) => least + ((1 - least) * k) / (count - 1))
    const inOrder = [...Array(count).keys()]
    // 别一上来就是排好的
    let tray = shuffle(inOrder, random)
    if (tray.every((at, k) => at === k)) tray = tray.reverse()
    return { kind, animal: friends[i], sizes: kind === 'rings' ? rising.reverse() : rising, tray }
  })
}
