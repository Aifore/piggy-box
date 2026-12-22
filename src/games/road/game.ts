import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'road',
  name: '过马路',
  order: 19,
  icon,
  color: '#b9c6d6',
  load: () => import('./Road.svelte'),
} satisfies Game
