import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'morning',
  name: '小猪起床啦',
  order: 10,
  icon,
  color: '#a8e0f0',
  load: () => import('./Morning.svelte'),
} satisfies Game
