import type { Game } from './types'

// 自动收集每个游戏目录下的 game.ts，新增游戏不需要改这里
const modules = import.meta.glob<{ default: Game }>('./*/game.ts', { eager: true })

export const games = Object.values(modules)
  .map((module) => module.default)
  .sort((a, b) => a.order - b.order)
