import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'bubbles',
  name: '戳泡泡',
  order: 1,
  icon,
  color: '#7fd0f2',
  load: () => import('./Bubbles.svelte'),
} satisfies Game
