import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'train',
  name: '开火车',
  order: 11,
  icon,
  color: '#ff9f8a',
  load: () => import('./Train.svelte'),
} satisfies Game
