import type { Component } from 'svelte'

export interface GameProps {
  /** 小猪睡着了（到时间了），游戏应当停下动画和声音 */
  paused: boolean
  /** 第几关，从 0 数起。换关或重玩时整个组件会重新创建，所以玩的过程中不会变 */
  level: number
  /** 这一关玩好了，记下来 */
  onfinish: () => void
  /** 去玩某一关，重玩这一关也用它 */
  onplay: (level: number) => void
}

export interface Game {
  /** 与目录名一致，也是地址里的 #/id */
  id: string
  /** 首页显示的名字 */
  name: string
  /** 首页排序，小的在前 */
  order: number
  /** 首页图标 */
  icon: string
  /** 首页卡片底色 */
  color: string
  /** 做好了几关，不写就是全部十二关 */
  levels?: number
  /** 点进去时才加载 */
  load: () => Promise<{ default: Component<GameProps> }>
}
