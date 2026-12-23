import { animalIds, animals } from '../../art/animals'
import { foodIds, foods } from '../../art/foods'
import { shapeIds, shapes } from '../../art/shapes'
import { paintIds, paints, toyIds, toyImage, toys } from '../../art/toys'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'
import { clothesIds, wardrobe } from '../morning/wardrobe'

export interface Box {
  /** “苹果要放进”后面接的话 */
  name: string
  paint: string
  /** 贴在箱子上的画；按颜色、大小分时不用 */
  label?: string
  small?: boolean
}

export interface Toy {
  name: string
  image: string
  small?: boolean
  /** 该放进第几个箱子 */
  box: number
}

export interface Board {
  ask: string
  boxes: Box[]
  toys: Toy[]
}

const named = <Id extends string>(ids: readonly Id[], from: Record<Id, { name: string; image: string }>) =>
  ids.map((id) => ({ name: from[id].name, image: from[id].image }))

const kinds = [
  { name: '食物箱', paint: '#ff9d5c', all: named(foodIds, foods) },
  { name: '玩偶箱', paint: '#7ab5f0', all: named(animalIds, animals) },
  { name: '衣服箱', paint: '#f48fb1', all: named(clothesIds, wardrobe) },
  { name: '形状箱', paint: '#8fcf7a', all: named(shapeIds, shapes) },
]

const flat = (toys: Toy[][], random: () => number) => shuffle(toys.flat(), random)

function byKind(boxes: number, each: number, random: () => number): Board {
  const chosen = shuffle(kinds, random)
    .slice(0, boxes)
    .map((kind) => ({ ...kind, all: shuffle(kind.all, random) }))
  return {
    ask: '玩具乱糟糟的，帮小猪放回箱子里吧！',
    // 箱子上贴的画不和要收的重复
    boxes: chosen.map(({ name, paint, all }) => ({ name, paint, label: all[each].image })),
    toys: flat(
      chosen.map(({ all }, box) => all.slice(0, each).map((toy) => ({ ...toy, box }))),
      random,
    ),
  }
}

function byColor(boxes: number, each: number, random: () => number): Board {
  const chosen = shuffle(paintIds, random).slice(0, boxes)
  return {
    ask: '红的跟红的放一起，把玩具放进一样颜色的箱子吧！'.replaceAll('红', paints[chosen[0]].name[0]),
    boxes: chosen.map((id) => ({ name: `${paints[id].name}的箱子`, paint: paints[id].paint })),
    toys: flat(
      chosen.map((id, box) =>
        shuffle(toyIds, random)
          .slice(0, each)
          .map((toy) => ({ name: `${paints[id].name}的${toys[toy].name}`, image: toyImage(toy, id), box })),
      ),
      random,
    ),
  }
}

function bySize(each: number, random: () => number): Board {
  const chosen = shuffle([...kinds[0].all, ...kinds[1].all], random).slice(0, each)
  return {
    ask: '大的放进大箱子，小的放进小箱子！',
    boxes: [
      { name: '大箱子', paint: '#b79bff' },
      { name: '小箱子', paint: '#ffc95c', small: true },
    ],
    toys: flat(
      [
        chosen.map((toy) => ({ ...toy, name: `大${toy.name.replace('小', '')}`, box: 0 })),
        chosen.map((toy) => ({ ...toy, name: `小${toy.name.replace('小', '')}`, small: true, box: 1 })),
      ],
      random,
    ),
  }
}

/** 颜色和大小都要看：两种颜色，各有一个大箱子和一个小箱子 */
function byBoth(each: number, random: () => number): Board {
  const chosen = shuffle(paintIds, random).slice(0, 2)
  const groups = chosen.flatMap((id) => [
    { id, size: '大', small: false },
    { id, size: '小', small: true },
  ])
  return {
    ask: '看看颜色，再看看大小，放进一样的箱子吧！',
    boxes: groups.map(({ id, size, small }) => ({
      name: `${paints[id].name}的${size}箱子`,
      paint: paints[id].paint,
      small,
    })),
    toys: flat(
      groups.map(({ id, size, small }, box) =>
        shuffle(toyIds, random)
          .slice(0, each)
          .map((toy) => ({
            name: `${size}的${paints[id].name}${toys[toy].name}`,
            image: toyImage(toy, id),
            small,
            box,
          })),
      ),
      random,
    ),
  }
}

const plans: PerLevel<(random: () => number) => Board[]> = [
  (random) => [byKind(2, 2, random), byColor(2, 2, random), bySize(2, random)],
  (random) => [byKind(3, 2, random), byColor(3, 2, random), bySize(3, random)],
  (random) => [byKind(4, 2, random), byColor(4, 2, random), bySize(4, random)],
  (random) => [byKind(3, 3, random), byColor(3, 3, random), byBoth(1, random)],
  (random) => [byKind(4, 3, random), byColor(3, 3, random), byBoth(2, random)],
  (random) => [byColor(4, 3, random), byKind(4, 3, random), byBoth(3, random)],
]

export const makeRound = (level: number, random: () => number = Math.random): Board[] => plans[level](random)

/** 庆祝时请出来的玩具。不同关里可能有重名的，只留一个 */
export function pickGuests(round: readonly Board[]): Toy[] {
  const toys = round.flatMap((board) => board.toys.slice(0, 3))
  return toys.filter((toy, at) => toys.findIndex((other) => other.name === toy.name) === at).slice(0, 8)
}
