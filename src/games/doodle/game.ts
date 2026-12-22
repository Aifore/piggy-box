import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'doodle',
  name: '小猪涂鸦',
  order: 5,
  icon,
  color: '#ff9fbd',
  load: () => import('./Doodle.svelte'),
} satisfies Game
