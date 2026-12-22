import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'maze',
  name: '走迷宫',
  order: 9,
  icon,
  color: '#ffd98a',
  load: () => import('./Maze.svelte'),
} satisfies Game
