import { colorIds, colors, type ColorId } from '../../art/foods'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'
import { svgImage } from '../../lib/svg'

export interface Kind {
  color: ColorId
  big: boolean
}

/** 要的一种鱼 */
export interface Part {
  /** 不说大小时，大的小的都行 */
  color?: ColorId
  big?: boolean
  count: number
}

export interface Wish {
  /** 一次要一种到三种，颜色都不一样 */
  parts: Part[]
  /** 一共几条 */
  count: number
  fish: Kind[]
}

export const matches = (part: Omit<Part, 'count'>, fish: Kind) =>
  (part.color === undefined || part.color === fish.color) && (part.big === undefined || part.big === fish.big)

/** 这条鱼现在还要不要。taken 是这一题已经钓到的 */
export const wants = ({ parts }: Wish, fish: Kind, taken: readonly Kind[]) =>
  parts.some((part) => matches(part, fish) && taken.filter((other) => matches(part, other)).length < part.count)

const dark: Record<ColorId, string> = {
  red: '#c02c2c',
  yellow: '#e0ac12',
  green: '#2f7d30',
  orange: '#dc6608',
  purple: '#6b39ab',
}

/** 头朝左的小鱼 */
export const fishImage = (color: ColorId) =>
  svgImage(
    `<path d="M182 80 250 26Q262 80 250 134Z" fill="${dark[color]}" stroke="${dark[color]}" stroke-width="10" stroke-linejoin="round"/><path d="M92 30Q130-8 166 34ZM104 128Q132 160 156 126Z" fill="${dark[color]}"/><ellipse cx="112" cy="80" rx="100" ry="62" fill="${colors[color].paint}"/><path d="M96 26Q126 80 96 134M134 34Q158 80 134 126" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" opacity=".8"/><circle cx="56" cy="64" r="16" fill="#fff"/><circle cx="52" cy="65" r="9" fill="#3b2b33"/><path d="M20 94q16 14 34 3" fill="none" stroke="#3b2b33" stroke-width="6" stroke-linecap="round"/>`,
    '0 0 264 160',
  )

export const fishName = ({ color, big }: Kind) => `${colors[color].name}的${big ? '大' : '小'}鱼`

const numbers = ['', '一', '两', '三', '四']
function partName({ color, big, count }: Part) {
  const size = big === undefined ? '' : big ? '大' : '小'
  return `${numbers[count]}条${color ? `${colors[color].name}的` : ''}${size}鱼`
}

export const wishName = (wish: Wish) => wish.parts.map(partName).join('和')

/** by：每一题按什么钓；count：每一题钓几条，写成一组就是几种鱼各几条；pace：鱼游得多快，1 是平常的样子 */
const plans: PerLevel<{
  by: ('color' | 'size' | 'both')[]
  count: (number | readonly number[])[]
  fish: number
  pace?: number
}> = [
  { by: ['color', 'color', 'size', 'color'], count: [1, 1, 1, 1], fish: 4 },
  { by: ['color', 'both', 'both', 'both'], count: [1, 1, 1, 1], fish: 5 },
  { by: ['both', 'both', 'both', 'both'], count: [2, 2, 2, 2], fish: 6 },
  { by: ['color', 'both', 'size', 'both'], count: [2, 2, 3, 2], fish: 7 },
  { by: ['both', 'size', 'both', 'both'], count: [2, 3, 3, 3], fish: 8 },
  { by: ['both', 'both', 'size', 'both', 'both'], count: [3, 2, 3, 3, 3], fish: 10 },
  { by: ['both', 'both', 'both', 'both'], count: [4, [1, 1], [2, 1], [1, 2]], fish: 10, pace: 1.25 },
  { by: ['both', 'both', 'both', 'both'], count: [[2, 1], [2, 2], [1, 3], [2, 2]], fish: 10, pace: 1.4 },
  { by: ['color', 'both', 'both', 'both', 'both'], count: [[2, 2], [2, 2], [3, 1], [1, 3], [3, 2]], fish: 11, pace: 1.55 },
  { by: ['both', 'both', 'both', 'both', 'both'], count: [[1, 1, 1], [3, 2], [2, 1, 1], [2, 3], [1, 2, 1]], fish: 12, pace: 1.7 },
  { by: ['both', 'both', 'both', 'both', 'both'], count: [[2, 1, 1], [1, 2, 1], [3, 2], [2, 2, 1], [1, 1, 2]], fish: 12, pace: 1.9 },
  { by: ['both', 'both', 'both', 'both', 'both'], count: [[2, 2, 1], [1, 2, 2], [3, 1, 1], [2, 1, 2], [1, 3, 1]], fish: 12, pace: 2.1 },
]

export const paceOf = (level: number) => plans[level].pace ?? 1

export function makeRound(level: number, random: () => number = Math.random): Wish[] {
  const plan = plans[level]
  const wanted = shuffle(colorIds, random)
  return plan.by.map((by, i) => {
    const parts = [plan.count[i]].flat().map((count, k): Part => ({
      color: by === 'size' ? undefined : wanted[(i + k) % wanted.length],
      big: by === 'color' ? undefined : random() < 0.5,
      count,
    }))
    const count = parts.reduce((sum, part) => sum + part.count, 0)
    const all = colorIds.flatMap((color): Kind[] => [
      { color, big: true },
      { color, big: false },
    ])
    const wrong = shuffle(all.filter((fish) => !parts.some((part) => matches(part, fish))), random)
    // 两个特征都要听的时候，一定混进“颜色对、大小不对”的
    const close = (fish: Kind) => Number(parts.some((part) => part.color === fish.color))
    if (by === 'both') wrong.sort((a, b) => close(b) - close(a))
    const targets = parts.flatMap((part) => {
      const right = shuffle(all.filter((fish) => matches(part, fish)), random)
      return Array.from({ length: part.count }, (_, k) => right[k % right.length])
    })
    return { parts, count, fish: shuffle([...targets, ...wrong.slice(0, plan.fish - count)], random) }
  })
}
