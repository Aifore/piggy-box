import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'tower',
  name: '叠叠塔',
  order: 18,
  icon,
  color: '#ffd76b',
  load: () => import('./Tower.svelte'),
} satisfies Game
