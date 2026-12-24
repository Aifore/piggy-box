import { animalIds, animals } from '../../art/animals'
import { foodIds, foods } from '../../art/foods'
import { shapeIds, shapes } from '../../art/shapes'
import { paintIds, paints, toyIds, toyImage, toys, type ToyId } from '../../art/toys'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'
import { svgImage } from '../../lib/svg'
import { clothesIds, wardrobe } from '../morning/wardrobe'

export interface Box {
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

const sizes = [
  { size: '大的', small: false },
  { size: '小的', small: true },
]

/** 某种玩具的每个颜色、每个大小，名字都不一样 */
const everyToy = toyIds.flatMap((toy) =>
  paintIds.flatMap((id) =>
    sizes.map(({ size, small }) => ({
      toy,
      id,
      name: `${size}${paints[id].name}${toys[toy].name}`,
      image: toyImage(toy, id),
      small,
    })),
  ),
)

/** 从 everyToy 里给每个箱子各挑几个，每个箱子只收 fits 说可以的 */
const fill = (
  each: number,
  fits: ((toy: (typeof everyToy)[number]) => boolean)[],
  random: () => number,
): Toy[] =>
  flat(
    fits.map((fit, box) =>
      shuffle(everyToy.filter(fit), random)
        .slice(0, each)
        .map(({ name, image, small }) => ({ name, image, small, box })),
    ),
    random,
  )

/** 贴在箱子上的灰色玩具，只说是哪种，不说颜色 */
const plainToy = (toy: ToyId) => svgImage(toys[toy].draw('#cbc3cc', '#a097a3'))

/** 只看是哪种玩具。箱子和玩具都有颜色，是来捣乱的 */
function byToy(each: number, random: () => number): Board {
  const colors = shuffle(paintIds, random)
  return {
    boxes: toyIds.map((toy, i) => ({
      name: `${toys[toy].name}箱`,
      paint: paints[colors[i]].paint,
      label: plainToy(toy),
    })),
    toys: fill(each, toyIds.map((toy) => (one) => one.toy === toy), random),
  }
}

/** 只看颜色，大小混在一起捣乱 */
function byColorOnly(boxes: number, each: number, random: () => number): Board {
  const chosen = shuffle(paintIds, random).slice(0, boxes)
  return {
    boxes: chosen.map((id) => ({ name: `${paints[id].name}的箱子`, paint: paints[id].paint })),
    toys: fill(each, chosen.map((id) => (one) => one.id === id), random),
  }
}

/** 颜色和种类都要看：两种颜色、两种玩具，一共四个箱子 */
function byColorAndToy(each: number, random: () => number): Board {
  const kinds = shuffle(toyIds, random).slice(0, 2)
  const groups = shuffle(paintIds, random)
    .slice(0, 2)
    .flatMap((id) => kinds.map((toy) => ({ id, toy })))
  return {
    boxes: groups.map(({ id, toy }) => ({
      name: `${paints[id].name}的${toys[toy].name}箱`,
      paint: paints[id].paint,
      label: plainToy(toy),
    })),
    toys: fill(each, groups.map(({ id, toy }) => (one) => one.id === id && one.toy === toy), random),
  }
}

const plans: PerLevel<(random: () => number) => Board[]> = [
  (random) => [byKind(2, 2, random), byColor(2, 2, random), bySize(2, random)],
  (random) => [byKind(3, 2, random), byColor(3, 2, random), bySize(3, random)],
  (random) => [byKind(4, 2, random), byColor(4, 2, random), bySize(4, random)],
  (random) => [byKind(3, 3, random), byColor(3, 3, random), byBoth(1, random)],
  (random) => [byKind(4, 3, random), byColor(3, 3, random), byBoth(2, random)],
  (random) => [byColor(4, 3, random), byKind(4, 3, random), byBoth(3, random)],
  (random) => [byToy(3, random), byColorOnly(4, 3, random), byBoth(3, random)],
  (random) => [byToy(4, random), byColorAndToy(2, random), bySize(6, random)],
  (random) => [byColorOnly(4, 4, random), byColorAndToy(2, random), byToy(4, random)],
  (random) => [byKind(4, 3, random), byBoth(3, random), byToy(5, random), byColorAndToy(2, random)],
  (random) => [byColorOnly(4, 4, random), byToy(5, random), byColorAndToy(2, random), byBoth(3, random)],
  (random) => [
    byToy(5, random),
    byColorOnly(4, 4, random),
    byColorAndToy(2, random),
    byToy(5, random),
    byBoth(3, random),
  ],
]

export const makeRound = (level: number, random: () => number = Math.random): Board[] => plans[level](random)

/** 庆祝时请出来的玩具。不同关里可能有重名的，只留一个 */
export function pickGuests(round: readonly Board[]): Toy[] {
  const toys = round.flatMap((board) => board.toys.slice(0, 3))
  return toys.filter((toy, at) => toys.findIndex((other) => other.name === toy.name) === at).slice(0, 8)
}
