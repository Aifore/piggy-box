import type { PerLevel } from '../../lib/levels.svelte'

interface Common {
  /** 有没有乌鸦飞过 */
  crow?: boolean
}

/** 看不见里面有什么，一块块顶开找 */
export interface Hide extends Common {
  kind: 'hide'
  /** 要找的小动物和食物各有几样 */
  animals: number
  foods: number
  /** 从左到右每块砖抬高多少，有几个数就有几块砖 */
  raise: readonly number[]
  /** 每块砖能顶出几样东西。放不满的地方是星星 */
  knocks: number
}

/** 照着牌子顶：要什么、要几个 */
export interface Order extends Common {
  kind: 'order'
  raise: readonly number[]
  /** 砖上画着食物，还是只有颜色 */
  by: 'picture' | 'color'
  /** 一题一题来。[3, 2] 是这一题要两种，一种三个、一种两个 */
  rounds: readonly (readonly number[])[]
}

/** 往右走，跳过水坑，边走边顶，找齐了回家 */
export interface Walk extends Common {
  kind: 'walk'
  animals: number
  foods: number
  /** 一路上有什么：b 是砖，B 是高一点的砖，p 是水坑，P 是大水坑。终点总是小房子 */
  track: string
}

/** 先打开给看一眼，合上以后要记住东西在哪块里 */
export interface Recall extends Common {
  kind: 'recall'
  bricks: number
  /** 打开几秒 */
  show: number
  /** 砖块上下飘多高 */
  float: number
  /** 合上以后换几次位置 */
  swaps: number
}

export type Plan = Hide | Order | Walk | Recall

export const plans: PerLevel<Plan> = [
  { kind: 'hide', animals: 2, foods: 1, raise: [0, 0, 0], knocks: 1 },
  { kind: 'hide', animals: 3, foods: 2, raise: [0, 0.5, 0, 0.5], knocks: 2, crow: true },
  { kind: 'hide', animals: 3, foods: 3, raise: [0.5, 0, 0.25, 0, 0.5], knocks: 2, crow: true },
  { kind: 'order', by: 'picture', raise: [0, 0, 0], rounds: [[2], [3]] },
  { kind: 'order', by: 'color', raise: [0, 0.4, 0, 0.4], rounds: [[2], [3], [3]] },
  { kind: 'order', by: 'picture', raise: [0.5, 0, 0.25, 0, 0.5], rounds: [[2, 2], [3, 2]], crow: true },
  { kind: 'walk', animals: 2, foods: 1, track: 'bpbpb' },
  { kind: 'walk', animals: 3, foods: 1, track: 'bpBbpbPB' },
  { kind: 'walk', animals: 3, foods: 3, track: 'bBpbPBpbpbB', crow: true },
  { kind: 'recall', bricks: 4, show: 4, float: 0, swaps: 0 },
  { kind: 'recall', bricks: 5, show: 4.5, float: 0.5, swaps: 0 },
  { kind: 'recall', bricks: 5, show: 5, float: 0, swaps: 4 },
]
