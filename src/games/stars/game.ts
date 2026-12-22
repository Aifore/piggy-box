import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'stars',
  name: '星星连线',
  order: 15,
  icon,
  color: '#8f9be8',
  load: () => import('./Stars.svelte'),
} satisfies Game
