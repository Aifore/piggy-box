import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'feed',
  name: '喂小猪',
  order: 2,
  icon,
  color: '#ffc95c',
  load: () => import('./Feed.svelte'),
} satisfies Game
