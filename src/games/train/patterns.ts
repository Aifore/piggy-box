import { animalIds } from '../../art/animals'
import { foodIds } from '../../art/foods'
import { shapeIds } from '../../art/shapes'
import { things, type ThingId } from '../../art/things'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'

/** 车厢里装的东西 */
export interface Load {
  thing: ThingId
  size?: '大' | '小'
}

export interface Train {
  wagons: Load[]
  /** 空着的车厢，从前往后填 */
  gaps: number[]
  choices: Load[]
}

export const sameLoad = (a: Load, b: Load) => a.thing === b.thing && a.size === b.size
export const loadName = ({ thing, size }: Load) => (size ?? '') + things[thing].name

interface Plan {
  /** 循环的规律。和车厢一样长时就不循环了，比如一次比一次多 */
  unit: string
  wagons: number
  gaps: number[]
  choices: number
  /** 同一样东西，一大一小。规律里有四种时是两样东西，各有大小 */
  sized?: boolean
}

const plans: PerLevel<Plan[]> = [
  [
    { unit: 'AB', wagons: 5, gaps: [4], choices: 2 },
    { unit: 'AB', wagons: 5, gaps: [4], choices: 2 },
    { unit: 'AB', wagons: 5, gaps: [4], choices: 2, sized: true },
  ],
  [
    { unit: 'AB', wagons: 6, gaps: [4, 5], choices: 3 },
    { unit: 'AAB', wagons: 6, gaps: [5], choices: 2 },
    { unit: 'ABC', wagons: 6, gaps: [5], choices: 3 },
  ],
  [
    { unit: 'ABB', wagons: 6, gaps: [4, 5], choices: 2 },
    { unit: 'ABC', wagons: 6, gaps: [3, 5], choices: 3 },
    { unit: 'AAB', wagons: 6, gaps: [3, 5], choices: 3 },
  ],
  [
    { unit: 'AABB', wagons: 7, gaps: [4, 6], choices: 2 },
    { unit: 'ABC', wagons: 7, gaps: [4, 5, 6], choices: 3 },
    { unit: 'ABAC', wagons: 7, gaps: [5, 6], choices: 3 },
  ],
  [
    { unit: 'ABBC', wagons: 8, gaps: [5, 7], choices: 3 },
    { unit: 'ABCD', wagons: 8, gaps: [6, 7], choices: 4 },
    { unit: 'AABC', wagons: 8, gaps: [4, 6, 7], choices: 3 },
  ],
  [
    { unit: 'ABCD', wagons: 8, gaps: [4, 6, 7], choices: 4 },
    { unit: 'ABCB', wagons: 8, gaps: [4, 5, 6, 7], choices: 4 },
    { unit: 'AABBC', wagons: 8, gaps: [5, 6, 7], choices: 4 },
  ],
  [
    { unit: 'ABAC', wagons: 9, gaps: [4, 6, 7, 8], choices: 4 },
    { unit: 'ABCD', wagons: 8, gaps: [4, 5, 6, 7], choices: 4, sized: true },
    { unit: 'AABBC', wagons: 10, gaps: [6, 7, 9], choices: 4 },
  ],
  [
    { unit: 'ABBA', wagons: 9, gaps: [4, 5, 6, 7, 8], choices: 3 },
    { unit: 'ABCDE', wagons: 10, gaps: [5, 7, 9], choices: 5 },
    { unit: 'ACBD', wagons: 9, gaps: [4, 5, 7, 8], choices: 4, sized: true },
  ],
  [
    { unit: 'ABAABAAAB', wagons: 9, gaps: [5, 6, 7, 8], choices: 3 },
    { unit: 'ABCBD', wagons: 10, gaps: [5, 6, 8, 9], choices: 5 },
    { unit: 'AACBD', wagons: 10, gaps: [5, 6, 8, 9], choices: 4, sized: true },
  ],
  [
    { unit: 'ABCDE', wagons: 10, gaps: [5, 6, 7, 8, 9], choices: 5 },
    { unit: 'ABABBABBB', wagons: 9, gaps: [5, 6, 7, 8], choices: 3 },
    { unit: 'ADDBC', wagons: 10, gaps: [5, 6, 7, 9], choices: 4, sized: true },
  ],
  [
    { unit: 'ABACAD', wagons: 10, gaps: [6, 7, 8, 9], choices: 5 },
    { unit: 'ABCCBA', wagons: 10, gaps: [6, 7, 8, 9], choices: 4 },
    { unit: 'ABCDC', wagons: 10, gaps: [5, 6, 7, 8, 9], choices: 4, sized: true },
  ],
  [
    { unit: 'ABCDEC', wagons: 10, gaps: [6, 7, 8, 9], choices: 5 },
    { unit: 'ABCBAC', wagons: 10, gaps: [6, 7, 8, 9], choices: 4 },
    { unit: 'ADBCCB', wagons: 10, gaps: [6, 7, 8, 9], choices: 4, sized: true },
    { unit: 'AABABB', wagons: 10, gaps: [6, 7, 8, 9], choices: 3 },
  ],
]

export function makeRound(level: number, random: () => number = Math.random): Train[] {
  const families = shuffle<readonly ThingId[]>([animalIds, foodIds, shapeIds], random)
  return plans[level].map((plan, i) => {
    const picked = shuffle(families[i % families.length], random)
    const loads: Load[] = plan.sized
      ? picked.slice(0, 2).flatMap((thing): Load[] => [
          { thing, size: '大' },
          { thing, size: '小' },
        ])
      : picked.map((thing) => ({ thing }))
    const wagons = Array.from(
      { length: plan.wagons },
      (_, at) => loads[plan.unit.charCodeAt(at % plan.unit.length) - 65],
    )
    return { wagons, gaps: plan.gaps, choices: shuffle(loads.slice(0, plan.choices), random) }
  })
}
