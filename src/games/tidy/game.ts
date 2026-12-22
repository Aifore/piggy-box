import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'tidy',
  name: '收玩具',
  order: 12,
  icon,
  color: '#8ecbff',
  load: () => import('./Tidy.svelte'),
} satisfies Game
