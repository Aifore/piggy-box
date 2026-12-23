import { colorIds, colors, type ColorId } from '../../art/foods'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'
import { svgImage } from '../../lib/svg'

export interface Kind {
  color: ColorId
  big: boolean
}

export interface Wish {
  /** 不说大小时，大的小的都行 */
  color?: ColorId
  big?: boolean
  count: number
  fish: Kind[]
}

export const matches = (wish: Pick<Wish, 'color' | 'big'>, fish: Kind) =>
  (wish.color === undefined || wish.color === fish.color) && (wish.big === undefined || wish.big === fish.big)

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

const numbers = ['', '一', '两', '三']
export function wishName({ color, big, count }: Pick<Wish, 'color' | 'big' | 'count'>) {
  const size = big === undefined ? '' : big ? '大' : '小'
  return `${numbers[count]}条${color ? `${colors[color].name}的` : ''}${size}鱼`
}

/** by：每一题按什么钓；count：每一题钓几条 */
const plans: PerLevel<{ by: ('color' | 'size' | 'both')[]; count: number[]; fish: number }> = [
  { by: ['color', 'color', 'size', 'color'], count: [1, 1, 1, 1], fish: 4 },
  { by: ['color', 'both', 'both', 'both'], count: [1, 1, 1, 1], fish: 5 },
  { by: ['both', 'both', 'both', 'both'], count: [2, 2, 2, 2], fish: 6 },
  { by: ['color', 'both', 'size', 'both'], count: [2, 2, 3, 2], fish: 7 },
  { by: ['both', 'size', 'both', 'both'], count: [2, 3, 3, 3], fish: 8 },
  { by: ['both', 'both', 'size', 'both', 'both'], count: [3, 2, 3, 3, 3], fish: 10 },
]

export function makeRound(level: number, random: () => number = Math.random): Wish[] {
  const plan = plans[level]
  const wanted = shuffle(colorIds, random)
  return plan.by.map((by, i) => {
    const color = wanted[i]
    const count = plan.count[i]
    const big = random() < 0.5
    const wish = {
      color: by === 'size' ? undefined : color,
      big: by === 'color' ? undefined : big,
      count,
    }
    const all = colorIds.flatMap((color): Kind[] => [
      { color, big: true },
      { color, big: false },
    ])
    const right = shuffle(all.filter((fish) => matches(wish, fish)), random)
    const wrong = shuffle(all.filter((fish) => !matches(wish, fish)), random)
    // 两个特征都要听的时候，一定混进“颜色对、大小不对”的
    if (by === 'both') wrong.sort((a, b) => Number(b.color === color) - Number(a.color === color))
    const targets = Array.from({ length: count }, (_, k) => right[k % right.length])
    return { ...wish, fish: shuffle([...targets, ...wrong.slice(0, plan.fish - count)], random) }
  })
}
