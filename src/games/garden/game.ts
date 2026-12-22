import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'garden',
  name: '小菜园',
  order: 13,
  icon,
  color: '#b5dd7a',
  load: () => import('./Garden.svelte'),
} satisfies Game
