import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'peek',
  name: '躲猫猫',
  order: 6,
  icon,
  color: '#8fd6a0',
  load: () => import('./Peek.svelte'),
} satisfies Game
