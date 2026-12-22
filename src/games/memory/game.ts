import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'memory',
  name: '翻翻乐',
  order: 7,
  icon,
  color: '#ffb8c9',
  load: () => import('./Memory.svelte'),
} satisfies Game
