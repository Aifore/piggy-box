import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'cake',
  name: '做蛋糕',
  order: 14,
  icon,
  color: '#ffc3dc',
  load: () => import('./Cake.svelte'),
} satisfies Game
