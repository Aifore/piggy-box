export interface Tier {
  x: number
  y: number
  width: number
  height: number
}

/** 一层到四层的蛋糕，从下到上。画面是 400×430 */
export const cakes: Record<1 | 2 | 3 | 4, readonly Tier[]> = {
  1: [{ x: 62, y: 216, width: 276, height: 164 }],
  2: [
    { x: 48, y: 250, width: 304, height: 130 },
    { x: 108, y: 136, width: 184, height: 116 },
  ],
  3: [
    { x: 48, y: 268, width: 304, height: 112 },
    { x: 98, y: 172, width: 204, height: 98 },
    { x: 144, y: 92, width: 112, height: 82 },
  ],
  4: [
    { x: 40, y: 292, width: 320, height: 88 },
    { x: 82, y: 208, width: 236, height: 86 },
    { x: 118, y: 130, width: 164, height: 80 },
    { x: 150, y: 56, width: 100, height: 76 },
  ],
}

/** 手指点在哪一层；点在外面就算最近的那一层 */
export function tierAt(tiers: readonly Tier[], y: number) {
  const at = tiers.findIndex((tier) => y >= tier.y)
  return at < 0 ? tiers.length - 1 : at
}

const clamp = (value: number, least: number, most: number) => Math.min(most, Math.max(least, value))

/** 装饰总是落在蛋糕上，不会飘在空中 */
export function settle(tiers: readonly Tier[], x: number, y: number, margin = 16) {
  const { x: left, y: top, width, height } = tiers[tierAt(tiers, y)]
  return {
    x: clamp(x, left + margin, left + width - margin),
    y: clamp(y, top + margin / 2, top + height - margin),
  }
}

/** 蜡烛插在那个位置最上面的平台上 */
export function plant(tiers: readonly Tier[], x: number) {
  const inside = clamp(x, tiers[0].x + 14, tiers[0].x + tiers[0].width - 14)
  const top = [...tiers].reverse().find((tier) => inside >= tier.x + 8 && inside <= tier.x + tier.width - 8)
  return { x: inside, y: (top ?? tiers[0]).y }
}

/** 奶油从上面流下来的波浪边 */
export function drips({ x, y, width, height }: Tier, seed: number) {
  const count = Math.round(width / 38)
  const step = width / count
  let path = `M${x - 5} ${y + 14}Q${x - 5} ${y - 7} ${x + 16} ${y - 7}H${x + width - 16}Q${x + width + 5} ${y - 7} ${x + width + 5} ${y + 14}V${y + height * 0.36}`
  for (let i = count; i > 0; i--) {
    const depth = height * (0.4 + (((i + seed) * 7) % 5) * 0.075)
    path += `Q${x + (i - 0.5) * step} ${y + depth + height * 0.22} ${x + (i - 1) * step - (i === 1 ? 5 : 0)} ${y + height * 0.36}`
  }
  return `${path}Z`
}
