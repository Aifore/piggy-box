import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'fishing',
  name: '钓鱼',
  order: 20,
  icon,
  color: '#7cc9f2',
  load: () => import('./Fishing.svelte'),
} satisfies Game
