import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'concert',
  name: '动物音乐会',
  order: 4,
  icon,
  color: '#b79bff',
  load: () => import('./Concert.svelte'),
} satisfies Game
