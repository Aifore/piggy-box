import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'puzzle',
  name: '拼图',
  order: 8,
  icon,
  color: '#a9c8ff',
  load: () => import('./Puzzle.svelte'),
} satisfies Game
