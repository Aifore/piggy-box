import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'listen',
  name: '谁在叫',
  order: 16,
  icon,
  color: '#ffb38a',
  load: () => import('./Listen.svelte'),
} satisfies Game
