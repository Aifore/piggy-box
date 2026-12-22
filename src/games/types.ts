import type { Component } from 'svelte'

export interface GameProps {
  /** 小猪睡着了（到时间了），游戏应当停下动画和声音 */
  paused: boolean
  /** 回到首页 */
  onexit: () => void
}

export interface Game {
  /** 与目录名一致，也是地址里的 #/id */
  id: string
  /** 首页显示并朗读的名字 */
  name: string
  /** 首页排序，小的在前 */
  order: number
  /** 首页图标 */
  icon: string
  /** 首页卡片底色 */
  color: string
  /** 点进去时才加载 */
  load: () => Promise<{ default: Component<GameProps> }>
}
